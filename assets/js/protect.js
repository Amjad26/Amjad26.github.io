/* amjad26.github.io: © Muhammad Amjad Raza. Licensed under CC BY-NC-ND 4.0
   (https://creativecommons.org/licenses/by-nc-nd/4.0/).
   Turns off right click, text selection, copying, dragging pictures and the
   save, print and view-source shortcuts on the lab pages. Typing, selecting
   and copying still work inside code editors, terminals and other fields. */
(function () {
  "use strict";
  var d = document;
  function el(t) { return t && t.nodeType === 3 ? t.parentNode : t; }
  function editable(t) {
    for (var n = el(t); n && n.nodeType === 1; n = n.parentNode) {
      var tag = n.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || n.isContentEditable) return true;
      if (n.hasAttribute("data-allow-copy")) return true;
    }
    return false;
  }
  function block(e) { if (!editable(e.target)) e.preventDefault(); }
  d.addEventListener("contextmenu", block);
  d.addEventListener("selectstart", block);
  d.addEventListener("copy", block);
  d.addEventListener("cut", block);
  d.addEventListener("dragstart", function (e) {
    var t = el(e.target);
    if (editable(t)) return;
    if (t && t.closest && t.closest('[draggable="true"]')) return;
    e.preventDefault();
  });
  d.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === "f12") { e.preventDefault(); return; }
    if (!mod) return;
    if (k === "s" || k === "p" || k === "u") { e.preventDefault(); return; }
    if ((e.shiftKey || e.altKey) && (k === "i" || k === "j" || k === "c")) { e.preventDefault(); return; }
    if ((k === "a" || k === "c" || k === "x") && !editable(e.target)) e.preventDefault();
  }, true);
})();
