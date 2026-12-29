// portfolio script

/* ----------------------------------------------------------------
   Dark mode toggle: system preference + manual override + persistence
---------------------------------------------------------------- */
(function () {
  "use strict";
  var KEY = "folio-theme";
  var btn = document.querySelector(".theme-toggle");
  var root = document.documentElement;

  function getPreferred() {
    var saved;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  // Only a click saves the choice; until then the page keeps following
  // the OS setting (see the change listener at the bottom).
  function apply(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) try { localStorage.setItem(KEY, theme); } catch (e) {}
  }

  apply(getPreferred());

  if (btn) {
    // Circular theme reveal, "drain" architecture: NOTHING re-renders after
    // the animation ends. Earlier versions grew a disc of the new colour and
    // applied the theme at the END - but the end-of-animation re-render is
    // exactly what one GPU session kept botching (on-page diagnostics showed
    // the DOM correct while the screen presented stale/ghost frames). Now the
    // order is inverted:
    //   click -> screen is covered instantly by a disc in the OLD theme's
    //   colour (looks unchanged) -> theme applies immediately, so the whole
    //   page re-renders NOW, hidden, with the full animation as raster
    //   headroom -> the disc shrinks into the sun/moon (compositor-only
    //   transform:scale), revealing content that has been sitting fully
    //   rendered for half a second. Daylight drains into the moon; night
    //   drains into the sun. When the animation finishes nothing happens at
    //   all - a scale(0) layer is removed - so there is no late re-render
    //   left to glitch. Theme state flips at click time and never depends on
    //   animation callbacks. pointer-events:none keeps the switch clickable.
    var discAnim = null;
    function dropDisc() {
      if (discAnim) { try { discAnim.cancel(); } catch (e) {} discAnim = null; }
      // Remove ALL reveal discs, not just the tracked one, so nothing can be
      // stranded covering the screen by fast toggling.
      var ds = document.querySelectorAll(".theme-reveal");
      for (var i = 0; i < ds.length; i++) ds[i].remove();
    }

    btn.addEventListener("click", function () {
      var cur = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      var next = cur === "dark" ? "light" : "dark";
      var reduce =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      dropDisc();
      if (reduce || !root.animate) { apply(next, true); return; }

      var b = btn.getBoundingClientRect();
      var x = b.left + b.width / 2;
      var y = b.top + b.height / 2;
      var R = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 4;
      // Cover colour = the theme we're LEAVING (mirrors the --body-bg tokens;
      // not probed via [data-theme] div - light lives in :root, so a probe
      // would inherit the current theme's value and come out wrong).
      var oldBg = cur === "dark" ? "#0e0e12" : "#ffffff";

      var disc = document.createElement("div");
      disc.className = "theme-reveal";
      disc.style.left = x - R + "px";
      disc.style.top = y - R + "px";
      disc.style.width = disc.style.height = 2 * R + "px";
      disc.style.background = oldBg;
      disc.style.transform = "scale(1)"; // cover instantly (base CSS is scale(0))
      document.body.appendChild(disc);

      // Apply the theme NOW, under full cover: the expensive page re-render
      // happens at the start, with the whole shrink as raster headroom.
      apply(next, true);
      void root.offsetHeight;

      // 800ms: a shrink reads faster than a grow (it starts at full cover and
      // has no fade tail), so it gets extra time to feel unhurried. Pure
      // decoration by now - the theme is already applied - so duration is a
      // taste knob with zero correctness impact.
      var DUR = 800;
      discAnim = disc.animate(
        { transform: ["scale(1)", "scale(0)"] },
        { duration: DUR, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
      );
      var finish = function () {
        // Removing a scale(0) layer - nothing on screen changes.
        if (disc.parentNode) disc.remove();
        if (discAnim && discAnim.effect && discAnim.effect.target === disc) discAnim = null;
      };
      discAnim.onfinish = finish;
      // Watchdog: even if the finish event never fires, the disc dies. The
      // theme is already applied, so worst case is purely cosmetic.
      setTimeout(finish, DUR + 400);
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onScheme = function (e) {
      var saved;
      try { saved = localStorage.getItem(KEY); } catch (err) {}
      if (!saved) apply(e.matches ? "dark" : "light");
    };
    // Safari < 14 only has addListener; throwing here would stop every
    // script after this one.
    if (mq.addEventListener) mq.addEventListener("change", onScheme);
    else if (mq.addListener) mq.addListener(onScheme);
  }
})();

/* ----------------------------------------------------------------
   Lenis smooth scroll  buttery inertia. Skipped for reduced motion and on
   touch-only devices (they scroll natively);
   native scroll events still fire, so the scroll-driven bird keeps working.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (typeof Lenis === "undefined") return;
  if (
    window.matchMedia &&
    (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      // Touch-only devices (phones, tablets) scroll natively: Lenis doesn't
      // smooth touch here, but its touch listeners are not passive, so every
      // swipe would wait for the main thread before the page could move.
      window.matchMedia("(hover: none) and (pointer: coarse)").matches)
  )
    return;
  // lerp-based smoothing: the scroll tracks input with a short per-frame
  // catch-up (0.1 = ~snappy but still smooth), instead of a fixed 1.15s glide
  // that read as floaty. On window: the folder views use it.
  var lenis = (window.lenis = new Lenis({ lerp: 0.1 }));

  // Lenis is driven only while it is actually gliding. Its stock autoRaf
  // loop requests a frame forever, so the main thread never rests: on this
  // page every running animation (bird, butterfly, hero words, clock) was
  // then restyled every frame even with nothing moving - about 10x the idle
  // CPU, measured on a 4x-throttled CPU. Same lerp, same feel; the loop
  // just sleeps between scrolls. Touch, keys and the scrollbar scroll
  // natively here and never needed it.
  var rafId = 0, fresh = false;
  function frame(t) {
    // Lenis times each step from its previous frame (its `time` field,
    // v1.2.3). After a rest that gap is seconds long and the first step
    // would jump straight to the target; give the first frame back exactly
    // one ordinary frame step instead.
    if (fresh) {
      lenis.time = t - 1000 / 60;
      fresh = false;
    }
    lenis.raf(t);
    rafId = lenis.isScrolling === "smooth" ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    if (rafId) return;
    fresh = true;
    rafId = requestAnimationFrame(frame);
  }
  lenis.on("virtual-scroll", wake); // every wheel/trackpad input
  var scrollTo = lenis.scrollTo.bind(lenis);
  lenis.scrollTo = function () {
    scrollTo.apply(null, arguments);
    wake();
  };
})();

/* ----------------------------------------------------------------
   Scroll state: <html> carries .is-scrolling while the page moves.
   CSS uses it to freeze the main-thread mascot animations so scroll
   frames stay cheap; the video tiles use it to defer play().
---------------------------------------------------------------- */
(function () {
  "use strict";
  var root = document.documentElement;
  var t = 0;
  var on = false;
  window.addEventListener(
    "scroll",
    function () {
      if (!on) {
        on = true;
        root.classList.add("is-scrolling");
      }
      clearTimeout(t);
      t = setTimeout(function () {
        on = false;
        root.classList.remove("is-scrolling");
      }, 180);
    },
    { passive: true },
  );
})();

/*
   Live clock */
(function () {
  "use strict";
  const root = document.getElementById("clock");
  if (!root) return;

  const hEl = root.querySelector("[data-h]");
  const mEl = root.querySelector("[data-m]");
  const sEl = root.querySelector("[data-s]");
  const apEl = root.querySelector("[data-ampm]");

  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  // Only write to the DOM while the footer is on screen — each write
  // invalidates layout, and nobody sees a clock that's scrolled away.
  let visible = true;

  function tick() {
    if (!visible) return;
    const now = new Date();
    let h = now.getHours();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    hEl.textContent = pad(h);
    mEl.textContent = pad(now.getMinutes());
    sEl.textContent = pad(now.getSeconds());
    apEl.textContent = ampm;
  }

  tick();
  setInterval(tick, 1000);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      for (let i = 0; i < entries.length; i++) {
        visible = entries[i].isIntersecting;
      }
      if (visible) tick(); // catch up the moment it scrolls back in
    }).observe(root);
  }
})();

/*
   Hover preview image that follows the cursor  */
(function () {
  "use strict";
  // Only on devices with a real hovering pointer (mouse/trackpad). This skips
  // phones and tablets, where the follow-the-cursor preview makes no sense and
  // can stick on tap. The element below is never created on touch.
  if (
    !window.matchMedia ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  )
    return;

  // Only the open-source rows carry previews, and that section is hidden
  // for now, so this finds nothing until it's back. Wiring them isn't
  // needed for first paint either: defer it off the critical path.
  const idle = window.requestIdleCallback || function (f) { setTimeout(f, 80); };
  idle(init);

  function init() {
  const items = document.querySelectorAll(".project-item[data-preview]");
  if (!items.length) return;

  // Build the floating element once.
  const preview = document.createElement("div");
  preview.className = "hover-preview";
  preview.setAttribute("aria-hidden", "true");
  const inner = document.createElement("div");
  inner.className = "hover-preview__inner";
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async"; // don't block the main thread while decoding
  inner.appendChild(img);
  preview.appendChild(inner);
  document.body.appendChild(preview);

  let targetX = 0,
    targetY = 0,
    curX = 0,
    curY = 0,
    raf = null,
    visible = false;

  // Reduced motion: the preview still appears (it's informative), but it
  // tracks the cursor 1:1 instead of gliding after it.
  const reduceFollow = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  // Time-based smoothing (exponential, time-constant TAU ms): the old
  // per-frame lerp converged twice as fast on 120Hz screens, so the glide
  // felt stiff on high-refresh displays. dt-based closing is identical at
  // any frame rate, and TAU 110 sits a touch silkier than the old 60Hz feel.
  const TAU = 110;
  let lastT = 0;

  function loop(t) {
    const dt = lastT ? Math.min(t - lastT, 50) : 16.7;
    lastT = t;
    const k = reduceFollow ? 1 : 1 - Math.exp(-dt / TAU);
    curX += (targetX - curX) * k;
    curY += (targetY - curY) * k;
    // Keep ticking only while there's distance left to close. When the cursor
    // stops, snap to the exact target and let the loop idle (start() restarts
    // it on the next mousemove)  no wasted 60fps frames while hovering still.
    if (Math.abs(targetX - curX) > 0.5 || Math.abs(targetY - curY) > 0.5) {
      preview.style.transform = "translate3d(" + curX + "px," + curY + "px,0)";
      raf = requestAnimationFrame(loop);
    } else {
      curX = targetX;
      curY = targetY;
      preview.style.transform = "translate3d(" + curX + "px," + curY + "px,0)";
      raf = null;
      lastT = 0;
    }
  }

  function start() {
    if (!raf) raf = requestAnimationFrame(loop);
  }

  // If a screenshot is missing, don't show a broken/empty box.
  img.addEventListener("error", function () {
    preview.removeAttribute("data-show");
    visible = false;
  });

  items.forEach(function (item) {
    const src = item.getAttribute("data-preview");

    item.addEventListener("mouseenter", function (e) {
      img.src = src;
      // Snap to the cursor on first reveal so it doesn't fly in.
      targetX = curX = e.clientX;
      targetY = curY = e.clientY - 14;
      preview.setAttribute("data-show", "true");
      visible = true;
      start();
    });

    item.addEventListener("mousemove", function (e) {
      // The follow-the-cursor preview is centered on the pointer, so over the
      // small "Case study" link it would sit on top and hide it. Tuck the
      // preview away while the pointer is on that link so it stays visible and
      // clickable; re-show (snapped to the cursor, no fly-in) when leaving it.
      if (e.target.closest && e.target.closest(".case-study-link")) {
        if (visible) {
          preview.removeAttribute("data-show");
          visible = false;
        }
        return;
      }
      if (!visible) {
        preview.setAttribute("data-show", "true");
        visible = true;
        targetX = curX = e.clientX;
        targetY = curY = e.clientY - 14;
      } else {
        targetX = e.clientX;
        targetY = e.clientY - 14;
      }
      start();
    });

    item.addEventListener("mouseleave", function () {
      preview.removeAttribute("data-show");
      visible = false;
    });
  });
  }
})();

/* ----------------------------------------------------------------
   Smooth cursor (hpbrn-style): an outlined arrow that leans into its
   direction of travel and becomes a pointing hand over interactives.
   Position/rotation run on a spring in one rAF loop, writing only
   transform (compositor-friendly); the arrow<->hand swap and theming
   are CSS (.is-hand, tokens). Fine pointers only; reduced motion and
   touch keep the native cursor.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (
    !window.matchMedia ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  var el = document.createElement("div");
  el.className = "smooth-cursor";
  el.setAttribute("aria-hidden", "true");
  // Cursor art borrowed with love from hpbrn.cc; colours ride this site's
  // theme tokens so dark mode flips fill/stroke automatically.
  el.innerHTML =
    '<svg class="cursor-arrow" width="25" height="27" viewBox="0 0 50 54" fill="none">' +
    '<path d="M42.6817 41.1495L27.5103 6.79925C26.7269 5.02557 24.2082 5.02558 23.3927 6.79925L7.59814 41.1495C6.75833 42.9759 8.52712 44.8902 10.4125 44.1954L24.3757 39.0496C24.8829 38.8627 25.4385 38.8627 25.9422 39.0496L39.8121 44.1954C41.6849 44.8902 43.4884 42.9759 42.6817 41.1495Z" ' +
    'fill="var(--body-bg)" stroke="var(--grey1)" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/></svg>' +
    '<svg class="cursor-hand" width="27" height="27" viewBox="0 0 54 54" fill="none">' +
    '<path d="M20.5 31V10.5C20.5 6.5 23 4 26 4C29 4 31.5 6.5 31.5 10.5V22V15C31.5 11.5 34 9.5 37 9.5C40 9.5 42 12 42 15.5V24V18C42 14.5 44.5 12.5 47.5 12.5C50.5 12.5 51.5 15 51.5 18.5V33C51.5 45 43 52 32 52H28C21.5 52 17 48.5 13 44L4.5 34.5C1.5 31 2 27.5 4.5 25C7 22.5 10.5 23 13 25.5L20.5 33Z" ' +
    'fill="var(--body-bg)" stroke="var(--grey1)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(el);
  document.documentElement.classList.add("has-smooth-cursor");

  // Real spring physics, not exponential lerp. A lerp's velocity is
  // discontinuous - it decelerates in steps and "arrives" - while a spring's
  // velocity only ever bends, which is exactly the buttery feel of
  // framer-motion's useSpring (what hpbrn runs). Integrated with dt so the
  // feel is identical on 60Hz and 144Hz displays; dt is clamped so a stalled
  // frame can't make the spring explode.
  var STIFF = 420, DAMP = 34;             // spring knobs: higher STIFF = snappier,
                                          // lower DAMP (vs ~2*sqrt(STIFF)) = livelier
  var tx = 0, ty = 0;                     // pointer target
  var px = 0, py = 0, vx = 0, vy = 0;     // sprung position + velocity
  var rot = 0, rotTarget = 0;             // leaned / unwrapped target angle
  var sc = 1, scTarget = 1;               // press squash
  var raf = null, seen = false, last = 0;

  function frame(now) {
    var dt = Math.min(0.032, (now - last) / 1000) || 0.016;
    last = now;
    // position spring
    vx += ((tx - px) * STIFF - vx * DAMP) * dt;
    vy += ((ty - py) * STIFF - vy * DAMP) * dt;
    px += vx * dt;
    py += vy * dt;
    // Lean into the direction of travel, weighted by speed: at rest the
    // angle simply holds (no threshold, so nothing ever snaps or fidgets).
    var speed = Math.hypot(vx, vy);
    if (speed > 1) {
      var a = Math.atan2(vy, vx) * 180 / Math.PI + 90;
      // unwrap: rotate the short way instead of spinning 350deg
      var delta = ((a - rotTarget + 540) % 360) - 180;
      rotTarget += delta * Math.min(1, speed / 400);
    }
    rot += (rotTarget - rot) * (1 - Math.exp(-dt * 12));
    sc += (scTarget - sc) * (1 - Math.exp(-dt * 20));
    el.style.transform =
      "translate3d(" + (px - 12.5) + "px," + (py - 2.5) + "px,0) rotate(" +
      rot.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
    var settled =
      speed < 0.5 &&
      Math.abs(tx - px) < 0.05 && Math.abs(ty - py) < 0.05 &&
      Math.abs(rotTarget - rot) < 0.05 && Math.abs(scTarget - sc) < 0.003;
    raf = settled ? null : requestAnimationFrame(frame);
  }
  function start() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  document.addEventListener(
    "mousemove",
    function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!seen) {
        seen = true;
        px = tx; py = ty; vx = vy = 0;
        el.classList.add("is-visible");
      }
      start();
    },
    { passive: true }
  );
  // Hand over anything interactive (covers the folders, toggles, links,
  // buttons and the keyboard-focusable scrollers).
  var HAND = "a,button,summary,[role=button],input,select,textarea,[tabindex='0']";
  document.addEventListener("pointerover", function (e) {
    var t = e.target;
    el.classList.toggle("is-hand", !!(t && t.closest && t.closest(HAND)));
  });
  document.addEventListener("mousedown", function () { scTarget = 0.82; start(); });
  document.addEventListener("mouseup", function () { scTarget = 1; start(); });
  // Hide when the pointer leaves the window; the next move re-shows it.
  document.documentElement.addEventListener("mouseleave", function () {
    el.classList.remove("is-visible");
  });
  document.documentElement.addEventListener("mouseenter", function () {
    if (seen) el.classList.add("is-visible");
  });
})();

/*
   "View all" toggles */
(function () {
  "use strict";
  const buttons = document.querySelectorAll(".show-more-btn[aria-controls]");
  Array.prototype.forEach.call(buttons, function (btn) {
    const ul = document.getElementById(btn.getAttribute("aria-controls"));
    if (!ul) return;
    const visible = parseInt(btn.getAttribute("data-visible"), 10) || 3;
    const items = ul.querySelectorAll(".project-item");
    const total = items.length;
    if (total <= visible) return; // nothing to collapse

    const hiddenCount = total - visible;
    const label = btn.querySelector(".show-more-label");

    function apply(collapsed) {
      for (let i = visible; i < total; i++) {
        items[i].classList.toggle("is-extra-hidden", collapsed);
        // Cascade newly revealed items in; removing the class on collapse
        // resets the animation so a re-expand plays it again.
        if (collapsed) {
          items[i].classList.remove("is-revealed");
        } else {
          items[i].style.setProperty("--reveal-i", String(i - visible));
          items[i].classList.add("is-revealed");
        }
      }
      btn.setAttribute("aria-expanded", String(!collapsed));
      if (label)
        label.textContent = collapsed
          ? "View all (" + hiddenCount + " more)"
          : "Show less";
    }

    btn.hidden = false;
    let collapsed = true;
    apply(true);

    btn.addEventListener("click", function () {
      collapsed = !collapsed;
      apply(collapsed);
    });
  });
})();

/*
   Carousel images */
(function () {
  "use strict";
  const imgs = document.querySelectorAll(".photo-scroller img");
  Array.prototype.forEach.call(imgs, function (img) {
    function hide() {
      img.style.display = "none";
    }
    img.addEventListener("error", hide);
    if (img.complete && img.naturalWidth === 0) hide();
  });
})();

/*
   Sparrow: sits while you scroll (up or down); takes off and
   glides once you pause. The glide is a CSS animation, so a flying
   bird costs zero main-thread work per frame (the old rAF loop wrote
   a transform every frame, forcing a full render commit even while
   the page was otherwise idle). JS only starts/stops the animation;
   a negative animation-delay resumes the flight from wherever the
   bird sat down, so nothing jumps. */
(function () {
  "use strict";
  const bird = document.querySelector(".bird");
  if (!bird) return;
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const lift = bird.querySelector(".bird-lift");
  const sprite = bird.querySelector(".bird-sprite");

  const SPEED = 0.08; // px per ms (gentle glide)
  const LAPS = 3; // then it settles, so an idle page goes fully quiet
  let flying = false;
  let laps = 0;
  let scrollTimer = 0;

  function span() {
    return window.innerWidth + 150; // -70px start to 100vw+80px end
  }

  // Where it is, worked out from the clock: the glide is linear, so no
  // getComputedStyle (that forced a style recalc as every scroll began).
  // The animation runs on the document timeline, so read that clock.
  const tl = document.timeline;
  function now() { return (tl && tl.currentTime) || performance.now(); }
  let x = -70, t0 = 0, dur = 1, w = 1;
  function currentX() {
    return -70 + (((now() - t0) % dur) / dur) * w;
  }

  function startFly() {
    if (flying) return;
    flying = true;
    bird.classList.remove("is-sitting");
    lift.classList.add("is-up");
    sprite.classList.add("is-flying");
    w = span();
    dur = w / SPEED;
    const into = Math.min(Math.max((x + 70) / w, 0), 1) * dur;
    t0 = now() - into;
    bird.style.setProperty("--glide-dur", dur + "ms");
    bird.style.animationDelay = (-into).toFixed(0) + "ms";
    bird.style.transform = "";
    bird.classList.add("is-gliding");
    laps = 0;
  }

  function sit() {
    if (!flying) return;
    flying = false;
    // Freeze in place: pin the animated position as an inline transform
    // before removing the animation, so the bird doesn't snap back.
    x = currentX();
    bird.style.transform = "translate3d(" + x + "px,0,0)";
    bird.classList.remove("is-gliding");
    lift.classList.remove("is-up");
    sprite.classList.remove("is-flying");
    bird.classList.add("is-sitting");
  }

  bird.addEventListener("animationiteration", function (e) {
    if (e.target === bird && ++laps >= LAPS) sit(); // the next scroll wakes it
  });

  window.addEventListener(
    "scroll",
    function () {
      sit();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(startFly, 280);
    },
    { passive: true },
  );

  startFly();
})();

/*
   Chat: copy email (button + press C) */
(function () {
  "use strict";
  const EMAIL = "atishaytuliiaf@gmail.com";
  const copyBtn = document.getElementById("copy-email");
  // Live region built up-front and empty: screen readers only announce
  // changes inside an existing live region, so a lazily-created one would
  // stay silent on the first copy. role="status" = polite announcement.
  // (.copy-toast is opacity:0 until .show, so the empty node is invisible.)
  const toast = document.createElement("div");
  toast.className = "copy-toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  let toastT = 0;
  function showToast() {
    toast.textContent = "Email copied";
    toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      toast.classList.remove("show");
      // Clear so the next copy is a fresh change and re-announces.
      toast.textContent = "";
    }, 1600);
  }
  // Confirm only once the copy really worked. If the clipboard is
  // unavailable or refuses, the button opens the mail app instead; the "c"
  // shortcut doesn't, so a stray key never navigates away.
  function copyEmail(fromKey) {
    const mail = function () {
      if (fromKey !== true) window.location.href = "mailto:" + EMAIL;
    };
    if (!navigator.clipboard || !navigator.clipboard.writeText) return mail();
    navigator.clipboard.writeText(EMAIL).then(copied, mail);
  }
  let labelT;
  function copied() {
    if (copyBtn) {
      const lbl = copyBtn.querySelector(".chat-btn-label");
      if (lbl) {
        // keep the real label once, so a quick second copy can't save
        // "Copied!" as the label to restore
        if (!lbl.dataset.label) lbl.dataset.label = lbl.textContent;
        lbl.textContent = "Copied!";
        clearTimeout(labelT);
        labelT = setTimeout(function () {
          lbl.textContent = lbl.dataset.label;
        }, 1400);
      }
    }
    showToast();
  }
  if (copyBtn) copyBtn.addEventListener("click", copyEmail);
  document.addEventListener("keydown", function (e) {
    if (
      (e.key === "c" || e.key === "C") &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.repeat
    ) {
      const t = e.target;
      const tag = (t && t.tagName ? t.tagName : "").toLowerCase();
      // Never hijack "c" while the user is typing anywhere editable.
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        (t && t.isContentEditable)
      )
        return;
      copyEmail(true);
    }
  });
})();

/* ----------------------------------------------------------------
   Loading shimmer: until a screenshot, photo or video poster arrives,
   its box shows a soft sweep of light (CSS: img/video.is-loading). On
   only while the box is on screen, since an animation off screen still
   costs every frame, and off the moment the picture lands. Cut-outs and
   icons are skipped: a box behind a transparent picture would show.
   The video tiles call it too.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  const waiting = new Set();
  const io = new IntersectionObserver(function (entries) {
    for (let i = 0; i < entries.length; i++) {
      const el = entries[i].target;
      if (waiting.has(el)) el.classList.toggle("is-loading", entries[i].isIntersecting);
    }
  });
  function done(el) {
    waiting.delete(el);
    io.unobserve(el);
    el.classList.remove("is-loading");
  }
  function watch(el) {
    waiting.add(el);
    io.observe(el);
  }
  window.folioLoading = { watch: watch, done: done };
  Array.prototype.forEach.call(document.querySelectorAll(".sw-bg, .sw-shot, .fv-shot > img, .cse-web img"), function (img) {
    if (img.complete) return; // loaded, or already failed: either way, no shimmer
    watch(img);
    const end = function () { done(img); };
    img.addEventListener("load", end, { once: true });
    img.addEventListener("error", end, { once: true });
  });
})();

/* ----------------------------------------------------------------
   Selected work demos: a card whose frame has data-video plays that
   demo in its glass bezel while pointed at or focused. Hover devices
   only, never for reduced motion, and nothing downloads until the
   pointer first reaches the card; the screenshot stays underneath until
   the video is really playing, so there's never a blank frame.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (
    !window.matchMedia ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  Array.prototype.forEach.call(document.querySelectorAll(".sw-frame[data-video]"), function (frame) {
    const card = frame.closest(".sw-card");
    if (!card) return;
    let vid = null, on = false, intent = 0;
    function make() {
      vid = document.createElement("video");
      vid.className = "sw-vid";
      vid.muted = true; // before src, or autoplay rules refuse it
      vid.setAttribute("muted", "");
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute("aria-hidden", "true");
      vid.src = frame.getAttribute("data-video");
      vid.addEventListener("playing", function () {
        if (on) card.classList.add("is-playing");
      });
      frame.appendChild(vid);
    }
    function play() {
      on = true;
      if (!vid) make();
      const p = vid.play();
      if (p && p.catch) p.catch(function () {});
    }
    // A short pause first: cards scrolling under a resting mouse also get
    // pointerenter, and shouldn't each start a download.
    function start() {
      clearTimeout(intent);
      intent = setTimeout(play, 140);
    }
    function stop() {
      clearTimeout(intent);
      on = false;
      card.classList.remove("is-playing");
      if (vid) vid.pause();
    }
    card.addEventListener("pointerenter", start);
    card.addEventListener("pointerleave", stop);
    // keyboard focus only: a click focuses the link too, and coming back
    // from the tab it opened would otherwise start the demo by itself
    card.addEventListener("focus", function () {
      if (card.matches(":focus-visible")) start();
    });
    card.addEventListener("blur", stop);
  });
})();

/* ----------------------------------------------------------------
   Creative-coding video tiles: play muted and inline (needed for
   reliable autoplay), pause off-screen, and honour reduced motion.
---------------------------------------------------------------- */
(function () {
  "use strict";
  const vids = document.querySelectorAll(".video-scroller video");
  if (!vids.length) return;
  // Posters (data-poster) load only when the row comes within 600px of the
  // screen: the eleven of them are ~105 KB, about a third of the page, for
  // a section far below the fold. The whole row at once, because tiles
  // scrolled sideways inside it would otherwise pop in black.
  const row = document.querySelector(".video-scroller");
  function posters() {
    Array.prototype.forEach.call(vids, function (v) {
      if (v.dataset.poster) {
        v.poster = v.dataset.poster;
        v.removeAttribute("data-poster");
        // black until the poster lands: shimmer instead (same URL, so the
        // browser fetches it once)
        if (window.folioLoading) {
          window.folioLoading.watch(v);
          const pic = new Image();
          const end = function () { window.folioLoading.done(v); };
          pic.onload = pic.onerror = end;
          pic.src = v.poster;
          v.addEventListener("loadeddata", end, { once: true }); // or it's already playing
        }
      }
    });
  }
  if ("IntersectionObserver" in window) {
    const pio = new IntersectionObserver(
      function (entries) {
        if (entries[0].isIntersecting) {
          posters();
          pio.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    pio.observe(row);
  } else {
    posters();
  }
  const reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return; // keep posters static, no autoplay

  if (!("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(vids, function (v) {
      v.play().catch(function () {});
    });
    return;
  }
  // Starting a video is expensive (decoder spin-up); doing it mid-scroll
  // caused a visible hitch since Lenis scrolling rides the main thread.
  // Plays queue while .is-scrolling and flush once the page settles.
  const visible = new Set();
  let flushTimer = 0;
  function flush() {
    clearTimeout(flushTimer);
    if (document.documentElement.classList.contains("is-scrolling")) {
      flushTimer = setTimeout(flush, 200);
      return;
    }
    visible.forEach(function (v) {
      if (v.paused) v.play().catch(function () {});
    });
  }
  const io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          visible.add(e.target);
        } else {
          visible.delete(e.target);
          e.target.pause();
        }
      });
      flush();
    },
    { threshold: 0.25 },
  );
  Array.prototype.forEach.call(vids, function (v) {
    io.observe(v);
  });
})();

/* ----------------------------------------------------------------
   GitHub activity: real contributions as a cobalt grid, a styled day
   tooltip, a column-by-column reveal, and a "Most active in" sheet of
   the repos pushed to lately. Each piece fails on its own: if the
   calendar can't load, the section falls back to heading + link; if
   only the repos can't, the sheet just never appears.
---------------------------------------------------------------- */
(function () {
  "use strict";
  const graph = document.getElementById("gh-graph");
  if (!graph) return;
  const section = graph.closest(".gh-activity");
  const USER = "atishaytuli07";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const DATE_FMT = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const NUM_FMT = new Intl.NumberFormat("en-US");

  function describe(count, date) {
    const noun = count === 1 ? "contribution" : "contributions";
    const when = DATE_FMT.format(new Date(date + "T00:00:00"));
    return (count || "No") + " " + noun + " on " + when;
  }

  fetch("https://github-contributions-api.jogruber.de/v4/" + USER + "?y=last")
    .then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(function (data) {
      const days = (data && data.contributions) || [];
      if (!days.length) throw 0;
      return days;
    })
    // Drawing ~370 cells is wasted work at load for a section far below the
    // fold, so it waits until the section comes within 800px of the screen
    // (or is first shown, after loading in Creative mode).
    .then(function (days) {
      if (!section || !("IntersectionObserver" in window)) return days;
      return new Promise(function (resolve) {
        const near = new IntersectionObserver(
          function (entries) {
            if (!entries.some(function (e) { return e.isIntersecting; })) return;
            near.disconnect();
            resolve(days);
          },
          { rootMargin: "800px 0px" }
        );
        near.observe(section);
      });
    })
    // The failure handler covers only the request and its data, so a bug in
    // drawing the graph surfaces in the console instead of hiding the graph.
    .then(function (days) {
      const first = new Date(days[0].date + "T00:00:00");
      const pad = first.getDay();
      const frag = document.createDocumentFragment();
      let total = 0;
      for (let i = 0; i < pad; i++) {
        const e = document.createElement("span");
        e.className = "gh-cell gh-pad";
        frag.appendChild(e);
      }
      days.forEach(function (d, n) {
        const c = document.createElement("span");
        c.className = "gh-cell gh-l" + (d.level || 0);
        c.dataset.count = d.count;
        c.dataset.date = d.date;
        // grid slot (pads included): lets the tooltip place itself from
        // arithmetic instead of measuring the cell
        c.dataset.i = pad + n;
        total += d.count;
        frag.appendChild(c);
      });
      graph.appendChild(frag);
      // The year is a few px wider than the column on desktop and much wider
      // on phones, so keep it scrolled to today, the way GitHub does, and tell
      // the reveal how many columns fit. Both need sizes, and reading sizes at
      // the wrong moment forces a whole-page layout (~18ms right after the
      // Creative -> Minimal switch). A ResizeObserver runs just after layout,
      // when reading is free, and it also fires when the section is first
      // shown after loading in Creative mode, and on window resize.
      const body = graph.parentElement;
      const fit = function (width) {
        graph.scrollLeft = graph.scrollWidth;
        const gs = getComputedStyle(graph);
        const pitch = parseFloat(gs.gridAutoColumns) + parseFloat(gs.columnGap) || 10;
        if (body) body.style.setProperty("--gh-cols", Math.max(1, Math.ceil(width / pitch)));
      };
      if ("ResizeObserver" in window) {
        new ResizeObserver(function (entries) {
          const w = entries[0].contentRect.width;
          if (w) fit(w);
        }).observe(graph);
      } else {
        fit(graph.clientWidth);
      }

      const label = NUM_FMT.format(total) + " contributions in the last year";
      graph.setAttribute("aria-label", label);
      const totalEl = section && section.querySelector(".gh-total");
      if (totalEl) totalEl.textContent = label;

      sweep();
      tooltip();
    }, function () {
      graph.style.display = "none";
      if (section) {
        section.classList.add("gh-no-repos");
        const foot = section.querySelector(".gh-foot");
        if (foot) foot.style.display = "none";
        // no wall to peek over, so hide the pandas too
        const peeks = section.querySelectorAll(".gh-peek");
        for (let i = 0; i < peeks.length; i++) peeks[i].style.display = "none";
        // and nothing for the sheet to open over
        const sheetEl = section.querySelector(".gh-repos");
        if (sheetEl) sheetEl.hidden = true;
      }
    });

  /* Reveal the grid a column at a time the first time it's actually seen,
     by sliding off the curtain drawn by .gh-body::before (see app.css). The
     step count is the columns that fit the box, so each step lands on a
     column edge. */
  function sweep() {
    const body = graph.parentElement;
    if (reduce.matches || !body || !("IntersectionObserver" in window)) return;
    body.classList.add("gh-wait");
    // Nothing is measured here (the ResizeObserver above already set the
    // scroll and --gh-cols); this only flips classes.
    const io = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        body.addEventListener("animationend", function end(e) {
          if (e.animationName !== "gh-sweep") return;
          body.removeEventListener("animationend", end);
          body.classList.remove("gh-sweep");
        });
        body.classList.remove("gh-wait");
        body.classList.add("gh-sweep");
      },
      { threshold: 0.35 }
    );
    io.observe(body);
  }

  /* One tooltip for all 365 cells, via delegation. Mouse hides it on leave;
     a tap keeps it up until the next scroll or a tap somewhere else.

     Moving across the grid never reads layout. Reading a rect right after
     changing the tip's text forces a synchronous layout of the whole page,
     which measured ~6ms per cell at 4x CPU throttle. Instead: the grid's
     rect and pitch are read once per hover session, a cell's position is
     its grid slot times the pitch, and the tip's width comes from canvas
     measureText, which needs no layout at all. */
  function tooltip() {
    const tip = document.createElement("div");
    tip.className = "gh-tip";
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);
    let ctx = null; // canvas for measureText, made on first hover
    let current = null;
    let geo = null; // grid rect + pitch; dropped on any scroll or resize
    let vw = window.innerWidth;

    function measure() {
      const g = graph.getBoundingClientRect();
      const gs = getComputedStyle(graph);
      const ts = getComputedStyle(tip);
      const cell = parseFloat(gs.gridAutoColumns);
      geo = {
        left: g.left - graph.scrollLeft,
        top: g.top,
        cell: cell,
        col: cell + parseFloat(gs.columnGap),
        row: parseFloat(gs.gridTemplateRows) + parseFloat(gs.rowGap),
        padX: parseFloat(ts.paddingLeft) + parseFloat(ts.paddingRight),
        h: parseFloat(ts.lineHeight) + parseFloat(ts.paddingTop) + parseFloat(ts.paddingBottom),
      };
      if (!ctx) ctx = document.createElement("canvas").getContext("2d");
      ctx.font = ts.fontWeight + " " + ts.fontSize + " " + ts.fontFamily;
    }
    window.addEventListener(
      "resize",
      function () {
        vw = window.innerWidth;
        geo = null;
      },
      { passive: true }
    );
    // capture, to also catch the grid's own horizontal scroll; but only the
    // page and the grid matter, not some other scroller elsewhere
    window.addEventListener(
      "scroll",
      function (e) {
        if (e.target !== document && e.target !== graph) return;
        geo = null;
        hide();
      },
      { capture: true, passive: true }
    );

    function hide() {
      if (!current) return;
      current = null;
      tip.classList.remove("is-on");
    }
    function show(cell) {
      if (cell === current) return;
      if (!geo) measure();
      const wasHidden = !current;
      current = cell;
      const text = describe(+cell.dataset.count, cell.dataset.date);
      const i = +cell.dataset.i;
      const w = ctx.measureText(text).width + geo.padX;
      const x = geo.left + Math.floor(i / 7) * geo.col + geo.cell / 2;
      const y = geo.top + (i % 7) * geo.row;
      const edge = 8 + w / 2;
      const cx = Math.min(Math.max(x, edge), vw - edge);
      tip.textContent = text;
      tip.style.translate = cx - w / 2 + "px " + (y - geo.h - 8) + "px";
      if (wasHidden) tip.classList.add("is-on");
    }

    graph.addEventListener("pointerover", function (e) {
      const cell = e.target.closest(".gh-cell");
      // the 2px gaps report the grid itself: keep the tip, don't flicker
      if (!cell) return;
      if (cell.classList.contains("gh-pad")) return hide();
      show(cell);
    });
    graph.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") hide();
    });
    document.addEventListener("pointerdown", function (e) {
      if (current && !graph.contains(e.target)) hide();
    });
  }

  /* ---------- "Most active in" ----------
     Counted from public push events. GitHub no longer includes the commit
     list in push payloads, so this counts pushes, and says so. */
  const sheet = section && section.querySelector(".gh-repos");
  if (!sheet) return;
  const STACK = 3;
  const CACHE = "gh-repos-v1";

  let cached = null;
  try {
    cached = JSON.parse(sessionStorage.getItem(CACHE) || "null");
  } catch (e) {}
  if (cached && Date.now() - cached.t < 3600000) {
    build(cached.repos);
  } else if ("IntersectionObserver" in window) {
    // The section sits far below the fold. Don't open a connection to a new
    // origin during page load for it; start when it's ~a screen away. The
    // bar's space is already reserved, so arriving late shifts nothing.
    const near = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        near.disconnect();
        loadRepos();
      },
      { rootMargin: "800px 0px" }
    );
    near.observe(section);
  } else {
    loadRepos();
  }

  function loadRepos() {
    fetch("https://api.github.com/users/" + USER + "/events/public?per_page=100")
      .then(function (r) {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(function (events) {
        const counts = new Map();
        events.forEach(function (ev) {
          if (ev.type !== "PushEvent" || !ev.repo) return;
          counts.set(ev.repo.name, (counts.get(ev.repo.name) || 0) + 1);
        });
        const repos = Array.from(counts)
          .sort(function (a, b) {
            return b[1] - a[1];
          })
          .slice(0, STACK)
          .map(function (entry) {
            return { full: entry[0], count: entry[1] };
          });
        try {
          sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), repos: repos }));
        } catch (e) {}
        build(repos);
      })
      .catch(function () {
        build([]);
      });
  }

  function avatar(repo) {
    const parts = repo.full.split("/");
    const el = document.createElement("span");
    el.className = "gh-av";
    // decorative: the repo name right beside it is the accessible label
    el.setAttribute("aria-hidden", "true");
    // GitHub has no per-repo logo. Someone else's repo gets its owner's
    // avatar; my own get their initial.
    if (parts[0].toLowerCase() !== USER) {
      const img = document.createElement("img");
      img.src = "https://github.com/" + parts[0] + ".png?size=48";
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      el.appendChild(img);
    } else {
      el.textContent = parts[1].charAt(0);
    }
    return el;
  }

  function build(repos) {
    if (!repos || !repos.length || graph.style.display === "none") {
      if (section) section.classList.add("gh-no-repos");
      return;
    }
    const stack = sheet.querySelector(".gh-stack");
    const list = sheet.querySelector(".gh-repo-list");
    const toggle = sheet.querySelector(".gh-repo-toggle");

    repos.forEach(function (repo, i) {
      stack.appendChild(avatar(repo));

      const li = document.createElement("li");
      li.style.setProperty("--i", i);
      const a = document.createElement("a");
      a.className = "gh-repo";
      a.href = "https://github.com/" + repo.full;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.appendChild(avatar(repo));
      const name = document.createElement("span");
      name.className = "gh-repo-name";
      name.textContent = repo.full.split("/")[1];
      const count = document.createElement("span");
      count.className = "gh-repo-count";
      count.textContent = repo.count + (repo.count === 1 ? " push" : " pushes");
      a.appendChild(name);
      a.appendChild(count);
      li.appendChild(a);
      list.appendChild(li);
    });

    // closed rows are clipped out of sight; keep them out of the tab order too
    list.inert = true;
    sheet.hidden = false;

    // FLIP: the stack avatars fly into the rows on open and back on close,
    // so the same three circles read as moving, not swapping.
    //
    // The stack->row offsets only change when the sheet resizes, so a
    // ResizeObserver measures them (its callback runs right after layout,
    // when reading is free) and a click reads no layout at all. Measuring
    // on click forced two whole-page layouts: ~22ms per click at 4x CPU.
    // offsetLeft/Top are relative to the sheet and ignore transforms, so a
    // resize mid-flight can't poison them.
    const stackAvs = stack.children;
    const rowAvs = list.querySelectorAll(".gh-av");
    let deltas = [];
    function measureDeltas() {
      if (!sheet.offsetParent) return; // display:none (Creative mode)
      deltas = Array.prototype.map.call(stackAvs, function (s, i) {
        const r = rowAvs[i];
        return r ? { x: s.offsetLeft - r.offsetLeft, y: s.offsetTop - r.offsetTop } : null;
      });
    }
    if ("ResizeObserver" in window) new ResizeObserver(measureDeltas).observe(sheet);
    else measureDeltas();

    // Where an avatar is drawn right now, relative to its layout slot: zero
    // unless it's mid-flight. Worked out from the flight we started and its
    // eased progress, so a click never has to flush style to ask the browser.
    const flights = new Map(); // element -> { anim, x, y }
    function drift(el) {
      const f = flights.get(el);
      flights.delete(el);
      if (!f || f.anim.playState !== "running") return { x: 0, y: 0 };
      const p = f.anim.effect.getComputedTiming().progress || 0;
      f.anim.cancel();
      return { x: f.x * (1 - p), y: f.y * (1 - p) };
    }

    function set(open) {
      if (open === sheet.classList.contains("is-open")) return;
      const from = open ? stackAvs : rowAvs;
      const to = open ? rowAvs : stackAvs;
      const sign = open ? 1 : -1;
      // start from wherever the outgoing circle is drawn right now, so a
      // click mid-flight reverses smoothly instead of jumping
      const starts = Array.prototype.map.call(from, function (el, i) {
        const d = deltas[i];
        const now = drift(el);
        return d ? { x: sign * d.x + now.x, y: sign * d.y + now.y } : null;
      });
      sheet.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? "Hide most active repositories" : "Show most active repositories"
      );
      list.inert = !open;
      if (reduce.matches || !Element.prototype.animate) return;
      Array.prototype.forEach.call(to, function (el, i) {
        const s = starts[i];
        if (!s) return;
        const anim = el.animate([{ translate: s.x + "px " + s.y + "px" }, { translate: "0 0" }], {
          duration: 560,
          easing: "cubic-bezier(0.34, 1.3, 0.64, 1)",
        });
        flights.set(el, { anim: anim, x: s.x, y: s.y });
      });
    }

    toggle.addEventListener("click", function () {
      set(!sheet.classList.contains("is-open"));
    });
    sheet.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !sheet.classList.contains("is-open")) return;
      set(false);
      toggle.focus();
    });
  }
})();

/* ----------------------------------------------------------------
   Minimal / Creative mode toggle with a cross-fade on switch.
---------------------------------------------------------------- */
(function () {
  "use strict";
  const btns = document.querySelectorAll(".mode-btn");
  if (!btns.length) return;
  const shell = document.querySelector(".page-shell");
  function apply(mode) {
    document.body.classList.toggle("creative-mode", mode === "creative");
    // Lets other parts (the folder view) react when the mode actually
    // changes, after the fade, not when the button is pressed.
    document.dispatchEvent(new CustomEvent("folio:mode", { detail: mode }));
    Array.prototype.forEach.call(btns, function (b) {
      const on = b.getAttribute("data-mode") === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    try {
      localStorage.setItem("folio-mode", mode);
    } catch (e) {}
  }
  // A quick second click replaces the first: the pending switch is
  // cancelled, so the last mode clicked is always the one that sticks.
  let pending = null, timer = 0;
  function set(mode, instant) {
    const current =
      pending || (document.body.classList.contains("creative-mode") ? "creative" : "minimal");
    if (instant || !shell) {
      clearTimeout(timer); pending = null;
      shell && shell.classList.remove("is-switching");
      apply(mode);
      return;
    }
    if (mode === current) return;
    clearTimeout(timer);
    pending = mode;
    shell.classList.add("is-switching");
    timer = setTimeout(function () {
      pending = null;
      apply(mode);
      requestAnimationFrame(function () {
        // a click in between has started a new fade: leave it be
        if (!pending) shell.classList.remove("is-switching");
      });
    }, 250);
  }
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener("click", function () {
      set(b.getAttribute("data-mode"));
    });
  });
  let saved = null;
  try {
    saved = localStorage.getItem("folio-mode");
  } catch (e) {}
  if (saved === "creative") set("creative", true);
})();

/* ----------------------------------------------------------------
   Creative mode: category folders open in place to reveal their work.
---------------------------------------------------------------- */
(function () {
  "use strict";
  const foldersEl = document.querySelector(".folders");
  const viewsEl = document.querySelector(".folder-views");
  if (!foldersEl || !viewsEl) return;
  const folders = Array.prototype.slice.call(document.querySelectorAll(".folder[data-cat]"));
  const viewOf = function (f) {
    return viewsEl.querySelector('.folder-view[data-cat="' + f.getAttribute("data-cat") + '"]');
  };
  const SHORT = { cases: "Case studies", products: "Products", clientworks: "Clients", wins: "Wins" };
  const nameOf = function (f) {
    const t = viewOf(f) && viewOf(f).querySelector(".fv-title");
    return t ? t.textContent.trim() : "";
  };
  function hideViews() {
    Array.prototype.forEach.call(viewsEl.querySelectorAll(".folder-view"), function (v) {
      v.setAttribute("hidden", "");
    });
  }
  // The Case studies list has an address, /#case-studies, so Back on a case
  // study (the link, or the browser's own button) returns to the list.
  const HASH = "#case-studies";
  function setHash(on) {
    if (on === (location.hash === HASH)) return;
    history.replaceState(history.state, "", location.pathname + location.search + (on ? HASH : ""));
  }
  // An open folder is a page of its own: the hero and Selected work step
  // aside (body.fv-open), leaving its cards and the footer.
  function showFolders() {
    setHash(false);
    hideViews();
    foldersEl.removeAttribute("hidden");
    document.body.classList.remove("fv-open");
  }
  // Remember which folder opened the current view so Back can hand
  // keyboard focus straight back to it instead of dropping it at <body>.
  let lastFolder = null;
  function open(f) {
    const view = viewOf(f);
    if (!view) return;
    lastFolder = f;
    setHash(f.getAttribute("data-cat") === "cases");
    foldersEl.setAttribute("hidden", "");
    hideViews();
    document.body.classList.add("fv-open");
    view.removeAttribute("hidden");
    // Lenis ignores native scrolls while it is still gliding, so jump
    // through it when it is running.
    if (window.lenis) window.lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: "instant" });
    const t = view.querySelector(".fv-title");
    if (t) {
      t.setAttribute("tabindex", "-1");
      t.focus({ preventScroll: true });
    }
    // on a phone the tab row scrolls sideways: bring the open tab into it
    const strip = view.querySelector(".fv-tabs");
    const cur = strip && strip.querySelector("[aria-current]");
    if (cur && strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = 0;
      const cr = cur.getBoundingClientRect(), sr = strip.getBoundingClientRect();
      strip.scrollLeft = cr.left - sr.left - (strip.clientWidth - cr.width) / 2;
    }
  }
  // Above every view: Back, then a row of folder tabs, one per folder,
  // the open one joined to the page below it, so any folder is one tap
  // away without going back first.
  folders.forEach(function (f, i) {
    const view = viewOf(f);
    const back = view && view.querySelector(".fv-back");
    if (!back) return;
    // one bar: the Back pill, then the tabs (which scroll on a phone)
    const bar = document.createElement("div");
    bar.className = "fv-bar";
    back.parentNode.insertBefore(bar, back);
    bar.appendChild(back);
    const tabs = document.createElement("nav");
    tabs.className = "fv-tabs";
    tabs.setAttribute("aria-label", "Folders");
    folders.forEach(function (g, j) {
      const cat = g.getAttribute("data-cat");
      const t = document.createElement("button");
      t.type = "button";
      t.className = "fv-tab";
      t.setAttribute("data-cat", cat);
      // short labels so all six fit the column; the full name is announced
      t.textContent = SHORT[cat] || nameOf(g);
      if (SHORT[cat]) t.setAttribute("aria-label", nameOf(g));
      if (j === i) t.setAttribute("aria-current", "page");
      else t.addEventListener("click", function () { open(g); });
      tabs.appendChild(t);
    });
    bar.appendChild(tabs);

    back.addEventListener("click", function () {
      showFolders();
      // Only Back restores focus; the minimal-mode switch also calls
      // showFolders but must not focus a folder that's about to hide.
      // Back lands at the top of the page, the switch and the sun in view;
      // keyboard focus still goes to the folder it came from.
      if (window.lenis) {
        window.lenis.resize(); // its limit is still the short folder view's
        window.lenis.scrollTo(0, { immediate: true, force: true });
      } else window.scrollTo({ top: 0, behavior: "instant" });
      if (lastFolder) lastFolder.focus({ preventScroll: true });
    });
  });
  folders.forEach(function (f) {
    f.addEventListener("click", function () { open(f); });
  });
  // Close any open folder only once Minimal is really applied (after the
  // fade), so the wrong screen never flashes and a quick switch back to
  // Creative keeps the folder open.
  document.addEventListener("folio:mode", function (e) {
    if (e.detail === "minimal") showFolders();
  });
  if (location.hash === HASH) {
    const cases = folders.filter(function (f) { return f.getAttribute("data-cat") === "cases"; })[0];
    if (cases) open(cases);
  }
})();

/* ----------------------------------------------------------------
   Gold-mine "Receipts": notification cards slide in when scrolled to.
---------------------------------------------------------------- */
(function () {
  "use strict";
  const gm = document.querySelector(".gold-mine");
  if (!gm) return;
  if (!("IntersectionObserver" in window)) {
    gm.classList.add("is-revealed");
    return;
  }
  const io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          gm.classList.add("is-revealed");
          io.disconnect();
        }
      });
    },
    { threshold: 0.18 },
  );
  io.observe(gm);
})();


/* ----------------------------------------------------------------
   Decorative loops (dog, frog, birds' nest, footer butterfly, clock
   colon, sunflower, jeep, the footer status dot, the doll's tap hint,
   the car fight, the mono folder-card icons)
   pause their CSS animations while off-screen.
   Several animate SVG internals, which run on the main thread every
   frame: no reason to pay that for pixels nobody can see.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  const els = document.querySelectorAll(".section-mascot, .birds-nest, .butterfly, .clock-colon, .sunflower, .jeep, .cf-dot, .dz, .cf-fight, .fv-card-icon--mono");
  if (!els.length) return;
  // Some loops (the car fight, the status dot) run a few rounds and rest,
  // so nothing animates forever while someone reads. Coming back into view
  // replays them: dropping the animation for one frame starts it fresh
  // (play() would also restart it, but would then ignore the paused state).
  function replay(el) {
    if (!el.getAnimations) return;
    const done = el.getAnimations({ subtree: true }).some(function (a) {
      return a.playState === "finished";
    });
    if (!done) return;
    el.classList.add("anim-reset");
    void el.offsetWidth;
    el.classList.remove("anim-reset");
  }
  const io = new IntersectionObserver(
    function (entries) {
      for (let i = 0; i < entries.length; i++) {
        const el = entries[i].target, on = entries[i].isIntersecting;
        el.classList.toggle("anim-paused", !on);
        if (on) replay(el);
      }
    },
    { rootMargin: "80px 0px" },
  );
  Array.prototype.forEach.call(els, function (el) {
    io.observe(el);
  });
  // Pointing at the resting cars starts another round.
  const fight = document.querySelector(".cf-fight");
  if (fight) fight.addEventListener("pointerenter", function () { replay(fight); });
})();

/* ----------------------------------------------------------------
   The playful layer - shake the trees, poke the clouds, sound, the
   sun's "Call it a night" hint, the mascots' hover reactions, the
   photo's outfit swap, the Creative folders' butterflies, the tow
   plane's cloth, the dress-up doll and the jeep - lives in
   play.js + styles/play.css. None of it is needed to show the page, so
   both are fetched only after the load event, once the main thread is
   idle: they never compete with first paint, LCP or the hero.
---------------------------------------------------------------- */
(function () {
  "use strict";
  function add(name, failed) {
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "./styles/" + name + ".css";
    document.head.appendChild(css);
    var s = document.createElement("script");
    s.src = "./" + name + ".js";
    if (failed) s.onerror = failed;
    // styles first, so nothing shows unstyled
    css.onload = css.onerror = function () { document.body.appendChild(s); };
  }
  // chat.js is the chat behind the bubble beside the photo. The bubble is on
  // screen before chat.js is, so a click in that gap fetches it right away
  // and is remembered: chat.js opens itself when it finds data-asked.
  var say = document.querySelector(".say");
  function early() {
    say.dataset.asked = "";
    chat();
  }
  function chat() {
    if (chat.done) return;
    chat.done = true;
    // a dropped connection: the next click tries again
    add("chat", function () { chat.done = false; listen(); });
  }
  function listen() {
    if (say) say.addEventListener("click", early, { once: true });
  }
  listen();
  function inject() {
    add("play");
    chat();
  }
  function whenIdle() {
    (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(inject, { timeout: 2000 });
  }
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
})();

/* Folder stagger indices (for the cascade-in). */
(function () {
  "use strict";
  Array.prototype.forEach.call(
    document.querySelectorAll(".folders .folder"),
    function (f, i) {
      f.style.setProperty("--i", i);
    },
  );
})();

/* ----------------------------------------------------------------
   Subtle scroll parallax on the pixel clouds  a touch of depth as
   you scroll out of the hero. Off for reduced motion.
---------------------------------------------------------------- */
(function () {
  "use strict";
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const clouds = document.querySelectorAll(".cloud");
  if (!clouds.length) return;
  let ticking = false;
  let lastY = -1;
  function update() {
    ticking = false;
    // The clouds have drifted off the top within the first screen, so stop
    // there instead of restyling them on every scroll frame down the page.
    const y = Math.min(window.scrollY || window.pageYOffset || 0, window.innerHeight);
    if (y === lastY) return;
    lastY = y;
    for (let i = 0; i < clouds.length; i++) {
      // Drift gently down and a touch to the right as you scroll. The second
      // cloud's larger x-factor lets it lead, so they separate a little.
      clouds[i].style.transform =
        "translate3d(" +
        (y * (0.09 + i * 0.05)).toFixed(1) +
        "px," +
        (y * (0.14 + i * 0.07)).toFixed(1) +
        "px,0)";
    }
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
})();
/* ----------------------------------------------------------------
   Race track: a top-down oval racetrack on <canvas>, in the site's
   pixel-art language. The sprites are the hand-drawn pixel tortoise and
   rabbit (same rect data as the other pixel animals). The hare dashes
   ahead, naps just short of the checkered finish, and the tortoise plods
   past it to win. Field + track paint once to an offscreen buffer; each
   frame redraws only the two sprites. Paused off-screen, static frame for
   reduced motion, repainted on theme change.
---------------------------------------------------------------- */
(function () {
  "use strict";
  // tortoise 24x16, 15 rects |  rabbit 22x16, 37 rects
  var TPAL=["#7a8c5c","#6a7c4c","#94a878","#9a8860","#2c2c2c","#c4b890"];
  var TDAT=[[7.0,2.0,10.0,2.0,0],[5.0,4.0,14.0,2.0,0],[4.0,6.0,16.0,4.0,1],[5.0,10.0,14.0,2.0,0],[8.0,4.0,3.0,2.0,2],[13.0,4.0,3.0,2.0,2],[6.0,6.0,3.0,3.0,2],[10.0,6.0,4.0,3.0,2],[15.0,6.0,3.0,3.0,2],[20.0,5.0,3.0,4.0,3],[21.0,4.0,2.0,1.0,3],[22.0,6.0,1.0,1.0,4],[6.0,12.0,3.0,3.0,3],[15.0,12.0,3.0,3.0,3],[7.0,11.0,10.0,1.0,5]];
  /* Albino bunny, 16x16, facing right: two tall upright ears (back shaded,
     front white with pink inner), round head with a red eye + pink nose,
     slightly elongated fluffy body with belly highlight, tail shade, feet. */
  var RPAL=["#d9d4ca","#f3f2ee","#eeb9c4","#cf5d6e","#d97a86","#fbfaf6","#b8ae9e"];
  var RDAT=[[6,0,1,1,0],[7,0,1,1,1],[10,0,3,1,1],[6,1,1,1,0],[7,1,1,1,1],[10,1,1,1,1],[11,1,1,1,2],[12,1,1,1,1],[6,2,1,1,0],[7,2,1,1,1],[10,2,1,1,1],[11,2,1,1,2],[12,2,1,1,1],[6,3,1,1,0],[7,3,1,1,1],[10,3,1,1,1],[11,3,1,1,2],[12,3,1,1,1],[6,4,1,1,0],[7,4,1,1,1],[10,4,1,1,1],[11,4,1,1,2],[12,4,1,1,1],[6,5,2,1,0],[8,5,5,1,1],[5,6,8,1,1],[4,7,10,1,1],[4,8,8,1,1],[12,8,1,1,3],[13,8,2,1,1],[3,9,12,1,1],[15,9,1,1,4],[2,10,13,1,1],[1,11,1,1,0],[2,11,13,1,1],[0,12,1,1,0],[1,12,1,1,5],[2,12,4,1,1],[6,12,3,1,5],[9,12,6,1,1],[0,13,1,1,0],[1,13,1,1,5],[2,13,3,1,1],[5,13,5,1,5],[10,13,4,1,1],[1,14,1,1,0],[2,14,10,1,1],[12,14,1,1,6],[2,15,2,1,6],[10,15,2,1,6]];
  var wrap = document.querySelector(".race-track");
  if (!wrap) return;
  var canvas = wrap.querySelector(".race-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var bg = document.createElement("canvas");
  var bgc = bg.getContext("2d");
  var W = 0, H = 0, dpr = 1, geom = {}, SC = 1.4, raf = null, running = false, tick = 0;
  var SPEED = 0.045, seed = 1;
  var reduce =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Palette cached per theme: draw() runs ~30x/s and only needs two fields,
  // so re-reading the data-theme attribute and allocating a fresh object per
  // frame was pure churn. The theme MutationObserver below clears the cache.
  var palCache = null;
  function pal() {
    if (palCache) return palCache;
    var d = document.documentElement.getAttribute("data-theme") === "dark";
    return (palCache = d
      ? { grass: "#333d1f", gd: "#2b341a", gl: "#3e4a28", sand: "#57523e", sd: "#4b4735", sl: "#645e46",
          specks: ["#7a5866", "#586a80", "#7a7248", "#9a978c", "#6f6382"],
          chk1: "#d9d5c8", chk2: "#3a3a3a", sh: "rgba(0,0,0,0.35)", z: "#a0a0a8" }
      : { grass: "#5c6c3d", gd: "#4e5e33", gl: "#697a47", sand: "#e8e1cd", sd: "#dbd2b8", sl: "#f3eddc",
          specks: ["#d98fa8", "#8fb0d9", "#e6d488", "#f2efe6", "#b9a6d4"],
          chk1: "#f3f2ee", chk2: "#2c2c2c", sh: "rgba(45,42,28,0.22)", z: "#787880" });
  }
  function stad(g, x, y, w, h) {
    var r = Math.min(h / 2, w / 2);
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    g.lineTo(x + r, y + h);
    g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
    g.closePath();
  }
  function buildBG() {
    if (W <= 0 || H <= 0) return;
    var p = pal();
    bg.width = Math.round(W * dpr);
    bg.height = Math.round(H * dpr);
    bgc.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgc.clearRect(0, 0, W, H);
    bgc.fillStyle = p.grass;
    bgc.fillRect(0, 0, W, H);
    seed = 98765;
    var i, gr = Math.floor((W * H) / 22);
    for (i = 0; i < gr; i++) {
      bgc.fillStyle = rnd() < 0.5 ? p.gd : p.gl;
      bgc.globalAlpha = 0.4 + rnd() * 0.4;
      bgc.fillRect((rnd() * W) | 0, (rnd() * H) | 0, 2, 2);
    }
    bgc.globalAlpha = 1;
    var sp = Math.floor((W * H) / 900);
    for (i = 0; i < sp; i++) {
      bgc.fillStyle = p.specks[(rnd() * p.specks.length) | 0];
      bgc.globalAlpha = 0.55 + rnd() * 0.4;
      bgc.fillRect((rnd() * W) | 0, (rnd() * H) | 0, 2, 2);
    }
    bgc.globalAlpha = 1;
    var g = geom;
    bgc.save();
    bgc.beginPath();
    stad(bgc, g.ox, g.oy, g.ow, g.oh);
    stad(bgc, g.ix, g.iy, g.iw, g.ih);
    bgc.fillStyle = p.sand;
    bgc.fill("evenodd");
    bgc.clip("evenodd");
    seed = 54321;
    var sg = Math.floor((W * H) / 16);
    for (i = 0; i < sg; i++) {
      bgc.fillStyle = rnd() < 0.5 ? p.sd : p.sl;
      bgc.globalAlpha = 0.4 + rnd() * 0.35;
      bgc.fillRect((rnd() * W) | 0, (rnd() * H) | 0, 2, 2);
    }
    // checkered finish line across the bottom straight
    bgc.globalAlpha = 1;
    var fx = Math.round(g.clx + g.clw * 0.5),
      bw2 = g.bw,
      cell = Math.max(3, Math.round(bw2 / 6)),
      yTop = Math.round(g.oy + g.oh - bw2);
    for (var r2 = 0; r2 < Math.ceil(bw2 / cell); r2++)
      for (var c2 = 0; c2 < 2; c2++) {
        bgc.fillStyle = (r2 + c2) % 2 ? p.chk2 : p.chk1;
        bgc.fillRect(fx + c2 * cell - cell, yTop + r2 * cell, cell, Math.min(cell, bw2 - r2 * cell));
      }
    bgc.restore();
    // feather the field into the page: erase a soft gradient on each edge
    var fy = Math.max(8, Math.round(H * 0.09));
    var fxr = Math.max(12, Math.round(W * 0.028));
    bgc.globalCompositeOperation = "destination-out";
    var gt = bgc.createLinearGradient(0, 0, 0, fy);
    gt.addColorStop(0, "rgba(0,0,0,1)");
    gt.addColorStop(1, "rgba(0,0,0,0)");
    bgc.fillStyle = gt;
    bgc.fillRect(0, 0, W, fy);
    var gb = bgc.createLinearGradient(0, H, 0, H - fy);
    gb.addColorStop(0, "rgba(0,0,0,1)");
    gb.addColorStop(1, "rgba(0,0,0,0)");
    bgc.fillStyle = gb;
    bgc.fillRect(0, H - fy, W, fy);
    var gl = bgc.createLinearGradient(0, 0, fxr, 0);
    gl.addColorStop(0, "rgba(0,0,0,1)");
    gl.addColorStop(1, "rgba(0,0,0,0)");
    bgc.fillStyle = gl;
    bgc.fillRect(0, 0, fxr, H);
    var gright = bgc.createLinearGradient(W, 0, W - fxr, 0);
    gright.addColorStop(0, "rgba(0,0,0,1)");
    gright.addColorStop(1, "rgba(0,0,0,0)");
    bgc.fillStyle = gright;
    bgc.fillRect(W - fxr, 0, fxr, H);
    bgc.globalCompositeOperation = "source-over";
  }
  function posT(t) {
    var g = geom;
    var s = (((t % 1) + 1) % 1) * g.perim,
      rc = g.rc, cx = g.clx, cy = g.cly,
      topY = cy, botY = cy + g.clh,
      lCX = cx + rc, rCX = cx + g.clw - rc, mY = cy + rc;
    if (s < g.st) return { x: lCX + s, y: topY, d: 1 };
    s -= g.st;
    if (s < g.se) {
      var a = -Math.PI / 2 + s / rc;
      return { x: rCX + rc * Math.cos(a), y: mY + rc * Math.sin(a), d: a < Math.PI / 2 ? 1 : -1 };
    }
    s -= g.se;
    if (s < g.st) return { x: rCX - s, y: botY, d: -1 };
    s -= g.st;
    var a2 = Math.PI / 2 + s / rc;
    return { x: lCX + rc * Math.cos(a2), y: mY + rc * Math.sin(a2), d: a2 > Math.PI ? 1 : -1 };
  }
  // hare: dash ahead, nap just before the finish, wake late, arrive behind
  var NAP_SPOT = 0.62; // track position where the hare snoozes
  function rabT(p) {
    if (p < 0.26) return (p / 0.26) * NAP_SPOT;
    if (p < 0.8) return NAP_SPOT;
    return NAP_SPOT + ((p - 0.8) / 0.2) * 0.36;
  }
  // Nap window as an explicit phase range  draw() used to infer the nap by
  // float-comparing rabT's OUTPUT (tR === 0.62), which only worked because the
  // literal is returned unchanged; any arithmetic refactor of rabT would have
  // silently killed the nap. Callers now say so directly.
  function isNapPhase(p) {
    return p >= 0.26 && p < 0.8;
  }
  function sprite(dat, palA, x, y, flip, wPix, hPix, dy) {
    for (var i = 0; i < dat.length; i++) {
      var r = dat[i];
      var rx = flip ? wPix - r[0] - r[2] : r[0];
      ctx.fillStyle = palA[r[4]];
      ctx.fillRect(
        Math.round(x + (rx - wPix / 2) * SC),
        Math.round(y + (r[1] - hPix) * SC + dy),
        Math.ceil(r[2] * SC),
        Math.ceil(r[3] * SC)
      );
    }
  }
  function shadow(x, y, w, sh) {
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, w * 0.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function zGlyph(x, y, s, col, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 3 * s, s);
    ctx.fillRect(x + s, y + s, s, s);
    ctx.fillRect(x, y + 2 * s, 3 * s, s);
    ctx.globalAlpha = 1;
  }
  function draw(tT, tR, time, napping) {
    if (W <= 0) return;
    var p = pal();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var pr = posT(tR), pt = posT(tT);
    var hop = napping ? 0 : -Math.abs(Math.sin(time * 9)) * 3.5;
    var items = [[pr, "r"], [pt, "t"]];
    items.sort(function (A, B) { return A[0].y - B[0].y; });
    for (var i = 0; i < items.length; i++) {
      var P = items[i][0];
      if (items[i][1] === "t") {
        shadow(P.x, P.y, 24 * 0.9, p.sh);
        sprite(TDAT, TPAL, P.x, P.y, P.d < 0, 24, 16, Math.sin(time * 7) > 0 ? 0 : -1);
      } else {
        shadow(P.x, P.y, 16, p.sh);
        sprite(RDAT, RPAL, P.x, P.y, P.d < 0, 16, 16, hop);
        if (napping) {
          var t2 = time % 1.6,
            a = t2 < 0.8 ? t2 / 0.8 : 1 - (t2 - 0.8) / 0.8;
          zGlyph(P.x + 11, P.y - 16 * SC - 6, 2, p.z, 0.35 + a * 0.6);
          zGlyph(P.x + 17, P.y - 16 * SC - 12, 2.6, p.z, 0.25 + a * 0.5);
        }
      }
    }
  }
  // ~30fps: the racers crawl (22s/lap), so 30 looks identical to 60. A
  // timer between draws, so the page isn't woken 60 times a second only to
  // skip every other frame.
  function frame(t) {
    raf = null;
    if (!running) return;
    var sec = t / 1000, ph = (sec * SPEED) % 1;
    draw(ph, rabT(ph), sec, isNapPhase(ph));
    tick = setTimeout(function () { if (running) raf = requestAnimationFrame(frame); }, 25);
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = wrap.clientWidth;
    H = wrap.clientHeight;
    if (W <= 0 || H <= 0) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    // smaller horizontal margin (wide track), larger vertical margin so the
    // cream oval is shorter and there's more grass above/below it.
    var mx = Math.round(H * 0.15), my = Math.round(H * 0.19), g = geom;
    g.ox = mx; g.oy = my; g.ow = W - 2 * mx; g.oh = H - 2 * my;
    var bw = Math.round(g.oh * 0.34);
    g.bw = bw;
    g.ix = mx + bw; g.iy = my + bw; g.iw = g.ow - 2 * bw; g.ih = g.oh - 2 * bw;
    g.clx = mx + bw / 2; g.cly = my + bw / 2; g.clw = g.ow - bw; g.clh = g.oh - bw; g.rc = g.clh / 2;
    g.st = g.clw - g.clh; g.se = Math.PI * g.rc; g.perim = 2 * g.st + 2 * g.se;
    SC = Math.max(1, Math.min(1.6, bw / 24));
    buildBG();
  }
  // Reduced-motion tableau: tortoise closing in while the hare naps. This
  // (tortoise 0.86, hare at the nap spot) is a posed scene, not a live race
  // state  hence napping is passed explicitly rather than derived.
  function staticFrame() { draw(0.86, NAP_SPOT, 0.4, true); }
  function start() { if (reduce || running || W <= 0) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; clearTimeout(tick); if (raf) cancelAnimationFrame(raf); raf = null; }

  // Paint the offscreen field/track buffer (~8k fillRects) only when it's not
  // already sized to the element. First call builds; later calls are no-ops
  // unless the element resized.
  function ensureBuilt() {
    if (W === wrap.clientWidth && H === wrap.clientHeight && W > 0) return;
    if (!wrap.clientWidth) return;
    resize();
    if (reduce) staticFrame();
  }
  // The offscreen buffer is ~8k fillRects  too heavy to build during anything
  // visible. Three timings were tried and each hurt something: at script eval
  // it janked the staggerIn entrance; in the IntersectionObserver (even with a
  // rootMargin) it stalled the frame as you scrolled toward it. The one calm
  // slot is AFTER the entrance finishes (~1s) but BEFORE you scroll down: build
  // it then, during idle, while the racetrack is still far off-screen. By the
  // time it scrolls into view the buffer already exists, so the observer only
  // has to start the animation  no build on the scroll path at all.
  var idle =
    window.requestIdleCallback ||
    function (f) { return setTimeout(f, 1); };
  setTimeout(function () { idle(function () { ensureBuilt(); }); }, 1400);

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (es) {
        for (var i = 0; i < es.length; i++) {
          if (es[i].isIntersecting) {
            ensureBuilt(); // fallback: builds only if a fast scroll beat the idle timer
            start();
          } else stop();
        }
      },
      // Small margin: start the animation just before it enters view. The build
      // is already done by now (idle timer above), so this no longer stalls.
      { threshold: 0.1, rootMargin: "150px 0px" }
    );
    io.observe(wrap);
  } else {
    ensureBuilt();
    if (!reduce) start();
  }

  if ("MutationObserver" in window) {
    // Redraw after the theme's first paint, not inside the toggle's click:
    // the reveal disc still covers the page then, so nobody sees the gap.
    var mo = new MutationObserver(function () {
      requestAnimationFrame(function () {
        setTimeout(function () { palCache = null; buildBG(); if (!running) staticFrame(); }, 0);
      });
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  var rz = null;
  window.addEventListener(
    "resize",
    function () {
      if (rz) clearTimeout(rz);
      rz = setTimeout(function () {
        // phones fire resize as the URL bar slides; the track keeps its size
        if (wrap.clientWidth === W && wrap.clientHeight === H && Math.min(window.devicePixelRatio || 1, 1.5) === dpr) return;
        resize();
        if (!running) staticFrame();
      }, 160);
    },
    { passive: true }
  );
})();

/* ----------------------------------------------------------------
   Discovery teaser: the intro's hover effects are invisible until you
   find one, so shortly after load two of them introduce themselves -
   the React coder pops up and taps, then the coffee steams over
   Designing Solutions. A two-beat wink ("someone's coding... coffee
   break") that says the dashed words are alive. Plays on every load;
   skipped for reduced motion, cancelled the moment the visitor
   discovers a keyword themselves, and each beat only plays while its
   word is on screen. Runs well after load, so it can't touch LCP.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var beats = [
    { el: document.querySelector(".kw-react"), hold: 1500 },
    { el: document.querySelector(".kw-ds"), hold: 1600 },
  ].filter(function (b) {
    return b.el;
  });
  if (!beats.length) return;
  // Hover teaser: only where hover exists (same gate as the cursor preview).
  // On touch there's nothing to discover and the sprites would just blink.
  if (
    !window.matchMedia ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  // Plays on every load (no once-per-session flag): real visitors rarely
  // reload within a tab, and the teaser cancels itself the moment someone
  // hovers a keyword, so repeating it costs nothing and helps discovery.

  var discovered = false;
  var current = null; // element of the beat currently on stage
  var holdTimer = 0;
  var gapTimer = 0;
  var article = document.querySelector(".article");
  function spot(e) {
    if (e.target.closest && e.target.closest(".kw")) {
      discovered = true;
      article.removeEventListener("mouseover", spot);
      // Cancel the beat in flight too, so the visitor's own hover isn't
      // sharing the stage with the scripted one.
      clearTimeout(holdTimer);
      clearTimeout(gapTimer);
      if (current) current.classList.remove("kw-demo");
      current = null;
    }
  }
  if (article) article.addEventListener("mouseover", spot, { passive: true });
  function unlisten() {
    if (article) article.removeEventListener("mouseover", spot);
  }

  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function play(i) {
    if (discovered || i >= beats.length) {
      unlisten();
      return;
    }
    var b = beats[i];
    // Skip beats that scrolled away; never animate off-viewport.
    if (!onScreen(b.el)) return play(i + 1);
    b.el.classList.add("kw-demo");
    current = b.el;
    holdTimer = setTimeout(function () {
      b.el.classList.remove("kw-demo");
      current = null;
      // A breath between beats, so it reads as two winks, not a reel.
      gapTimer = setTimeout(function () {
        play(i + 1);
      }, 350);
    }, b.hold);
  }

  function start() {
    // Opened in a background tab (recruiters batch-open candidates):
    // hold the demo until the visitor actually looks, or it plays to
    // nobody.
    if (document.hidden) {
      document.addEventListener(
        "visibilitychange",
        function onVis() {
          if (!document.hidden) {
            document.removeEventListener("visibilitychange", onVis);
            setTimeout(start, 1200);
          }
        }
      );
      return;
    }
    play(0);
  }
  function schedule() {
    setTimeout(start, 2200);
  }
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
})();
