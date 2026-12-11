/* ----------------------------------------------------------------
   Case study gallery: a "Case study" link with data-case opens the
   study's screens in a lightbox (blurred page, white card, arrows,
   counter), with the full write-up one click away on Notion.
   Loaded on demand by script.js the first time a case-study link is
   hovered, focused or clicked; the link's own href (Notion) is the
   fallback if this file never arrives.
---------------------------------------------------------------- */
(function () {
  "use strict";
  // slides: [file, width, height, alt]
  var CASES = {"makemyaisite":{"title":"MakeMyAISite","url":"https://app.notion.com/p/MakeMyAISite-36dc31e57d75803dae3cc619b7e62f1b?source=copy_link","slides":[["01.webp",1600,801,"MakeMyAISite homepage: Stand out from the crowd, in 30 seconds"],["02.webp",1600,802,"Create your portfolio: start from a resume, LinkedIn or from scratch"],["03.webp",1200,590,"Windows XP desktop portfolio template"],["04.webp",1200,591,"macOS desktop portfolio template"],["05.webp",1600,793,"Jobs tab: recommended jobs matched to your portfolio"],["06.webp",1600,791,"Editor: edit any section of the portfolio"],["07.webp",990,1400,"Social poster: HR ki call ka wait kar rahe ho?"],["08.webp",990,1400,"Social poster: CV bheja tha, vo portfolio maang rahi hai"],["09.webp",990,1400,"Social poster: maine dil lagaya tha, vo chumna lga gai"],["10.webp",990,1400,"Social poster: Please do not scan this"]]},"roofbros":{"title":"RoofBros Smart Quote","url":"https://roofbros-casestudy.notion.site/RoofBros-Smart-Quote-3abc31e57d7581ac9eccc9cb0a0de23a?pvs=73","slides":[["01.webp",664,1362,"Jobs hub: every job with its pipeline status"],["02.webp",664,1362,"Delivery request for recycled tiles"],["03.webp",664,1362,"Job detail for 14 Banksia St, Ryde"],["04.webp",664,1362,"Try a colour: a tile colour shown on a curved tile"],["05.webp",664,1362,"Compare two: two tile colours side by side"],["06.webp",664,1362,"Measuring: the app narrates the satellite scan"],["07.webp",664,1362,"Measurement result: roof area, pitch, ridges and valleys"]]},"hkl":{"title":"HKL Community App","url":"https://app.notion.com/p/HKL-Community-App-36bc31e57d7580fe9792c6db688af87b?source=copy_link","slides":[["01.webp",1200,628,"HKL Community App screens and the HKL design system"],["02.webp",764,347,"User personas: Sarah Kim and Rajeev Kumar"],["03.webp",787,246,"Research: the questions asked and what I heard"],["04.webp",554,503,"Splash and welcome screens"],["05.webp",1013,628,"Sign-in, verification code and welcome, light theme"],["06.webp",962,628,"Sign-in, verification code and welcome, dark theme"],["07.webp",536,508,"Community feed and a post"],["08.webp",943,628,"My Daily Commitment and Practice of the Week"],["09.webp",524,507,"Conversations and direct messages"],["10.webp",523,484,"Say Hello and community guidelines"],["11.webp",523,521,"About and Heartalks"]]}};

  var ARROW_L = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var root = document.createElement("div");
  root.className = "cg";
  root.hidden = true;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.innerHTML =
    '<div class="cg-backdrop"></div>' +
    '<button class="cg-btn cg-close" type="button" aria-label="Close">' + CROSS + "</button>" +
    '<button class="cg-btn cg-prev" type="button" aria-label="Previous image">' + ARROW_L + "</button>" +
    '<button class="cg-btn cg-next" type="button" aria-label="Next image">' + ARROW_R + "</button>" +
    '<div class="cg-stage"><figure class="cg-card"><img class="cg-img" alt="" decoding="async" /></figure></div>' +
    '<div class="cg-bar"><span class="cg-count" aria-live="polite"></span>' +
    '<a class="cg-read" target="_blank" rel="noopener noreferrer">Read the full case study <span aria-hidden="true">&#8599;</span></a></div>';
  document.body.appendChild(root);

  var card = root.querySelector(".cg-card");
  var stage = root.querySelector(".cg-stage");
  var img = root.querySelector(".cg-img");
  var count = root.querySelector(".cg-count");
  var read = root.querySelector(".cg-read");
  var prev = root.querySelector(".cg-prev");
  var next = root.querySelector(".cg-next");
  var closeBtn = root.querySelector(".cg-close");

  var cur = null, i = 0, opener = null, token = 0;

  function src(k, n) {
    return "./images/case-studies/" + k + "/" + CASES[k].slides[n][0];
  }
  // A transparent pixel: an <img> with no src draws the browser's grey
  // "missing image" border over the shimmer.
  var BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  var shown = false; // has this opening put a real picture up yet?
  function hold(s) {
    var box = stage.getBoundingClientRect(), cs = getComputedStyle(card);
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.borderLeftWidth) || 0);
    var k = Math.min(1, (box.width - 2 * pad) / s[1], (box.height - 2 * pad) / s[2]);
    img.src = BLANK;
    img.style.width = Math.round(s[1] * k) + "px";
    img.style.height = Math.round(s[2] * k) + "px";
    img.classList.add("is-loading");
    count.textContent = i + 1 + " / " + CASES[cur].slides.length;
  }
  function warm(n) {
    if (!cur) return;
    var len = CASES[cur].slides.length;
    new Image().src = src(cur, (n + len) % len);
  }
  // Swap only once the next image has decoded, so the card never shows
  // a half-loaded frame; the token drops stale loads from fast clicking.
  function show(n, dir) {
    var c = CASES[cur], len = c.slides.length;
    i = (n + len) % len;
    var s = c.slides[i], t = ++token;
    var pre = new Image();
    pre.src = src(cur, i);
    // The first picture has nothing to stay on screen while it decodes:
    // hold its final size with the loading shimmer instead of a blank card.
    if (!shown) hold(s);
    var swap = function () {
      if (t !== token) return;
      shown = true;
      img.style.width = img.style.height = "";
      img.classList.remove("is-loading");
      img.width = s[1];
      img.height = s[2];
      img.src = pre.src;
      img.alt = s[3];
      count.textContent = i + 1 + " / " + len;
      card.classList.remove("cg-in-l", "cg-in-r");
      if (dir) {
        void card.offsetWidth; // restart the slide-in
        card.classList.add(dir > 0 ? "cg-in-r" : "cg-in-l");
      }
    };
    (pre.decode ? pre.decode() : Promise.resolve()).then(swap, swap);
    warm(i + 1);
    warm(i - 1);
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(i + 1, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(i - 1, -1); }
    else if (e.key === "Tab") {
      // keep focus inside the dialog
      var f = [closeBtn, prev, next, read];
      var at = f.indexOf(document.activeElement);
      if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      // at -1: focus is on none of them (the image was clicked), so start over
      else if (!e.shiftKey && (at === -1 || at === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    }
  }

  var closeT = 0;
  function open(k, from) {
    var c = CASES[k];
    if (!c) return false;
    // A reopen inside close()'s 220ms fade must not be hidden by it, nor
    // show the last case's picture: start from the placeholder.
    clearTimeout(closeT);
    shown = false;
    cur = k;
    opener = from || null;
    root.setAttribute("aria-label", c.title + " case study");
    read.href = c.url;
    root.hidden = false;
    document.documentElement.classList.add("cg-lock");
    if (window.lenis) window.lenis.stop();
    show(0, 0);
    requestAnimationFrame(function () { root.classList.add("is-open"); });
    document.addEventListener("keydown", onKey);
    closeBtn.focus({ preventScroll: true });
    return true;
  }

  function close() {
    if (root.hidden) return;
    token++;
    root.classList.remove("is-open");
    document.removeEventListener("keydown", onKey);
    document.documentElement.classList.remove("cg-lock");
    if (window.lenis) window.lenis.start();
    var done = function () { root.hidden = true; img.removeAttribute("src"); };
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) done(); else closeT = setTimeout(done, 220);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  prev.addEventListener("click", function () { show(i - 1, -1); });
  next.addEventListener("click", function () { show(i + 1, 1); });
  closeBtn.addEventListener("click", close);
  root.querySelector(".cg-backdrop").addEventListener("click", close);
  // the empty space around the card closes too, like the backdrop
  stage.addEventListener("click", function (e) {
    if (e.target === e.currentTarget) close();
  });

  // Swipe on touch: a mostly-horizontal drag of 40px+ turns the page.
  var sx = 0, sy = 0;
  root.addEventListener("touchstart", function (e) {
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  root.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });

  window.folioGallery = { open: open, close: close };
})();
