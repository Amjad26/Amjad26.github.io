/* iot.js: interactive tools for the Internet of Things labs (LED resistors, PWM, ADC, servo, buzzer, relay, sensors, traffic lights, motors, Raspberry Pi pins, Bluetooth commands). Original code for amjad26.github.io. */
(function () {
  "use strict";
  var LT = window.LT, h = LT.h, F = LT.fmt;
  LT.css("iot", [
    ".iot-sw{width:4.5rem;height:4.5rem;border-radius:50%;border:2px solid var(--line);box-shadow:0 0 18px var(--sw,transparent)}",
    ".iot-lights{display:flex;gap:.5rem;padding:.5rem;border:1px solid var(--line);border-radius:10px;width:max-content}",
    ".iot-lights i{width:2.2rem;height:2.2rem;border-radius:50%;background:color-mix(in srgb,var(--paper-dim) 25%,transparent);display:block}",
    ".iot-lights i.r.on{background:#ef4444}.iot-lights i.y.on{background:#f59e0b}.iot-lights i.g.on{background:#22c55e}",
    ".iot-hdr{display:grid;grid-template-columns:repeat(2,minmax(0,8.5rem));gap:3px;font:.72rem var(--mono)}",
    ".iot-hdr button{border:1px solid var(--line);border-radius:5px;padding:.15rem .3rem;background:none;color:inherit;text-align:left;cursor:pointer}",
    ".iot-hdr button.pw{border-color:var(--rose)}.iot-hdr button.gnd{opacity:.6}.iot-hdr button.gp{border-color:var(--teal)}.iot-hdr button.on{background:var(--accent);color:var(--ink)}",
    ".iot-hdr button:nth-child(odd){text-align:right}",
    ".iot-lcd{display:inline-grid;grid-template-columns:repeat(16,1.15rem);gap:2px;padding:.5rem;border-radius:8px;background:#1f3b12;font:1rem var(--mono)}",
    ".iot-lcd span{background:#5c8a1e;color:#10200a;text-align:center;line-height:1.5rem;border-radius:2px}",
    ".iot-bits{font:.8rem var(--mono);word-break:break-all}.iot-bits b{color:var(--accent)}",
    ".iot-coils{display:flex;gap:.4rem}.iot-coils span{border:1px solid var(--line);border-radius:6px;padding:.3rem .6rem;font:.85rem var(--mono)}.iot-coils span.on{background:var(--accent);color:var(--ink)}"
  ].join(""));
  function nums(s) { return String(s).split(/[\s,;]+/).filter(function (x) { return x !== ""; }).map(Number); }
  function bits(s) { return String(s).replace(/[^01]/g, "").split("").map(Number); }
  var core = LT.iotCore = {};

  /* ===== LED resistor ===== */
  var VF = { red: 2.0, yellow: 2.1, green: 2.2, blue: 3.0, white: 3.0 };
  var E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  core.e12up = function (r) { for (var d = 1; d < 1e7; d *= 10) for (var i = 0; i < E12.length; i++) { var v = Math.round(E12[i] * d * 100) / 100; if (v >= r - 1e-9) return v; } return r; };
  core.led = function (v, vf, ma) { var r = (v - vf) / (ma / 1000), std = core.e12up(r), i = (v - vf) / std * 1000; return { r: r, std: std, ma: i, pr: (v - vf) * i / 1000 }; };
  LT.register("iot-led", function (el, cfg) {
    var v = cfg.v || 5, col = cfg.color || "red", ma = cfg.ma || 15, lim = cfg.limit || 20;
    var vs = LT.select([["5", "5 V (Arduino pin)"], ["3.3", "3.3 V (Raspberry Pi pin)"]], String(v), function () { v = +vs.value; lim = v > 4 ? 20 : 16; run(); }, "Supply");
    var cs = LT.select(Object.keys(VF).map(function (k) { return [k, k + " (about " + VF[k].toFixed(1) + " V)"]; }), col, function () { col = cs.value; run(); }, "LED colour");
    var out = h("div"), tb = h("div");
    function run() {
      out.innerHTML = ""; tb.innerHTML = "";
      var r = core.led(v, VF[col], ma);
      out.append(LT.stats([["exact R = (V - Vf) / I", F(r.r, 4) + " ohm"], ["next standard value up", r.std + " ohm"], ["current with it", F(r.ma, 3) + " mA"], ["power in the resistor", F(r.pr * 1000, 3) + " mW"]]),
        r.ma > lim ? LT.note("<b class='lt-badc'>Too much current for one pin.</b> Keep it under about " + lim + " mA.") : LT.note("<span class='lt-good'>Safe for the pin</span> (under about " + lim + " mA)."));
      tb.append(LT.table(["resistor", "current", "pin safe?"], [100, 220, 330, 470, 1000].map(function (R) { var i = Math.max(0, (v - VF[col]) / R * 1000); return [R + " ohm", F(i, 3) + " mA", i > lim ? "<b class='lt-badc'>no</b>" : "yes"]; }), { caption: "Common resistors with a " + col + " LED on " + v + " V." }));
    }
    el.append(LT.row(LT.field("Supply", vs), LT.field("LED colour", cs)), LT.slider("Wanted current (mA)", 2, 30, 1, ma, function (x) { ma = x; run(); }), out, tb);
    run();
  });

  /* ===== PWM ===== */
  LT.register("iot-pwm", function (el, cfg) {
    var pi = cfg.mode === "pi", val = cfg.value == null ? (pi ? 35 : 128) : cfg.value, vcc = cfg.v || (pi ? 9 : 5), hz = cfg.hz || (pi ? 100 : 490);
    var ch = h("div"), st = h("div");
    function run() {
      var duty = pi ? val / 100 : val / 255, per = 1000 / hz, pts = [];
      for (var c = 0; c < 3; c++) { var t0 = c * per; pts.push([t0, 0], [t0, duty > 0 ? vcc : 0], [t0 + duty * per, duty > 0 ? vcc : 0], [t0 + duty * per, 0]); }
      pts.push([3 * per, 0]);
      ch.innerHTML = "";
      ch.append(LT.chart([{ name: "pin voltage", pts: pts }, { name: "average", pts: [[0, duty * vcc], [3 * per, duty * vcc]] }], { xl: "time (ms)", yl: "volts", yr: [0, vcc * 1.1], label: "PWM waveform" }));
      st.innerHTML = "";
      st.append(LT.stats([["duty cycle", F(duty * 100, 3) + " %"], ["on time per cycle", F(duty * per, 3) + " ms of " + F(per, 3) + " ms"], ["average voltage", F(duty * vcc, 3) + " V"]]));
    }
    el.append(pi ? LT.slider("ChangeDutyCycle (%)", 0, 100, 5, val, function (x) { val = x; run(); }) : LT.slider("analogWrite value", 0, 255, 1, val, function (x) { val = x; run(); }),
      LT.slider("Supply (V)", 3, 12, 0.1, vcc, function (x) { vcc = x; run(); }, function (x) { return x.toFixed(1); }), ch, st,
      LT.note(pi ? "The Pi's software PWM here runs at " + hz + " Hz. A motor or LED reacts to the average." : "Arduino's <code>analogWrite</code> switches the pin about " + hz + " times a second. The eye and most loads only notice the average."));
    run();
  });

  /* ===== RGB mixer ===== */
  LT.register("iot-rgb", function (el, cfg) {
    var c = (cfg.rgb || [255, 128, 0]).slice(), anode = false;
    var sw = h("div.iot-sw"), st = h("div");
    var an = h("input", { type: "checkbox", "aria-label": "Common anode" }); an.addEventListener("change", function () { anode = an.checked; run(); });
    function run() {
      sw.style.background = "rgb(" + c.join(",") + ")"; sw.style.setProperty("--sw", "rgb(" + c.join(",") + ")");
      st.innerHTML = "";
      var vals = anode ? c.map(function (x) { return 255 - x; }) : c;
      st.append(LT.table(["pin", "value written", "duty"], ["red", "green", "blue"].map(function (n, i) { return [n, vals[i], F(c[i] / 255 * 100, 3) + " %"]; }), { caption: anode ? "Common anode: the LED lights when the pin is LOW, so write 255 minus the value." : "Common cathode: a higher value means brighter." }));
    }
    var sl = ["Red", "Green", "Blue"].map(function (n, i) { return LT.slider(n, 0, 255, 1, c[i], function (x) { c[i] = x; run(); }); });
    el.append(LT.row(sw, h("div", sl[0], sl[1], sl[2])), h("label", an, " common anode LED"), st);
    run();
  });

  /* ===== ADC: potentiometer, LDR, LM35 ===== */
  core.adc = function (v) { return Math.max(0, Math.min(1023, Math.floor(v / 5 * 1024 + 1e-9))); };
  core.adc23 = function (v) { return Math.max(0, Math.min(1023, Math.floor(v / 5 * 1023 + 1e-9))); };
  LT.register("iot-adc", function (el, cfg) {
    var mode = cfg.mode || "pot", x = cfg.x;
    var st = h("div"), nt = h("div"), sl;
    function run() {
      st.innerHTML = ""; nt.innerHTML = "";
      if (mode === "pot") {
        var c = core.adc(x);
        st.append(LT.stats([["voltage at A0", F(x, 3) + " V"], ["analogRead()", c], ["back to volts", F(c * 5 / 1023, 4) + " V"], ["delay(reading)", c + " ms"], ["map(reading, 0, 1023, 0, 255)", Math.floor(c * 255 / 1023)]]));
        nt.append(LT.note("A 10-bit ADC splits 0 to 5 V into 1024 steps of about 4.88 mV."));
      } else if (mode === "ldr") {
        var R = Math.round(Math.pow(10, x)), v = 5 * 10000 / (R + 10000), rd = core.adc23(v), cal = cfg.cal || 852;
        st.append(LT.stats([["LDR resistance", R.toLocaleString("en") + " ohm"], ["V(A0) = 5 x 10k / (R + 10k)", F(v, 3) + " V"], ["reading", rd], ["lamp (on below " + (cal - 50) + ")", rd < cal - 50 ? "ON" : "off"]]));
        nt.append(LT.note("More light means lower LDR resistance, so a higher voltage at A0. The night lamp compares each reading with the first one, taken at start-up (" + cal + " here, as in daylight)."));
      } else {
        var mv = x * 10, cnt = core.adc(mv / 1000);
        st.append(LT.stats([["LM35 output", F(mv, 4) + " mV"], ["analogRead()", cnt], ["float: reading x 500 / 1023", F(cnt * 500 / 1023, 4) + " C"], ["integer: (reading x 125) >> 8", (cnt * 125) >> 8], ["Fahrenheit", F(cnt * 500 / 1023 * 9 / 5 + 32, 4) + " F"]]));
        nt.append(LT.note("The LM35 gives 10 mV per degree, so one ADC step is about 0.49 C. The integer shift is fast but drops the fraction."));
      }
    }
    if (mode === "pot") { if (x == null) x = 2.5; sl = LT.slider("Wiper voltage (V)", 0, 5, 0.01, x, function (v) { x = v; run(); }, function (v) { return v.toFixed(2); }); }
    else if (mode === "ldr") { if (x == null) x = Math.log10(5000); sl = LT.slider("Light (left: dark, right: bright)", 3, 5.5, 0.01, 8.5 - x, function (v) { x = 8.5 - v; run(); }, function () { return Math.round(Math.pow(10, x)).toLocaleString("en") + " ohm"; }); }
    else { if (x == null) x = 27; sl = LT.slider("Temperature (C)", 0, 110, 0.5, x, function (v) { x = v; run(); }, function (v) { return v.toFixed(1); }); }
    el.append(sl, st, nt);
    run();
  });

  /* ===== servo ===== */
  LT.register("iot-servo", function (el, cfg) {
    var a = cfg.angle == null ? 90 : cfg.angle, ch = h("div"), st = h("div");
    function run() {
      var t1 = 1000 + a / 180 * 1000, t2 = 544 + a / 180 * (2400 - 544), pts = [];
      [0, 20, 40].forEach(function (s) { pts.push([s, 0], [s, 5], [s + t2 / 1000, 5], [s + t2 / 1000, 0]); }); pts.push([60, 0]);
      ch.innerHTML = ""; ch.append(LT.chart([{ name: "control signal (Servo library)", pts: pts }], { xl: "time (ms)", yl: "volts", yr: [0, 6], w: 520, h: 180, label: "Servo pulses" }));
      st.innerHTML = "";
      st.append(LT.stats([["textbook 1 to 2 ms", Math.round(t1) + " us"], ["Servo library 544 to 2400 us", Math.round(t2) + " us"], ["duty at 50 Hz", F(t2 / 20000 * 100, 3) + " %"]]));
    }
    el.append(LT.slider("Angle (degrees)", 0, 180, 1, a, function (v) { a = v; run(); }), ch, st, LT.note("A pulse arrives every 20 ms. Its width, not the voltage, sets the angle."));
    run();
  });

  /* ===== buzzer tones ===== */
  var NOTES = [["C4", 262], ["D4", 294], ["E4", 330], ["F4", 349], ["G4", 392], ["A4", 440], ["B4", 494], ["C5", 523]];
  LT.register("iot-tone", function (el, cfg) {
    var f = cfg.f || 440, st = h("div"), ctx = null;
    function run() {
      st.innerHTML = "";
      var hp = 1e6 / f / 2;
      st.append(LT.stats([["frequency", F(f, 4) + " Hz"], ["period", F(2 * hp, 4) + " us"], ["half period (delayMicroseconds)", Math.round(hp) + " us"], ["cycles in 0.5 s", Math.round(f / 2)]]));
    }
    var sl = LT.slider("Frequency (Hz)", 100, 2000, 1, f, function (v) { f = v; run(); });
    var notes = h("div.lt-row", NOTES.map(function (n) { return LT.btn(n[0], function () { f = n[1]; sl.set(f); run(); }); }));
    function play() {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ctx = ctx || new AC(); var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = f; g.gain.value = 0.05; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4); } catch (e) {}
    }
    el.append(sl, notes, LT.row(LT.btn("Play 0.4 s", play, "primary")), st, LT.note("A passive buzzer needs this square wave from <code>tone()</code> or from toggling the pin. An active buzzer makes its own tone when given power."));
    run();
  });

  /* ===== relay coil ===== */
  LT.register("iot-relay", function (el, cfg) {
    var v = cfg.v || 5, r = cfg.r || 70, st = h("div");
    function run() {
      var i = v / r * 1000; st.innerHTML = "";
      st.append(LT.stats([["coil current", F(i, 3) + " mA"], ["coil power", F(v * i / 1000, 3) + " W"], ["safe pin current", "about 20 mA"], ["needs a transistor?", i > 20 ? "yes" : "no"]]));
    }
    el.append(LT.slider("Coil voltage (V)", 3, 12, 0.5, v, function (x) { v = x; run(); }, function (x) { return x.toFixed(1); }), LT.slider("Coil resistance (ohm)", 20, 400, 5, r, function (x) { r = x; run(); }), st,
      LT.note("Relay modules include the transistor and a flyback diode, so the pin only drives the module's input."));
    run();
  });

  /* ===== button bounce ===== */
  core.edges = function (seq, settle) { var c = 0, last = 0, wait = 0; seq.forEach(function (s) { if (wait) { wait--; return; } if (last === 0 && s === 1) { c++; wait = settle; } last = s; }); return c; };
  LT.register("iot-debounce", function (el, cfg) {
    var inp = LT.input(cfg.samples || "0 0 1 0 1 1 1 1 1 1 0 0 0 1 1 1 0 0", { size: 40, label: "Samples", on: run }), skip = cfg.skip == null ? 2 : cfg.skip, st = h("div"), err = LT.err();
    function run() {
      err.textContent = ""; st.innerHTML = "";
      var s = bits(inp.value); if (!s.length) { err.textContent = "Type a list of 0s and 1s (1 means pressed)."; return; }
      var t = []; for (var i = 0; i < s.length; i++) t.push([i, s[i]], [i + 1, s[i]]);
      st.append(LT.chart([{ name: "button", pts: t }], { xl: "sample", yr: [0, 1.2], w: 520, h: 160, label: "Button samples" }),
        LT.stats([["samples where the LED is on (level rule)", s.filter(Boolean).length + " of " + s.length], ["presses counted, no debounce", core.edges(s, 0)], ["presses counted, skip " + skip + " after an edge", core.edges(s, skip)]]));
    }
    el.append(LT.field("Button readings, one every few ms", inp), LT.slider("Samples to ignore after an edge", 0, 5, 1, skip, function (x) { skip = x; run(); }), err, st,
      LT.note("A toggle must react to the change from 0 to 1 (an edge), and ignore the bounce that follows it."));
    run();
  });

  /* ===== PIR cooldown ===== */
  core.pir = function (seq, cool) { var last = 0, la = -99, n = 0; return seq.map(function (s, t) { var e = ""; if (last === 0 && s === 1) { if (t - la > cool) { n++; la = t; e = "ALARM #" + n; } else e = "edge ignored (cooldown)"; } last = s; return [t, s, e]; }); };
  LT.register("iot-pir", function (el, cfg) {
    var inp = LT.input(cfg.samples || "0 0 1 1 1 0 0 1 1 0 0 0 0 1 1 1 0 0 1 0", { size: 44, label: "PIR samples", on: run }), cool = cfg.cool == null ? 5 : cfg.cool, st = h("div"), err = LT.err();
    function run() {
      err.textContent = ""; st.innerHTML = "";
      var s = bits(inp.value); if (!s.length) { err.textContent = "Type a list of 0s and 1s, one per second."; return; }
      var r = core.pir(s, cool);
      st.append(LT.table(["second", "PIR", "event"], r.filter(function (x) { return x[2]; }).map(function (x) { return [x[0], x[1], x[2]]; }), { caption: "Only the seconds with a rising edge are shown." }),
        LT.stats([["alarms", r.filter(function (x) { return /ALARM/.test(x[2]); }).length], ["seconds with motion", s.filter(Boolean).length]]));
    }
    el.append(LT.field("PIR output, one sample per second", inp), LT.slider("Cooldown (s)", 0, 10, 1, cool, function (x) { cool = x; run(); }), err, st);
    run();
  });

  /* ===== traffic light state machine ===== */
  core.traffic = function (o) {
    var order = ["GREEN", "YELLOW", "RED"], st = "GREEN", started = 0, gt = o.green, rt = o.red, ev = [[0, "GREEN"]], ticks = [];
    for (var k = 0; k <= o.until * 2; k++) {
      var t = k / 2, el = t - started;
      if (st === "GREEN" && o.press != null && Math.abs(t - o.press) < 1e-9 && el < o.green - 1) { gt = el + 1; if (o.pedRed) rt = o.pedRed; ev.push([t, "button pressed, green ends at " + (started + gt) + " s"]); }
      var lim = st === "GREEN" ? gt : st === "YELLOW" ? o.yellow : rt;
      if (el >= lim) { if (st === "RED") rt = o.red; st = order[(order.indexOf(st) + 1) % 3]; started = t; gt = o.green; ev.push([t, st]); }
      ticks.push([t, st]);
    }
    return { events: ev, ticks: ticks };
  };
  LT.register("iot-traffic", function (el, cfg) {
    var o = { green: cfg.green || 5, yellow: cfg.yellow || 2, red: cfg.red || 5, press: cfg.press == null ? 1 : cfg.press, pedRed: cfg.pedRed || 0, until: cfg.until || 20 };
    var lights = h("div.iot-lights", h("i.r"), h("i.y"), h("i.g")), tb = h("div"), pbox = h("div"), stx = h("div"), R, PL;
    var pin = LT.input(o.press == null ? "" : o.press, { size: 5, label: "Press time", on: function () { var v = pin.value.trim(); o.press = v === "" ? null : Math.round(+v * 2) / 2; run(); } });
    function show(i) { var s = R.ticks[i][1]; lights.children[0].classList.toggle("on", s === "RED"); lights.children[1].classList.toggle("on", s === "YELLOW"); lights.children[2].classList.toggle("on", s === "GREEN"); stx.textContent = "t = " + R.ticks[i][0].toFixed(1) + " s: " + s; }
    function run() {
      R = core.traffic(o);
      tb.innerHTML = ""; tb.append(LT.table(["time", "change"], R.events.map(function (e) { return [e[0].toFixed(1) + " s", e[1]]; })));
      var cyc = o.green + o.yellow + o.red;
      tb.append(LT.stats([["normal cycle", cyc + " s"], ["cycles per hour", Math.floor(3600 / cyc)], ["green per hour", F(o.green / cyc * 60, 3) + " min"]]));
      if (PL) PL.stop(); pbox.innerHTML = ""; PL = LT.player({ frames: R.ticks.length, ms: 250, render: show }); pbox.append(PL.el);
    }
    var sl = [["Green (s)", "green", 2, 10], ["Yellow (s)", "yellow", 1, 5], ["Red (s)", "red", 2, 10]].map(function (s) { return LT.slider(s[0], s[2], s[3], 1, o[s[1]], function (v) { o[s[1]] = v; run(); }); });
    el.append(sl[0], sl[1], sl[2], LT.field("Button press at (s, blank for none)", pin, "The program checks every 0.5 s. A press during green ends green 1 s later" + (o.pedRed ? " and holds red for " + o.pedRed + " s." : ".")), LT.row(lights, stx), pbox, tb);
    run();
  });

  /* ===== water flow ===== */
  LT.register("iot-flow", function (el, cfg) {
    var inp = LT.input(cfg.pulses || "0 28 44 45 45 30 0", { size: 30, label: "Pulses per second", on: run }), k = cfg.k || 4.5, err = LT.err(), st = h("div");
    function run() {
      err.textContent = ""; st.innerHTML = "";
      var p = nums(inp.value); if (!p.length || p.some(function (v) { return !(v >= 0); })) { err.textContent = "Type pulse counts, one per second."; return; }
      var tot = 0, rows = p.map(function (n, i) { var lpm = n / k, ml = lpm / 60 * 1000; tot += ml; return [i + 1, n, F(lpm, 3), Math.round(ml), Math.round(tot)]; });
      st.append(LT.table(["second", "pulses", "L/min = pulses / " + k, "mL this second", "total mL"], rows), LT.stats([["one pulse", F(1000 / (k * 60), 3) + " mL"], ["total", F(tot / 1000, 3) + " L"]]));
    }
    el.append(LT.field("Pulses counted each second", inp), LT.slider("Sensor factor", 4, 11, 0.1, k, function (v) { k = v; run(); }, function (v) { return v.toFixed(1); }), err, st,
      LT.note("Common YF-S201 sensors give about 7.5 pulses per second for each L/min; the lab's sketch uses 4.5. Check your sensor's data sheet."));
    run();
  });

  /* ===== ultrasonic ===== */
  LT.register("iot-ultra", function (el, cfg) {
    var us = cfg.us || 1166, T = cfg.t == null ? 20 : cfg.t, st = h("div");
    function run() {
      var c = 331.3 + 0.606 * T, d = us * 1e-6 * c / 2 * 100;
      st.innerHTML = "";
      st.append(LT.stats([["speed of sound", F(c, 4) + " m/s"], ["distance = time x speed / 2", F(d, 4) + " cm"], ["quick rule: us / 58", F(us / 58, 4) + " cm"], ["echo time for 4 m", Math.round(400 / 100 * 2 / c * 1e6) + " us"]]));
    }
    el.append(LT.slider("Echo pulse (us)", 100, 24000, 10, us, function (v) { us = v; run(); }), LT.slider("Air temperature (C)", -10, 45, 1, T, function (v) { T = v; run(); }), st,
      LT.note("The sound goes out and back, so the time is halved. Warmer air carries sound faster."));
    run();
  });

  /* ===== H-bridge ===== */
  core.hb = function (en, a, b) { if (!en) return "coast (outputs off)"; if (a === b) return "brake (both leads at the same level)"; return a ? "forward" : "reverse"; };
  LT.register("iot-hbridge", function (el, cfg) {
    var s = { en: 1, a: 1, b: 0 }, duty = 255, st = h("div"), vb = cfg.v || 9;
    function tg(k, label) { var c = h("input", { type: "checkbox", "aria-label": label }); c.checked = !!s[k]; c.addEventListener("change", function () { s[k] = c.checked ? 1 : 0; run(); }); return h("label", c, " " + label); }
    function run() {
      var m = core.hb(s.en, s.a, s.b); st.innerHTML = "";
      st.append(LT.stats([["motor", m], ["average voltage", (s.en && s.a !== s.b ? F(duty / 255 * vb, 3) : "0") + " V before the chip's drop of about 1.4 V"]]));
    }
    el.append(LT.row(tg("en", "EN (enable, PWM)"), tg("a", "IN1"), tg("b", "IN2")), LT.slider("EN duty (analogWrite)", 0, 255, 1, duty, function (v) { duty = v; run(); }), st,
      LT.note("IN1 and IN2 set the direction; the PWM on EN sets the speed. Never wire the motor straight to an Arduino pin."));
    run();
  });

  /* ===== stepper ===== */
  var FULL = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  LT.register("iot-stepper", function (el, cfg) {
    var ms = cfg.ms || 10, spr = cfg.spr || 200, ang = 90, cw = true, coils = h("div.iot-coils"), st = h("div"), pb = h("div"), PL;
    function run() {
      var deg = 360 / spr, s = 60 / (spr * ms / 1000);
      st.innerHTML = "";
      st.append(LT.stats([["degrees per step", F(deg, 3)], ["time per turn", F(spr * ms / 1000, 3) + " s"], ["speed", F(s, 4) + " rpm"], ["steps for " + ang + " degrees", Math.round(ang / deg)]]));
      if (PL) PL.stop(); pb.innerHTML = "";
      PL = LT.player({ frames: 8, ms: Math.max(150, ms * 20), render: function (i) { var seq = cw ? FULL : FULL.slice().reverse(), p = seq[i % 4]; coils.innerHTML = ""; ["A", "B", "C", "D"].forEach(function (n, k) { coils.append(h("span" + (p[k] ? ".on" : ""), n)); }); } }); pb.append(PL.el);
    }
    var dir = LT.select([["cw", "clockwise"], ["ccw", "anticlockwise"]], "cw", function () { cw = dir.value === "cw"; run(); }, "Direction");
    el.append(LT.slider("Delay per step (ms)", 2, 50, 1, ms, function (v) { ms = v; run(); }), LT.slider("Turn by (degrees)", 0, 360, 1.8, ang, function (v) { ang = v; run(); }, function (v) { return v.toFixed(1); }),
      LT.row(LT.field("Direction", dir)), coils, pb, st, LT.note("Full stepping energises one coil at a time, A then B then C then D. Reversing the order reverses the motor."));
    run();
  });

  /* ===== Raspberry Pi header ===== */
  var BCM = { 3: 2, 5: 3, 7: 4, 8: 14, 10: 15, 11: 17, 12: 18, 13: 27, 15: 22, 16: 23, 18: 24, 19: 10, 21: 9, 22: 25, 23: 11, 24: 8, 26: 7, 27: 0, 28: 1, 29: 5, 31: 6, 32: 12, 33: 13, 35: 19, 36: 16, 37: 26, 38: 20, 40: 21 };
  var PWR = { 1: "3V3", 17: "3V3", 2: "5V", 4: "5V" }, GND = [6, 9, 14, 20, 25, 30, 34, 39];
  var EXTRA = { 3: "I2C SDA", 5: "I2C SCL", 8: "UART TX", 10: "UART RX", 19: "SPI MOSI", 21: "SPI MISO", 23: "SPI SCLK", 24: "SPI CE0", 26: "SPI CE1", 27: "ID EEPROM", 28: "ID EEPROM", 12: "hardware PWM", 32: "hardware PWM", 33: "hardware PWM", 35: "hardware PWM" };
  core.bcm = BCM;
  LT.register("iot-gpio", function (el, cfg) {
    var uses = cfg.uses || {}, sel = cfg.pin || 11, grid = h("div.iot-hdr", { role: "group", "aria-label": "40-pin header" }), info = h("div");
    var look = LT.input("", { size: 6, label: "GPIO number", ph: "17", on: function () { var g = +look.value; for (var p in BCM) if (BCM[p] === g) { sel = +p; draw(); return; } } });
    function label(p) { return PWR[p] ? PWR[p] : GND.indexOf(p) >= 0 ? "GND" : "GPIO" + BCM[p]; }
    function draw() {
      grid.innerHTML = "";
      for (var p = 1; p <= 40; p++) (function (p) {
        var cls = PWR[p] ? ".pw" : GND.indexOf(p) >= 0 ? ".gnd" : ".gp";
        grid.append(h("button" + cls + (p === sel ? ".on" : ""), { type: "button", onclick: function () { sel = p; draw(); }, "aria-label": "Pin " + p + " " + label(p) }, p % 2 ? label(p) + " " + p : p + " " + label(p)));
      })(p);
      info.innerHTML = "";
      var rows = [["BOARD (physical) pin", sel], ["name", label(sel)]];
      if (BCM[sel] != null) rows.push(["BCM number", BCM[sel]], ["setmode(IO.BCM)", "IO.setup(" + BCM[sel] + ", ...)"], ["setmode(IO.BOARD)", "IO.setup(" + sel + ", ...)"]);
      if (EXTRA[sel]) rows.push(["also", EXTRA[sel]]);
      if (uses[BCM[sel]]) rows.push(["in these labs", uses[BCM[sel]]]);
      info.append(LT.stats(rows));
    }
    el.append(LT.field("Find a GPIO (BCM) number", look), h("div.lt-split", grid, info), LT.note("Odd pins are on the left column, even pins on the right; pin 1 is next to the SD card end. GPIO pins are 3.3 V only."));
    draw();
  });

  /* ===== DHT11 frame ===== */
  core.dht = function (b) { var sum = (b[0] + b[1] + b[2] + b[3]) & 255; return { h: b[0] + b[1] / 10, t: b[2] + b[3] / 10, ok: sum === b[4], sum: sum }; };
  LT.register("iot-dht", function (el, cfg) {
    var inp = LT.input((cfg.bytes || [61, 0, 27, 0, 88]).join(" "), { size: 26, label: "Five bytes", on: run }), err = LT.err(), st = h("div");
    function run() {
      err.textContent = ""; st.innerHTML = "";
      var b = nums(inp.value);
      if (b.length !== 5 || b.some(function (v) { return !(v >= 0 && v <= 255 && v % 1 === 0); })) { err.textContent = "Type five whole numbers from 0 to 255."; return; }
      var r = core.dht(b);
      st.append(h("p.iot-bits", { html: b.map(function (v, i) { return (i ? " " : "") + "<b>" + ("00000000" + v.toString(2)).slice(-8) + "</b>"; }).join("") }),
        LT.stats([["humidity", F(r.h, 3) + " %"], ["temperature", F(r.t, 3) + " C"], ["sum of first four (low 8 bits)", r.sum], ["checksum", r.ok ? "OK" : "<b class='lt-badc'>WRONG</b>, discard this reading"]]));
    }
    el.append(LT.field("Bytes: humidity, humidity decimal, temperature, temperature decimal, checksum", inp), err, st);
    run();
  });

  /* ===== 16x2 LCD ===== */
  core.lcd = function (t, hm) { var l1 = "Temp = " + t.toFixed(1) + "\u00b0C", l2 = "Hum  = " + Math.round(hm) + " %"; return [l1, l2].map(function (s) { s = s.slice(0, 16); while (s.length < 16) s += " "; return s; }); };
  LT.register("iot-lcd", function (el, cfg) {
    var t = cfg.t == null ? 27 : cfg.t, hm = cfg.h == null ? 61 : cfg.h, box = h("div"), nt = h("div");
    function run() {
      var L = core.lcd(t, hm), g = h("div.iot-lcd", { role: "img", "aria-label": L.join(" / ") });
      L.join("").split("").forEach(function (c) { g.append(h("span", c === " " ? "\u00a0" : c)); });
      box.innerHTML = ""; box.append(g);
      nt.innerHTML = ""; nt.append(LT.note("Line 1 uses " + ("Temp = " + t.toFixed(1) + "\u00b0C").length + " of 16 characters. On the LCD the degree sign is character 0xDF, sent with <code>lcd.print((char)223)</code> or <code>chr(223)</code>."));
    }
    el.append(LT.slider("Temperature (C)", -20, 110, 0.5, t, function (v) { t = v; run(); }, function (v) { return v.toFixed(1); }), LT.slider("Humidity (%)", 0, 100, 1, hm, function (v) { hm = v; run(); }), box, nt);
    run();
  });

  /* ===== DS18B20 ===== */
  core.ds18 = function (raw) { var v = raw & 0xffff; if (v & 0x8000) v -= 0x10000; return v / 16; };
  LT.register("iot-ds18", function (el, cfg) {
    var inp = LT.input(cfg.raw || "01b6", { size: 8, label: "Raw hex", on: run }), err = LT.err(), st = h("div");
    function run() {
      err.textContent = ""; st.innerHTML = "";
      var s = inp.value.trim().replace(/^0x/i, "");
      if (!/^[0-9a-f]{1,4}$/i.test(s)) { err.textContent = "Type up to four hex digits, for example 01b6 or ff5e."; return; }
      var raw = parseInt(s, 16), c = core.ds18(raw);
      st.append(LT.stats([["raw value", "0x" + ("0000" + raw.toString(16)).slice(-4) + " = " + raw], ["signed (two's complement)", raw & 0x8000 ? raw - 0x10000 : raw], ["temperature = raw / 16", F(c, 5) + " C"], ["t= in w1_slave", Math.round(c * 1000)]]));
    }
    el.append(LT.field("Scratchpad bytes 1 and 0 as hex", inp), err, st, LT.note("Each step is 1/16 = 0.0625 C. The kernel driver writes the result in thousandths of a degree after <code>t=</code>, so the Python code divides by 1000."));
    run();
  });

  /* ===== divider for 5 V echo ===== */
  LT.register("iot-divider", function (el, cfg) {
    var r1 = cfg.r1 || 1000, r2 = cfg.r2 || 1800, vin = cfg.vin || 5, st = h("div");
    function run() {
      var v = vin * r2 / (r1 + r2); st.innerHTML = "";
      st.append(LT.stats([["Vout = Vin x R2 / (R1 + R2)", F(v, 3) + " V"], ["safe for a 3.3 V pin?", v <= 3.3 ? (v > 3.25 ? "at the limit" : "yes") : "<b class='lt-badc'>no</b>"], ["reads as HIGH?", v >= 1.8 ? "yes" : "<b class='lt-badc'>no, too low</b>"]]));
    }
    el.append(LT.slider("R1, from ECHO (ohm)", 100, 4700, 10, r1, function (v) { r1 = v; run(); }), LT.slider("R2, to GND (ohm)", 100, 4700, 10, r2, function (v) { r2 = v; run(); }), st,
      LT.note("The HC-SR04 sends a 5 V echo, but a Pi pin takes at most 3.3 V. The divider brings it down."));
    run();
  });

  /* ===== Bluetooth command handler ===== */
  core.bt = function (text, state) {
    var rep = []; var s = text.trim().toLowerCase();
    for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === "1") { state = 1; rep.push("Load ON"); } else if (c === "0") { state = 0; rep.push("Load OFF"); } else if (c === "q") { rep.push("Bye"); return { state: state, rep: rep, close: true }; } else rep.push("Unknown command"); }
    return { state: state, rep: rep, close: false };
  };
  LT.register("iot-bt", function (el, cfg) {
    var state = 0, log = [], inp = LT.input("", { size: 14, label: "Message", ph: "1" }), lb = h("div"), st = h("div");
    function send(txt) {
      var r = core.bt(txt, state); state = r.state;
      log.unshift([JSON.stringify(txt), r.rep.length ? r.rep.join(", ") : "(nothing)", state ? "ON" : "OFF" + (r.close ? " (connection closed)" : "")]);
      draw();
    }
    function draw() { lb.innerHTML = ""; lb.append(LT.table(["phone sent", "Pi replies", "relay"], log.slice(0, 8))); st.innerHTML = ""; st.append(LT.stats([["relay now", state ? "ON" : "OFF"]])); }
    el.append(LT.row(LT.field("Message from the phone", inp), LT.btn("Send", function () { send(inp.value); }, "primary"), LT.btn("Send 1", function () { send("1"); }), LT.btn("Send 0", function () { send("0"); }), LT.btn("Send ON", function () { send("ON"); })),
      st, lb, LT.note("The server reads one character at a time, so \"ON\" is two unknown commands and \"101\" leaves the relay on."));
    (cfg.start || ["1", "ON"]).forEach(send);
  });
})();
