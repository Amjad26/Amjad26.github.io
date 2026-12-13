/* Lab 10 walkthrough: HTTP conversations as a sequence diagram, then Base64 in Basic authentication */
(function () {
  const { mount, esc, cell, row, eq, t, bin8 } = StepLab;
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function seq(msgs, cur, head) {
    const h = 70 + msgs.length * 46;
    let s = `<svg class="v-svg" viewBox="0 0 640 ${h}" style="max-width:640px">
<rect x="40" y="8" width="120" height="34" rx="8" class="node"/><text x="100" y="25">Browser</text>
<rect x="480" y="8" width="120" height="34" rx="8" class="node"/><text x="540" y="25">Web server</text>
<path d="M100 42V${h}M540 42V${h}" class="wire" stroke-dasharray="4 4"/>`;
    msgs.forEach((m, i) => {
      const y = 70 + i * 46, right = m.dir === ">", on = i === cur, x1 = right ? 104 : 536, x2 = right ? 532 : 108;
      const bad = m.bad ? 'style="stroke:var(--warn)"' : "", head = `<path d="M${x2 + (right ? -8 : 8)} ${y - 5}L${x2} ${y}L${x2 + (right ? -8 : 8)} ${y + 5}" class="wire ${on ? "on" : ""}" ${bad}/>`;
      if (on) {
        // the current message draws across and a packet rides along it
        s += FX.draw(`M${x1} ${y}H${x2}`, "wire on", 0.05, bad) + FX.inSvg(head, 0.7);
        s += FX.tok(`M${x1} ${y}H${x2}`, { delay: 0.05, dur: 0.8, r: 7, cls: m.bad ? "c" : right ? "p" : "k" });
        s += FX.inSvg(`<text x="320" y="${y - 12}" style="font-weight:700">${esc(m.label)}</text>`, 0.2);
      } else {
        s += `<path d="M${x1} ${y}H${x2}" class="wire" ${bad}/>${head}<text x="320" y="${y - 12}" class="dim">${esc(m.label)}</text>`;
      }
    });
    s += "</svg>";
    return `<div class="v-split" style="align-items:flex-start">${s}${head ? `<pre class="v-code fx-in" style="min-width:18rem;max-width:30rem;white-space:pre-wrap;animation-delay:.75s"><div style="white-space:pre-wrap">${head}</div></pre>` : ""}</div>`;
  }
  // staggered pop-in for a row of cells
  const stag = (html, i, base = 0) => html.replace(/class="v-cell/, `style="animation-delay:${(base + i * 0.07).toFixed(2)}s" class="fx-in v-cell`);
  mount(document.getElementById("walk"), {
    stages: [{ id: "basic", label: "Basic GET" }, { id: "cond", label: "Conditional GET" }, { id: "long", label: "Long document" }, { id: "embed", label: "Embedded objects" }, { id: "auth", label: "Authentication" }, { id: "b64", label: "Base64" }],
    legend: [["on", "Current message"], ["p", "Text before encoding"], ["c", "Base64 output"]],
    fields: [{ id: "user", label: "Username", value: "wireshark-students", width: "11rem" }, { id: "pass", label: "Password", value: "network", width: "8rem" }],
    tip: "The usernames, files and header values follow the Wireshark HTTP lab; dates are examples.",
    build(v) {
      const user = v.user || "", pass = v.pass || "";
      if (!user || /[^\x20-\x7e]/.test(user + pass)) throw new Error("Use plain ASCII letters, digits and symbols for the username and password.");
      const S = [], cred = `${user}:${pass}`, enc = btoa(cred);
      const M1 = [{ dir: ">", label: "GET /wireshark-labs/HTTP-wireshark-file1.html" }, { dir: "<", label: "200 OK  (128 bytes of HTML)" }];
      S.push({ stage: "basic", title: "The browser sends a GET request", text: "The request line names the method (GET), the file and the HTTP version. Headers such as Host and Accept-Language follow.", view: seq(M1.slice(0, 1), 0, esc("GET /wireshark-labs/HTTP-wireshark-file1.html HTTP/1.1\nHost: gaia.cs.umass.edu\nAccept-Language: en-US\nUser-Agent: Mozilla/5.0")) });
      S.push({ stage: "basic", title: "The server replies 200 OK", text: "The status line gives the code (200 means success). <b>Last-Modified</b> says when the file last changed, and <b>Content-Length</b> its size in bytes.", view: seq(M1, 1, esc("HTTP/1.1 200 OK\nDate: Tue, 08 Sep 2026 10:00:02 GMT\nLast-Modified: Tue, 08 Sep 2026 05:59:01 GMT\nContent-Length: 128\nContent-Type: text/html\n\n<html>Congratulations! …</html>")) });
      const M2 = [{ dir: ">", label: "GET file2.html" }, { dir: "<", label: "200 OK  (371 bytes)" }, { dir: ">", label: "GET file2.html  + If-Modified-Since" }, { dir: "<", label: "304 Not Modified  (no body)" }];
      S.push({ stage: "cond", title: "First visit: the full file comes back", text: "The browser keeps a copy in its cache, together with the Last-Modified date.", view: seq(M2.slice(0, 2), 1, esc("HTTP/1.1 200 OK\nLast-Modified: Tue, 08 Sep 2026 05:59:01 GMT\nContent-Length: 371")) });
      S.push({ stage: "cond", title: "Refresh: the browser asks “has it changed since…?”", text: "The second GET carries <b>If-Modified-Since</b> with the cached date.", view: seq(M2.slice(0, 3), 2, esc("GET /wireshark-labs/HTTP-wireshark-file2.html HTTP/1.1\nHost: gaia.cs.umass.edu\nIf-Modified-Since: Tue, 08 Sep 2026 05:59:01 GMT")) });
      S.push({ stage: "cond", title: "304 Not Modified: no file is sent", text: "The file has not changed, so the server sends only headers. The browser shows its cached copy. This saves bandwidth.", view: seq(M2, 3, esc("HTTP/1.1 304 Not Modified\nDate: Tue, 08 Sep 2026 10:01:40 GMT")) });
      const M3 = [{ dir: ">", label: "GET file3.html" }, { dir: "<", label: "TCP segment 1 (1460 bytes)" }, { dir: "<", label: "TCP segment 2 (1460 bytes)" }, { dir: "<", label: "TCP segment 3 (1460 bytes)" }, { dir: "<", label: "TCP segment 4 (481 bytes) → 200 OK" }];
      S.push({ stage: "long", title: "A long file needs several TCP segments", text: "The Bill of Rights page is 4861 bytes, more than one segment can carry. The single HTTP response is split across four TCP segments.", view: seq(M3.slice(0, 3), 2) });
      S.push({ stage: "long", title: "Wireshark reassembles them into one 200 OK", text: "The last segment completes the response. Wireshark shows “[4 Reassembled TCP Segments]” under the HTTP response. There is still only one GET and one status line.", view: seq(M3, 4) });
      const M4 = [{ dir: ">", label: "GET file4.html" }, { dir: "<", label: "200 OK  (HTML with two <img> tags)" }, { dir: ">", label: "GET /pearson.png" }, { dir: ">", label: "GET /8E_cover_small.jpg" }, { dir: "<", label: "200 OK  (pearson.png)" }, { dir: "<", label: "200 OK  (cover image)" }];
      S.push({ stage: "embed", title: "The HTML page mentions two images", text: "The browser reads the HTML and finds two <code>&lt;img&gt;</code> tags. Each image is a separate file on (possibly) a different server.", view: seq(M4.slice(0, 2), 1) });
      S.push({ stage: "embed", title: "One extra GET per image", text: "The browser sends a GET for each image. Compare the timestamps in your capture to see whether they were downloaded one after the other or in parallel.", view: seq(M4, 5) });
      const M5 = [{ dir: ">", label: "GET protected_pages/file5.html" }, { dir: "<", label: "401 Unauthorized", bad: 1 }, { dir: ">", label: "GET … + Authorization: Basic …" }, { dir: "<", label: "200 OK" }];
      S.push({ stage: "auth", title: "A protected page answers 401 Unauthorized", text: "The server asks for a username and password with <b>WWW-Authenticate: Basic</b>. The browser shows a login box.", view: seq(M5.slice(0, 2), 1, esc('HTTP/1.1 401 Unauthorized\nWWW-Authenticate: Basic realm="wireshark-students only"')) });
      S.push({ stage: "auth", title: "The browser retries with an Authorization header", text: `It sends the username and password as <b>${esc(cred)}</b>, encoded in Base64. Now the server replies 200 OK.`, view: seq(M5, 3, esc(`GET /wireshark-labs/protected_pages/HTTP-wireshark-file5.html HTTP/1.1\nAuthorization: Basic ${enc}`)) });
      // Base64 detail
      const bytes = [...cred].map(c => c.charCodeAt(0)), bits = bytes.map(bin8).join("");
      S.push({ stage: "b64", title: "Base64 step 1: text to bytes", text: "Each character is one byte (its ASCII code), written here in binary.", view: `<div style="overflow-x:auto">${row("Text", bytes.slice(0, 9).map(b => cell(String.fromCharCode(b), "p")).join(""))}${row("Binary", bytes.slice(0, 9).map(b => `<span class="v-cell wide sm" style="font-size:.66rem">${bin8(b)}</span>`).join(""))}</div>` });
      const groups = bits.match(/.{1,6}/g);
      S.push({ stage: "b64", title: "Step 2: regroup the bits into 6-bit chunks", text: "Three bytes (24 bits) become four 6-bit groups. Each group is a number from 0 to 63.", view: `<div style="overflow-x:auto">${row("8 bits", bytes.slice(0, 9).map(b => `<span class="v-cell wide sm dimc" style="font-size:.66rem">${bin8(b)}</span>`).join(""))}${row("6 bits", groups.slice(0, 12).map((g, i) => stag(`<span class="v-cell wide sm" style="font-size:.66rem">${g.padEnd(6, "0")}</span>`, i, .1)).join(""))}${row("Number", groups.slice(0, 12).map((g, i) => stag(cell(parseInt(g.padEnd(6, "0"), 2), "sm wide"), i, .9)).join(""))}</div>` });
      S.push({ stage: "b64", title: "Step 3: look up each number in the Base64 alphabet", text: "0–25 are A–Z, 26–51 are a–z, 52–61 are 0–9, then + and /. An = sign pads the end when the input is not a multiple of three bytes.", view: `<div style="overflow-x:auto">${row("Number", groups.slice(0, 12).map(g => cell(parseInt(g.padEnd(6, "0"), 2), "sm wide")).join(""))}${row("Base64", groups.slice(0, 12).map((g, i) => stag(cell(B64[parseInt(g.padEnd(6, "0"), 2)], "c sm"), i, .2)).join(""))}</div>` });
      S.push({ stage: "b64", title: `Result: ${enc}`, text: "Base64 is an <b>encoding</b>, not encryption: anyone who captures the packet can decode it instantly (try any online Base64 decoder). Basic authentication is only safe over HTTPS.", view: `<div class="v-center">${eq(`${t("p", cred)}  →  ${t("c", enc)}`)}${eq(`${t("c", enc)}  →  ${t("p", atob(enc))}  (decoded by anyone)`)}</div>` });
      return S;
    }
  });
})();
