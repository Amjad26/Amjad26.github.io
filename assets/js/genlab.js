/* Small helpers for the newer lab courses: "Open in DartPad" for Dart and Flutter code (copies the code, then opens dartpad.dev). */
(function () {
  document.querySelectorAll(".codeblock[data-dartpad]").forEach(block => {
    const code = block.querySelector("pre code");
    if (!code) return;
    const box = document.createElement("div");
    box.className = "dp-actions";
    box.innerHTML = '<button type="button" class="btn ghost dp-btn">Copy and open DartPad</button><span class="sol-note dp-msg">DartPad runs ' + (block.dataset.dartpad === "flutter" ? "Flutter apps" : "Dart programs") + ' in the browser: paste the code there (Ctrl+V) and press Run.</span>';
    block.after(box);
    box.querySelector("button").addEventListener("click", async () => {
      const msg = box.querySelector(".dp-msg");
      try { await navigator.clipboard.writeText(code.textContent); msg.textContent = "Code copied. In DartPad, select all (Ctrl+A), paste (Ctrl+V) and press Run."; }
      catch (e) { msg.textContent = "Copy the code above by hand, then paste it into DartPad."; }
      window.open("https://dartpad.dev/" + (block.dataset.dartpad === "flutter" ? "?sample=counter" : ""), "_blank", "noopener");
    });
  });
})();
