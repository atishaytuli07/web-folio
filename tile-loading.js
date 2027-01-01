/* Case studies: a tile shows a soft sweep of light until the pictures in it
   have arrived. Only while it is on screen, and never on a tile whose
   pictures are already here. The look is .is-loading in
   styles/case-study.css (and in baysics.html, which has its own styles). */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  var waiting = new Map(); // tile -> pictures still to come
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      e.target.classList.toggle("is-loading", e.isIntersecting && waiting.has(e.target));
    });
  });
  document.querySelectorAll(".cw-tile img, .cs-shot img").forEach(function (img) {
    if (img.complete) return;
    var tile = img.closest(".cw-tile, .cs-shot");
    waiting.set(tile, (waiting.get(tile) || 0) + 1);
    io.observe(tile);
    function done() {
      var left = waiting.get(tile) - 1;
      if (left) return waiting.set(tile, left);
      waiting.delete(tile);
      io.unobserve(tile);
      tile.classList.remove("is-loading");
    }
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
})();
