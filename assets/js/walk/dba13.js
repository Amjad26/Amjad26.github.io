/* DBA Lab 13: text functions turn raw columns into a formatted line */
(function () {
  const { sql } = SQ, { box } = DB;
  const pad = (s, n, ch) => (s + ch.repeat(n)).slice(0, n);
  const cell = s => `<code style="white-space:pre">${s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/ /g, "·")}</code>`;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "raw", label: "Raw columns" }, { id: "name", label: "The name" }, { id: "phone", label: "The phone" }, { id: "line", label: "The line" }],
    legend: [["k", "Function applied"]],
    fields: [{ id: "who", label: "Student", value: "Khan", type: "select", options: ["Khan", "Malik", "Chaudhry"] }],
    build(v) {
      const D = { Khan: ["Khan", "Ayesha", "Noor", "0421112222"], Malik: ["Malik", "Usman", "Tariq", "0513334444"], Chaudhry: ["Chaudhry", "Hamza", "Ali", "0215556666"] }[v.who];
      const [ln, fn, mn, ph] = D, L = pad(ln, 10, " "), F = pad(fn, 10, " "), M = pad(mn, 10, " ");
      const S = [], row = (label, val) => box(`<b>${label}</b> ${cell(val)}`);
      S.push({ stage: "raw", title: "CHAR columns are padded with spaces", text: "LASTNAME is CHAR(10): Oracle stores it with trailing spaces (shown as ·).", view: row("LASTNAME", L) + row("FIRSTNAME", F) + row("MIDDLE", M) + row("PHONE", ph) });
      S.push({ stage: "name", title: "lastname || ', ' || firstname", text: "Joining the raw columns keeps the padding inside the name.", view: sql("lastname || ', ' || firstname") + row("=", L + ", " + F) });
      const nm = ln + ", " + fn;
      S.push({ stage: "name", title: "RTRIM removes trailing spaces", text: "rtrim(lastname) || ', ' || rtrim(firstname)", view: sql("rtrim(lastname) || ', ' || rtrim(firstname)") + row("=", nm) });
      const nm2 = nm + " " + mn[0] + ". ";
      S.push({ stage: "name", title: "SUBSTR(middle, 1, 1) takes the initial", text: "SUBSTR(string, start, count) counts from 1.", view: sql("... || ' ' || substr(middle, 1, 1) || '. '") + row("=", nm2) });
      S.push({ stage: "name", title: "RPAD fills to 34 characters with dots", text: "Every name now has the same length, so the phones line up.", view: sql("rpad(..., 34, '.')") + row("=", pad(nm2, 34, ".")) });
      const parts = [ph.slice(0, 3), ph.slice(3, 6), ph.slice(6, 10)];
      S.push({ stage: "phone", title: "Three SUBSTRs cut the phone number", text: "substr(phone, 1, 3), substr(phone, 4, 3), substr(phone, 7, 4)", view: row("PHONE", ph) + row("area", parts[0]) + row("exchange", parts[1]) + row("number", parts[2]) });
      const fp = `(${parts[0]}) ${parts[1]}-${parts[2]}`;
      S.push({ stage: "phone", title: "|| adds the punctuation", text: "'(' || area || ') ' || exchange || '-' || number", view: row("=", fp) });
      S.push({ stage: "line", title: "One line per student", text: "This is Exercise 13.2's output. LPAD, UPPER, LOWER and INITCAP work the same way.", view: row("", pad(nm2, 34, ".") + fp) });
      return S;
    }
  });
})();
