/* DBA Lab 14: date arithmetic with SYSDATE, TRUNC and TO_CHAR */
(function () {
  const { sql } = SQ, { box } = DB;
  const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const p2 = n => String(n).padStart(2, "0");
  const dflt = d => `${p2(d.getDate())}-${MON[d.getMonth()]}-${p2(d.getFullYear() % 100)}`;
  const fmt = d => `${MONTH[d.getMonth()].padEnd(9)} ${p2(d.getDate())}, ${d.getFullYear()}, ${p2((d.getHours() + 11) % 12 + 1)}:${p2(d.getMinutes())}:${p2(d.getSeconds())} ${d.getHours() < 12 ? "AM" : "PM"}, ${DAY[d.getDay()]}`;
  const out = s => box(`<code style="white-space:pre">${s}</code>`);
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "now", label: "SYSDATE" }, { id: "arith", label: "Arithmetic" }, { id: "trunc", label: "TRUNC" }],
    legend: [],
    fields: [{ id: "back", label: "Checked out", value: "1 day 11 hours ago", type: "select", options: ["3 hours ago", "1 day 11 hours ago", "6 days 2 hours ago"] }],
    build(v) {
      const S = [], now = new Date(), H = { "3 hours ago": 3, "1 day 11 hours ago": 35, "6 days 2 hours ago": 146 }[v.back];
      const co = new Date(now.getTime() - H * 3600e3), day = 864e5;
      S.push({ stage: "now", title: "SYSDATE: the date and time now", text: "Shown in the default format DD-MON-YY; the time is there, just hidden.", view: sql("select sysdate from dual;") + out(dflt(now)) });
      S.push({ stage: "now", title: "TO_CHAR shows any format", text: "Month is padded to 9 letters (the length of September); hh is the 12-hour clock with AM/PM.", view: sql("select to_char(sysdate, 'Month dd, yyyy, hh:mi:ss AM, Day') from dual;") + out(fmt(now)) });
      S.push({ stage: "arith", title: "Adding 1 adds one day", text: "sysdate + 1 is this time tomorrow; sysdate - 1/24 is one hour ago.", view: sql("select to_char(sysdate + 1, 'Month dd, yyyy, hh:mi:ss AM, Day') from dual;") + out(fmt(new Date(now.getTime() + day))) });
      const diff = (now - co) / day;
      S.push({ stage: "arith", title: "The difference of two dates is in days", text: `The book was checked out at ${fmt(co).trim()}. The difference has a fraction for the hours.`, view: sql("select sysdate - checkout from books where booknum = '999';") + out(diff.toFixed(7)) });
      const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), t1 = new Date(co.getFullYear(), co.getMonth(), co.getDate());
      S.push({ stage: "trunc", title: "TRUNC(date) sets the time to midnight", text: "The date is the same; the time becomes 12:00:00 AM.", view: sql("select to_char(trunc(sysdate), 'Month dd, yyyy, hh:mi:ss AM, Day') from dual;") + out(fmt(t0)) });
      const whole = Math.round((t0 - t1) / day);
      S.push({ stage: "trunc", title: `Whole calendar days: ${whole}`, text: "Truncating both dates counts how many midnights lie between them, which is what a library's 'days overdue' needs.", view: sql("select trunc(sysdate) - trunc(checkout) from books where booknum = '999';") + out(String(whole)) });
      return S;
    }
  });
})();
