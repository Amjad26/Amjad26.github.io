/* Language tabs: Java, C++ and Python versions of each solution.
   Picking a language switches every solution on the page and is remembered for next time. */
(function () {
  const KEY = "dsa-lang";
  const sets = document.querySelectorAll(".langtabs");
  if (!sets.length) return;
  function show(lang, focus) {
    sets.forEach(set => {
      const group = set.parentElement;
      set.querySelectorAll("button").forEach(b => {
        const on = b.dataset.lang === lang;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
      });
      group.querySelectorAll(":scope > .langpane").forEach(p => { p.hidden = p.dataset.lang !== lang; });
    });
    if (focus) focus.focus();
    document.dispatchEvent(new CustomEvent("dsa-langchange", { detail: { lang } }));
  }
  let saved;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  show(["java", "cpp", "python"].includes(saved) ? saved : "java");
  sets.forEach(set => {
    const btns = [...set.querySelectorAll("button")];
    set.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const y = b.getBoundingClientRect().top;
      show(b.dataset.lang);
      try { localStorage.setItem(KEY, b.dataset.lang); } catch (err) {}
      // keep the clicked tab where it was, since other panes on the page change height too
      window.scrollBy(0, b.getBoundingClientRect().top - y);
    });
    set.addEventListener("keydown", e => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === "ArrowRight") j = (i + 1) % btns.length;
      else if (e.key === "ArrowLeft") j = (i + btns.length - 1) % btns.length;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = btns.length - 1;
      if (j === null) return;
      e.preventDefault();
      show(btns[j].dataset.lang, btns[j]);
      try { localStorage.setItem(KEY, btns[j].dataset.lang); } catch (err) {}
    });
  });
})();
