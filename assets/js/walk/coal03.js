/* COAL Lab 03: function 01h reads a key, then CR and LF move the cursor before function 02h prints it */
(function () {
  const { reg, text, code, H } = CK;
  const SRC = ["mov ah,01h", "int 21h", "mov bl,al", "mov ah,02h", "mov dl,0dh", "int 21h", "mov dl,0ah", "int 21h", "mov ah,02h", "mov dl,bl", "int 21h", "mov ah,4ch", "int 21h"];
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "read", label: "Read a key" }, { id: "nl", label: "New line" }, { id: "show", label: "Show it" }],
    legend: [["on", "Cursor"], ["p", "Changed register"]],
    fields: [{ id: "k", label: "Key pressed", value: "k", type: "select", options: ["k", "7", "Q", "#"] }],
    build(v) {
      const S = []; const g = [[], [], []]; let row = 0, col = 9, R = { AH: 0, AL: 0, BL: 0, DL: 0 }, prev = {};
      "C:\\LAB>".split("").forEach((ch, i) => g[0][i] = ch); col = 7;
      function view(line) {
        let s = "";
        for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) { const on = r === row && c === col; s += `<g class="fx-box ${on ? "on" : ""}"><rect x="${20 + c * 30}" y="${20 + r * 38}" width="26" height="32" rx="4"/><text x="${33 + c * 30}" y="${36 + r * 38}">${g[r][c] || ""}</text></g>`; }
        s += text(20, 140, `cursor: row ${row}, column ${col}`, "ck-s", "start");
        Object.entries(R).forEach(([n, val], i) => s += reg(420, 14 + i * 40, n, H(val, 2), prev[n] !== undefined && prev[n] !== val ? "p" : "", 110));
        return FX.svg(560, 180, s, 560) + code(SRC, line);
      }
      const put = ch => { g[row][col++] = ch; };
      const set = (k, val) => { prev = Object.assign({}, R); R[k] = val; };
      const kc = v.k.charCodeAt(0);
      prev = {}; S.push({ stage: "read", title: "Function 01h waits for a key", text: "AH = 01h and INT 21h: DOS waits until a key is pressed.", view: (set("AH", 1), view(1)) });
      set("AL", kc); put(v.k);
      S.push({ stage: "read", title: `The key arrives in AL: ${H(kc, 2)}h`, text: `DOS echoes '${v.k}' at the cursor and returns its ASCII code, ${H(kc, 2)}h, in AL.`, view: view(1) });
      set("BL", kc); S.push({ stage: "read", title: "Keep a copy in BL", text: "The next instructions use AH, AL and DL, so the character is saved in BL first.", view: view(2) });
      set("AH", 2); set("DL", 0x0D); col = 0;
      S.push({ stage: "nl", title: "Carriage return (0Dh)", text: "Printing character 0Dh moves the cursor back to column 0 of the same line. Nothing is erased.", view: view(5) });
      set("DL", 0x0A); row = 1;
      S.push({ stage: "nl", title: "Line feed (0Ah)", text: "Printing 0Ah moves the cursor down one line, staying in column 0: together CR and LF start a new line.", view: view(7) });
      set("DL", kc); put(v.k);
      S.push({ stage: "show", title: `Function 02h prints DL = '${v.k}'`, text: "DL is loaded from BL and printed on the new line.", view: view(10) });
      set("AH", 0x4C); S.push({ stage: "show", title: "Function 4Ch returns to DOS", text: "The program ends; DOS prints its prompt on the next line. A macro would wrap the four CR/LF instructions under one name, new_line.", view: view(12) });
      return S;
    }
  });
})();
