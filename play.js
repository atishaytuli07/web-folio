// Playful layer: pixel effects, sound, shake-the-tree, poke-the-cloud, the
// sun hint, the profile photo's outfit swap, the folders' butterflies, the
// tow plane's cloth, the dress-up doll and the jeep. Loaded after the page by
// script.js (see the loader there); styles live in styles/play.css.

/* ----------------------------------------------------------------
   Pixel effects shared by the trees and clouds: tiny sprites drawn
   from text grids (same pixel style as the nest and butterfly), and
   spawn-and-forget falling pieces positioned in document coordinates
   that remove themselves when their fall ends.
---------------------------------------------------------------- */
window.folioFx = (function () {
  "use strict";
  // Text grid -> svg -> CSS background value. Built once per sprite; the
  // browser decodes each distinct image once and reuses it for every piece.
  function sprite(rows, pal) {
    var w = rows[0].length, h = rows.length, out = "";
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++) {
        var c = pal[rows[y][x]];
        if (c) out += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>';
      }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h +
      '" shape-rendering="crispEdges">' + out + "</svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  // One bare span per piece, sprite as its background. However fast the
  // clicks come, no more than MAX_LIVE pieces exist at once: past that, new
  // ones are simply skipped.
  // Nothing spawns under reduced motion either, including pieces a press
  // already scheduled (leaves and drops are released over ~1s).
  var MAX_LIVE = 90, live = 0;
  function piece(kind, x, y, w, h, img, behind) {
    if (live >= MAX_LIVE || still()) return null;
    live++;
    var el = document.createElement("span");
    el.className = "fall fall-" + kind + (behind ? " is-behind" : "");
    el.style.cssText =
      "left:" + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;width:" +
      w.toFixed(1) + "px;height:" + h.toFixed(1) + "px;background-image:" + img;
    document.body.appendChild(el);
    return el;
  }
  // Idempotent: a piece cleared early (reduced motion switched on) can
  // still get its finish callback later, and must not be counted twice.
  function done(el) {
    if (!el.isConnected) return;
    el.remove();
    live--;
  }

  // A piece driven by its CSS keyframes (rain, apple, bolt); the variables
  // feed them. Removed when its main animation ends (an apple also runs a
  // squash, which ends earlier).
  var DONE = { apple: "appleFall", rain: "rainFall", bolt: "boltFlash" };
  function spawn(kind, x, y, w, h, vars, img, behind) {
    var el = piece(kind, x, y, w, h, img, behind);
    if (!el) return null;
    for (var k in vars) el.style.setProperty("--" + k, vars[k]);
    el.addEventListener("animationend", function (e) {
      if (e.animationName === DONE[kind]) done(el);
    });
    return el;
  }

  // A piece driven by ONE Web Animation over precomputed keyframes (leaves,
  // snow). Every animation that starts or ends costs the main thread a
  // frame, and this page restyles every running animation each frame, so
  // fall + sway + tumble are sampled into a single transform track instead
  // of three animations. Still transform/opacity only: it composites.
  function fly(kind, x, y, w, h, frames, ms, img, behind) {
    var el = piece(kind, x, y, w, h, img, behind);
    if (!el) return;
    el.animate(frames, { duration: ms, fill: "both" }).onfinish = function () {
      done(el);
    };
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  // Round a cycle count to whole half-cycles (at least one).
  function halves(n) { return Math.max(0.5, Math.round(n * 2) / 2); }

  // Read at press time, so turning the setting on mid-visit takes effect:
  // nothing new spawns. Pieces already in the air are cleared at once when
  // the browser reports the change; where it doesn't, they simply finish
  // their few-second fall and remove themselves (they are never frozen, so
  // none can be stranded on screen).
  var reduceMq = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  function still() {
    return !!reduceMq && reduceMq.matches;
  }
  function onReduce(e) {
    if (e.matches) Array.prototype.forEach.call(document.querySelectorAll(".fall"), done);
  }
  if (reduceMq) {
    if (reduceMq.addEventListener) reduceMq.addEventListener("change", onReduce);
    else if (reduceMq.addListener) reduceMq.addListener(onReduce); // Safari < 14
  }

  // Keep a piece's sideways travel on screen: given where it starts and how
  // far it wants to drift (plus any sway either side), shrink or flip the
  // drift so it ends inside the viewport (phones put the trees and clouds
  // right at the edge).
  function onScreen(x, w, dx, sway) {
    var lo = 2 - x + sway, hi = document.documentElement.clientWidth - 2 - (x + w) - sway;
    return Math.max(Math.min(dx, hi), Math.min(lo, hi));
  }

  // Restart a one-shot animation class; oneShot() removes it again when the
  // animation ends, so the element goes back to bare between plays.
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function oneShot(el, cls, name) {
    el.addEventListener("animationend", function (e) {
      if (e.target === el && e.animationName === name) el.classList.remove(cls);
    });
  }

  // The trees and clouds ship as decorative (aria-hidden) divs; they only
  // become buttons here, once this layer has loaded and can answer them.
  // A held key doesn't auto-repeat the press, and presses closer than
  // 120ms apart collapse into one.
  function asButton(el, label, press) {
    var last = 0;
    function fire() {
      var now = Date.now();
      if (now - last < 120) return;
      last = now;
      press();
    }
    el.removeAttribute("aria-hidden");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", label);
    el.addEventListener("click", fire);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) fire();
      }
    });
  }

  return {
    sprite: sprite, spawn: spawn, fly: fly, rnd: rnd, halves: halves,
    still: still, replay: replay, oneShot: oneShot, onScreen: onScreen, asButton: asButton,
  };
})();

/* ----------------------------------------------------------------
   Sound: synthesized effects (Web Audio, nothing to download) for the
   playful clicks only - tree, clouds, the day/night switch. Never on
   hover or scroll. The AudioContext is created on the first click that
   needs one (browsers require a gesture anyway). Sound is on for every
   new visit; the footer switch mutes it for the rest of that visit.
   Everything runs through a soft compressor, so a thunderclap over a
   shower can't clip.
---------------------------------------------------------------- */
window.folioSound = (function () {
  "use strict";
  var KEY = "folio-sound";
  var on = true;
  try {
    localStorage.removeItem(KEY); // earlier builds remembered "off" forever
    on = sessionStorage.getItem(KEY) !== "off";
  } catch (e) {}
  var ctx = null, out = null, verb = null, NOISE = {};
  var rnd = window.folioFx.rnd;

  // The heavy sample data - three 3s noises and a 2.4s stereo reverb, ~1M
  // samples - is built from the visitor's first move, touch or key press (so
  // someone who only reads never pays for it), while the browser is idle,
  // in small slices that stop as soon as the idle period runs out, so it
  // never blocks a frame or an input, even on a slow phone; and the first
  // click doesn't pay for it. Made at 48 kHz; buffer sources are resampled
  // if the device runs at another rate, but the reverb must match it (see
  // ensure()). A sound needed before its buffer is finished just completes
  // it on the spot.
  var RATE = 48000, JOBS = {};
  function job(kind) {
    if (JOBS[kind]) return JOBS[kind];
    var isVerb = kind === "verb", n = isVerb ? Math.floor(RATE * 2.4) : RATE * 3;
    var chans = isVerb ? [new Float32Array(n), new Float32Array(n)] : [new Float32Array(n)];
    var c = 0, i = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    var j = { chans: chans, done: false };
    j.run = function (count) {
      while (count-- > 0 && !j.done) {
        var w = Math.random() * 2 - 1, d = chans[c];
        if (isVerb) { // a small outdoor-ish space: decaying stereo noise
          var k = 1 - i / n;
          d[i] = w * k * k * k;
        } else if (kind === "white") {
          d[i] = w;
        } else if (kind === "pink") { // Paul Kellet's filter
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        } else { // brown: integrated
          last = (last + 0.02 * w) / 1.02;
          d[i] = last * 3.5;
        }
        if (++i === n) {
          i = 0;
          if (++c === chans.length) j.done = true;
        }
      }
    };
    return (JOBS[kind] = j);
  }
  function raw(kind) {
    var j = job(kind);
    j.run(Infinity);
    return kind === "verb" ? j.chans : j.chans[0];
  }
  var idle = window.requestIdleCallback || function (f) {
    return setTimeout(function () {
      var t0 = Date.now();
      f({ timeRemaining: function () { return Math.max(0, 8 - (Date.now() - t0)); } });
    }, 50);
  };
  function warm(kinds) {
    idle(function (deadline) {
      while (kinds.length && deadline.timeRemaining() > 3) {
        var j = job(kinds[0]);
        j.run(4096);
        if (j.done) kinds.shift();
      }
      if (kinds.length) warm(kinds);
    });
  }
  var FIRST = ["pointermove", "pointerdown", "keydown"];
  function firstMove() {
    FIRST.forEach(function (ev) { window.removeEventListener(ev, firstMove); });
    warm(["verb", "white", "pink", "brown"]);
  }
  FIRST.forEach(function (ev) { window.addEventListener(ev, firstMove, { passive: true }); });

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.25;
      out = ctx.createGain();
      out.gain.value = 0.55;
      out.connect(comp);
      comp.connect(ctx.destination);
      // A convolver only takes a buffer at the device's own rate (a 44.1 kHz
      // device threw here and lost its reverb). The tail is decaying noise,
      // so the same samples at that rate just ring a touch longer or shorter.
      try {
        var v = raw("verb"), ir = ctx.createBuffer(2, v[0].length, ctx.sampleRate);
        ir.getChannelData(0).set(v[0]);
        ir.getChannelData(1).set(v[1]);
        var cv = ctx.createConvolver();
        cv.buffer = ir;
        var wet = ctx.createGain();
        wet.gain.value = 0.35;
        cv.connect(wet);
        wet.connect(out);
        verb = cv;
      } catch (e) {}
    }
    // "suspended" before the first gesture, "interrupted" after iOS locks
    // the phone or takes the audio session: try to resume either way.
    if (ctx.state !== "running" && ctx.resume) {
      var p = ctx.resume();
      if (p && p.catch) p.catch(function () {});
    }
    return ctx;
  }

  // White, pink and brown noise as audio buffers, looped from random
  // offsets so repeats never line up.
  function noiseBuf(kind) {
    if (NOISE[kind]) return NOISE[kind];
    var d = raw(kind), buf = ctx.createBuffer(1, d.length, RATE);
    buf.getChannelData(0).set(d);
    return (NOISE[kind] = buf);
  }

  // source -> filters -> gain (envelope or curve) -> pan -> out (+ reverb)
  // o: filters [[type, freq, Q]], peak/a/r (attack, release) or curve+len,
  //    pan (-1..1), send (reverb amount).
  function voice(src, t, o) {
    var node = src;
    (o.filters || []).forEach(function (f) {
      var b = ctx.createBiquadFilter();
      b.type = f[0];
      b.frequency.value = f[1];
      b.Q.value = f[2] || 0.7;
      node.connect(b);
      node = b;
    });
    var g = ctx.createGain();
    if (o.curve) {
      g.gain.setValueAtTime(0, t);
      g.gain.setValueCurveAtTime(o.curve, t, o.len);
    } else {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.peak, t + o.a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.a + o.r);
    }
    node.connect(g);
    node = g;
    if (o.pan && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      node.connect(p);
      node = p;
    }
    node.connect(out);
    if (o.send && verb) {
      var s = ctx.createGain();
      s.gain.value = o.send;
      node.connect(s);
      s.connect(verb);
    }
  }
  function noise(kind, t, o) {
    var len = o.curve ? o.len : o.a + o.r;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf(kind);
    src.loop = true;
    voice(src, t, o);
    src.start(t, Math.random() * 2.5);
    src.stop(t + len + 0.05);
  }
  function tone(type, t, f0, f1, o) {
    var osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + o.a + o.r);
    voice(osc, t, o);
    osc.start(t);
    osc.stop(t + o.a + o.r + 0.05);
  }
  // A gain curve that swells in, holds, fades out; `wobble` adds a slow,
  // smooth random wander (gusts, rolling thunder) instead of a flat hold.
  function swell(len, rise, fall, peak, wobble) {
    var n = 200, c = new Float32Array(n), knots = [], k;
    for (k = 0; k < 9; k++) knots.push(Math.random());
    for (var i = 0; i < n; i++) {
      var x = i / (n - 1);
      var e = x < rise ? x / rise : x > 1 - fall ? (1 - x) / fall : 1;
      var p = x * 8, j = Math.floor(p), f = p - j, s = (1 - Math.cos(f * Math.PI)) / 2;
      var wander = knots[j] * (1 - s) + knots[Math.min(j + 1, 8)] * s;
      c[i] = peak * Math.max(0, e) * (1 - wobble + wobble * wander);
    }
    return c;
  }
  function click(t) {
    // A rocker switch: a light "tick" as it tips, then the "clack" of it
    // seating, with a little body thump.
    noise("white", t, { filters: [["bandpass", 3800, 1.8]], peak: 0.45, a: 0.0005, r: 0.012 });
    noise("white", t + 0.022, { filters: [["bandpass", 1900, 1.4]], peak: 0.55, a: 0.0008, r: 0.025 });
    tone("sine", t + 0.022, 160, 120, { peak: 0.22, a: 0.001, r: 0.045 });
  }

  var SOUNDS = {
    // Leaves rubbing: three swells that follow the canopy's rebounds.
    rustle: function (t) {
      for (var i = 0; i < 3; i++)
        noise("pink", t + i * 0.2, { filters: [["bandpass", rnd(2200, 3400), 0.8]], peak: 0.9 * Math.pow(0.55, i), a: 0.06, r: 0.3, send: 0.1 });
    },
    // An apple landing in grass; k scales the later, softer bounces.
    thud: function (t, k) {
      k = k || 1;
      tone("sine", t, 170, 60, { peak: 0.6 * k, a: 0.004, r: 0.17 });
      noise("white", t, { filters: [["lowpass", 900, 0.7]], peak: 0.16 * k, a: 0.002, r: 0.05 });
    },
    // A passing shower: a soft wash, a fine hiss, then the drops themselves -
    // dozens of tiny filtered ticks, each pitched, panned and timed apart,
    // densest in the middle - and the odd "plink" of a drop in a puddle.
    rain: function (t) {
      var len = 2.6;
      noise("pink", t, { filters: [["highpass", 500], ["lowpass", 6500]], curve: swell(len, 0.18, 0.4, 0.5, 0.25), len: len, send: 0.25 });
      noise("white", t, { filters: [["bandpass", 7000, 0.6]], curve: swell(len, 0.2, 0.4, 0.08, 0.3), len: len });
      for (var i = 0; i < 90; i++) {
        var at = t + 0.08 + len * 0.8 * (Math.random() + Math.random()) / 2;
        noise("white", at, { filters: [["bandpass", rnd(1800, 5500), rnd(3, 9)]], peak: rnd(0.07, 0.3), a: 0.001, r: rnd(0.015, 0.045), pan: rnd(-0.7, 0.7), send: 0.2 });
      }
      for (i = 0; i < 6; i++) {
        var f = rnd(900, 1700);
        tone("sine", t + rnd(0.2, len * 0.8), f, f * 1.5, { peak: 0.1, a: 0.002, r: 0.05, pan: rnd(-0.5, 0.5), send: 0.3 });
      }
    },
    // Snow is near-silent: a soft breath of wind and a few faint glints.
    snow: function (t) {
      var len = 2.8;
      noise("pink", t, { filters: [["bandpass", 700, 0.5]], curve: swell(len, 0.35, 0.45, 0.3, 0.35), len: len, send: 0.4 });
      for (var i = 0; i < 4; i++) {
        var f = rnd(2600, 4200);
        tone("triangle", t + 0.3 + i * 0.45 + rnd(0, 0.15), f, f, { peak: 0.045, a: 0.01, r: 0.9, pan: rnd(-0.6, 0.6), send: 0.6 });
      }
    },
    // A close strike: the crack and its crackle, then a long low rumble
    // that rolls (its loudness wanders), a sub-boom underneath, and a
    // fainter second roll from further away.
    thunder: function (t) {
      noise("white", t, { filters: [["highpass", 900], ["lowpass", 7000]], peak: 0.55, a: 0.002, r: 0.28, send: 0.5 });
      for (var i = 0; i < 6; i++)
        noise("white", t + rnd(0, 0.35), { filters: [["bandpass", rnd(1500, 4000), 1.2]], peak: rnd(0.15, 0.35), a: 0.001, r: rnd(0.05, 0.1), pan: rnd(-0.6, 0.6), send: 0.4 });
      noise("brown", t + 0.03, { filters: [["lowpass", 180, 0.7]], curve: swell(4.8, 0.03, 0.75, 0.95, 0.55), len: 4.8, send: 0.45 });
      tone("sine", t + 0.02, 55, 32, { peak: 0.35, a: 0.02, r: 1.6 });
      noise("brown", t + 1.2, { filters: [["lowpass", 120, 0.7]], curve: swell(3, 0.25, 0.6, 0.5, 0.5), len: 3, pan: rnd(-0.4, 0.4), send: 0.5 });
    },
    // Lights out: the switch, then crickets start up outside.
    night: function (t) {
      click(t);
      for (var c = 0; c < 2; c++) {
        var f = 4300 + c * 350, start = t + 0.35 + c * 0.18;
        for (var k = 0; k < 3; k++)
          for (var p = 0; p < 4; p++)
            tone("sine", start + k * 0.42 + p * 0.028, f, f, { peak: 0.09, a: 0.002, r: 0.018, pan: c ? 0.4 : -0.4, send: 0.5 });
      }
    },
    // Morning: the switch, then a bird.
    day: function (t) {
      click(t);
      for (var k = 0; k < 3; k++)
        tone("sine", t + 0.3 + k * 0.13, 2600, 4300, { peak: 0.12, a: 0.005, r: 0.07, pan: 0.3, send: 0.45 });
      tone("sine", t + 0.78, 3800, 3000, { peak: 0.1, a: 0.004, r: 0.06, pan: 0.3, send: 0.45 });
      tone("sine", t + 0.86, 3800, 3000, { peak: 0.09, a: 0.004, r: 0.06, pan: 0.3, send: 0.45 });
    },
    blip: function (t) { tone("sine", t, 1200, 1200, { peak: 0.1, a: 0.005, r: 0.08 }); },
    // Fabric flick for the dress-up doll: a short band of noise that swells and drops.
    swish: function (t) { noise("pink", t, { filters: [["bandpass", rnd(1600, 2400), 1.1]], peak: 0.32, a: 0.02, r: 0.13 }); },
  };

  // A sound that is already playing doesn't restart within GAP ms: a
  // shower is ~470 audio nodes, and rapid clicks shouldn't stack them.
  var GAP = { rain: 250, snow: 250, rustle: 120 }, lastAt = {};
  // Audio can fail (no AudioContext, an exhausted iOS audio session); it
  // never stops the visuals that called it.
  function play(name, delay, arg) {
    if (!on || !SOUNDS[name]) return;
    var now = Date.now();
    if (GAP[name] && now - (lastAt[name] || 0) < GAP[name]) return;
    lastAt[name] = now;
    function go() {
      try {
        if (!ensure()) return;
        SOUNDS[name](ctx.currentTime + 0.01 + (delay || 0), arg);
      } catch (e) {}
    }
    // Building the audio engine costs ~100 ms; the very first sound waits
    // until the tap has painted, so the click itself still feels instant.
    if (ctx) go();
    else requestAnimationFrame(function () { setTimeout(go, 0); });
  }

  // Footer switches, one in each mode's footer, kept in sync. Built here
  // rather than shipped in the HTML: without JS there is no sound, so
  // there is no switch either, and the page's HTML stays as it was.
  var toggles = [
    document.querySelector(".site-footer > div"),
    document.querySelector(".creative-footer"),
  ].filter(Boolean).map(function (spot) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sound-toggle";
    // A fixed name plus aria-pressed: screen readers say "Sound, toggle
    // button, pressed"; the visible text still reads "Sound on/off".
    b.setAttribute("aria-label", "Sound");
    b.innerHTML =
      '<span class="st-bars" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span class="st-label"></span>';
    // before the car scene in the Creative footer, else at the end
    spot.insertBefore(b, spot.querySelector(".cf-fight"));
    return b;
  });
  function render() {
    toggles.forEach(function (b) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.querySelector(".st-label").textContent = on ? "Sound on" : "Sound off";
    });
  }
  toggles.forEach(function (b) {
    b.addEventListener("click", function () {
      on = !on;
      try { sessionStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
      render();
      if (on) play("blip");
    });
  });
  render();

  return { play: play };
})();

/* ----------------------------------------------------------------
   Shake the trees: a click (or Enter/Space) bends the canopy and lets
   it spring back; leaves come loose from the rim during the rebounds
   and tumble down, and every fourth shake an apple drops out from
   behind the foliage. Nothing is created at click time: each piece is
   spawned at the moment it detaches. Leaves are one Web Animation each,
   the apple and the canopy bend are CSS keyframes; all transform/opacity,
   so JS only spawns nodes and removes them when they land. Reduced
   motion: the tree only rustles (sound). On phones the trees are drawn
   smaller in the bottom-right corner (app.css) and work the same way:
   everything here is measured from the tree as drawn.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var trees = document.querySelectorAll(".tree");
  if (!trees.length) return;

  // The tree sprite is 54x86 art pixels. The canopy is a disc centred at
  // (27,27) with radius ~23; the base strip spans rows 76-80, and fallen
  // pieces come to rest on row 78, in the middle of it.
  var ART_W = 54, CX = 27, CY = 27, CR = 23, GROUND = 78;

  var fx = window.folioFx, sprite = fx.sprite, spawn = fx.spawn, rnd = fx.rnd, halves = fx.halves;

  // Leaf colours are the tree's own four greens, plus the odd turned leaf.
  var LEAF_ROWS = ["...LH", ".LLLL", "LLHL.", "sL..."];
  var LEAVES = [
    ["#70aa58", "#92c674"],
    ["#4e8c40", "#70aa58"],
    ["#366830", "#4e8c40"],
    ["#70aa58", "#92c674"],
    ["#4e8c40", "#92c674"],
    ["#c9932f", "#e6b450"],
  ].map(function (c) {
    return sprite(LEAF_ROWS, { L: c[0], H: c[1], s: "#60462c" });
  });
  var APPLE_ROWS = ["..s...", "..s.L.", ".RRRR.", "RhRRRR", "RRRRRR", "RRRRRR", ".RRRR."];
  var APPLE = sprite(APPLE_ROWS, { s: "#6b4423", L: "#4f9a3a", R: "#e23b3b", h: "#ff8a8a" });

  // A falling leaf, sampled at ~30 keyframes a second (the compositor
  // interpolates between them), all as one transform track:
  //  - fall: from rest under air drag, so it quickly settles at a slow
  //    terminal speed, landing at LAND (80%) of the duration;
  //  - drift: the outward push from the swinging canopy, early, then coast;
  //  - sway: a pendulum about the pivot set in play.css (fastest through the
  //    middle), starting a moment after release;
  //  - tumble: horizontal scale on a cosine (lingers face-on, snaps through
  //    edge-on, shows the underside);
  //  - then it rests on the grass and fades over the last 8%.
  var LAND = 0.8, SWAY_LAG = 0.15, DRAG = 7;
  function leafPath(o) {
    var n = Math.round(o.dur * 30), frames = [];
    var dragNorm = 1 - (1 - Math.exp(-DRAG)) / DRAG;
    var swayDur = o.dur * LAND - SWAY_LAG;
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = Math.min(t / LAND, 1);
      var yy = (o.fall * (u - (1 - Math.exp(-DRAG * u)) / DRAG)) / dragNorm;
      var xx = (o.dx * (1 - Math.exp(-5 * u))) / (1 - Math.exp(-5));
      var ts = Math.min(Math.max((t * o.dur - SWAY_LAG) / swayDur, 0), 1);
      var rot = o.tilt * Math.sin(2 * Math.PI * o.swayN * ts) * Math.min(1, ts * 4);
      var sx = Math.cos(2 * Math.PI * o.flipN * u);
      frames.push({
        transform: "translate(" + xx.toFixed(2) + "px," + yy.toFixed(2) + "px) rotate(" +
          rot.toFixed(2) + "deg) scale(" + sx.toFixed(3) + ",1)",
        opacity: t < 0.92 ? 1 : +(1 - (t - 0.92) / 0.08).toFixed(3),
      });
    }
    return frames;
  }

  var shakes = 0;
  function shake(tree) {
    window.folioSound.play("rustle");
    // Reduced motion: the tree stays still and only rustles, so the button
    // still answers.
    if (fx.still()) return;
    fx.replay(tree, "is-shaking"); // restarts the bend on rapid clicks

    // Measure now (before the skew moves the crown), in document
    // coordinates: the trees and the falling pieces are both positioned
    // against <body>, which sits at the page origin.
    var r = tree.getBoundingClientRect();
    var s = r.width / ART_W; // screen px per art pixel
    var left = r.left + window.scrollX, top = r.top + window.scrollY;
    var cx = left + CX * s, cy = top + CY * s, cr = CR * s;
    var ground = top + GROUND * s;

    var n = 5 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      // Most leaves let go on the first two rebounds, a few stragglers later.
      setTimeout(dropLeaf, 150 + 700 * Math.pow(Math.random(), 1.6));
    }
    function dropLeaf() {
      // A point on the canopy rim: the sides and underside, where a
      // shaken leaf actually comes free (angle 0 = right, 90 = bottom).
      var a = rnd(-25, 205) * Math.PI / 180;
      var rr = cr * rnd(0.72, 0.98);
      var w = 5 * s, h = 4 * s;
      var x = cx + Math.cos(a) * rr - w / 2;
      var y = cy + Math.sin(a) * rr - h / 2;
      var dur = rnd(2.4, 3.8);
      fx.fly("leaf", x, y, w, h, leafPath({
        dur: dur,
        fall: ground - y - h + rnd(-1, 2),
        // pushed outward by the swing (sway reaches ~9px either side)
        dx: fx.onScreen(x, w, (x + w / 2 < cx ? -1 : 1) * rnd(6, 26), 9),
        tilt: rnd(16, 34), // degrees; ~4-9px of swing on the pivot
        // Whole half-cycles, so it touches down hanging straight and face-on.
        swayN: halves((dur * LAND - SWAY_LAG) / rnd(1.4, 2.2)),
        flipN: halves((dur * LAND) / rnd(0.55, 1.2)),
      }), dur * 1000, LEAVES[Math.floor(Math.random() * LEAVES.length)], Math.random() < 0.35);
    }

    shakes++;
    if (shakes % 4 === 0) {
      setTimeout(function () {
        var w = 6 * s, h = 7 * s;
        var x = cx + rnd(-0.4, 0.4) * cr - w / 2;
        var y = cy + cr * 0.35 - h / 2; // hidden in the lower foliage
        var dir = Math.random() < 0.5 ? -1 : 1;
        var apple = spawn("apple", x, y, w, h, {
          fall: (ground - y - h).toFixed(1) + "px",
          roll: fx.onScreen(x, w, dir * rnd(10, 18), 0).toFixed(1) + "px",
          spin: (dir * rnd(60, 90)).toFixed(0) + "deg",
        }, APPLE, true);
        // It drops out from behind the foliage; once it is below the canopy
        // it comes to the front, so it lands and rests in front of the
        // tree's base instead of disappearing behind it.
        if (apple)
          setTimeout(function () { apple.classList.remove("is-behind"); }, 380);
        // Landing and the two bounces, timed to appleFall (5.2s: 13%, 25%, 32%).
        window.folioSound.play("thud", 0.68, 1);
        window.folioSound.play("thud", 1.3, 0.4);
        window.folioSound.play("thud", 1.66, 0.15);
      }, rnd(260, 420));
    }
  }

  Array.prototype.forEach.call(trees, function (tree) {
    var big = tree.classList.contains("tree-1");
    fx.oneShot(tree, "is-shaking", "treeRustle");
    fx.asButton(tree, big ? "Shake the big tree" : "Shake the small tree", function () { shake(tree); });
  });
})();

/* ----------------------------------------------------------------
   Poke a cloud. The big one is a storm cloud: every poke squishes it,
   throws a bolt of lightning and a shower, and the thunder follows the
   flash. The small one drizzles (snows at night), and three quick pokes
   make it thunder too. Same spawn-and-forget pattern as the trees.
   Reduced motion: sound only.

   The clouds are restyled every frame while the page scrolls (the
   parallax in script.js rewrites their transform), so they stay bare:
   the clickable silhouette, the focus state and the rain/flash tint all
   live on a child, .cloud-hit, which those per-frame restyles never
   touch.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var clouds = document.querySelectorAll(".cloud");
  if (!clouds.length) return;
  var fx = window.folioFx, sprite = fx.sprite, spawn = fx.spawn, rnd = fx.rnd;

  // Colours from the cloud sprite itself (#6fb3df outline, #b4d8f1 shade).
  var DROP = sprite(["R", "R", "r"], { R: "#b4d8f1", r: "#6fb3df" });
  var FLAKE = sprite([".W.", "WWW", ".W."], { W: "#f4f8fd" });
  var BOLT = sprite(
    ["...YY.", "..YYW.", "..YW..", ".YYWYY", "...YY.", "..YW..", "..Y...", ".YW...", ".Y....", "Y....."],
    { Y: "#ffd84a", W: "#fff6c8" },
  );

  // A snowflake: steady fall, gentle pendulum drift, fades in and out. One
  // sampled track, like the leaves.
  function snowPath(o) {
    var n = Math.round(o.dur * 30), frames = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var rot = o.tilt * Math.sin(2 * Math.PI * o.swayN * t);
      frames.push({
        transform: "translate(" + (o.dx * t).toFixed(2) + "px," + (o.fall * t).toFixed(2) +
          "px) rotate(" + rot.toFixed(2) + "deg)",
        opacity: t < 0.08 ? +(t / 0.08).toFixed(3) : t > 0.78 ? +((1 - t) / 0.22).toFixed(3) : 1,
      });
    }
    return frames;
  }

  var smallPokes = [];
  var lastThunder = 0;
  function poke(c) {
    var cloud = c.cloud, hit = c.hit, big = c.big;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var now = Date.now(), storm = big;
    if (!big) {
      smallPokes = smallPokes.filter(function (t) { return now - t < 1600; });
      smallPokes.push(now);
      if (smallPokes.length >= 3) { storm = true; smallPokes = []; }
    }

    window.folioSound.play(dark ? "snow" : "rain");
    // Light first, sound a beat later. Only pokes closer than 350ms (a
    // double-click) share one rumble instead of stacking thunderclaps.
    if (storm && now - lastThunder > 350) {
      lastThunder = now;
      window.folioSound.play("thunder", 0.25);
    }
    if (fx.still()) return;

    fx.replay(cloud, "is-poked");
    hit.classList.add("is-raining");
    clearTimeout(c.rainT);
    c.rainT = setTimeout(function () { hit.classList.remove("is-raining"); }, 1700);

    // Measured with the parallax offset included, so drops start right
    // under where the cloud is drawn now.
    var r = cloud.getBoundingClientRect();
    var s = r.width / 54; // screen px per art pixel
    var left = r.left + window.scrollX;
    var base = r.top + window.scrollY + r.height * 0.88;
    var i;
    if (!dark) {
      for (i = 0; i < (big ? 22 : 16); i++)
        setTimeout(function () {
          spawn("rain", left + r.width * rnd(0.16, 0.84), base - 2 * s, s, 3 * s, {
            fall: rnd(60, 115).toFixed(0) + "px",
            dur: rnd(0.45, 0.72).toFixed(2) + "s",
          }, DROP, true);
        }, rnd(0, 900));
    } else {
      for (i = 0; i < 10; i++)
        setTimeout(function () {
          var dur = rnd(1.8, 2.7), flakeX = left + r.width * rnd(0.16, 0.84);
          fx.fly("snow", flakeX, base - 2 * s, 2.2 * s, 2.2 * s, snowPath({
            dur: dur,
            fall: rnd(70, 125),
            dx: fx.onScreen(flakeX, 2.2 * s, rnd(-12, 12), 6),
            tilt: rnd(12, 24), // degrees; ~3-6px of drift on the pivot
            swayN: fx.halves(dur / rnd(1.2, 1.9)),
          }), dur * 1000, FLAKE, true);
        }, rnd(0, 1100));
    }

    if (storm) {
      var bw = 6 * s * 1.9, bh = 10 * s * 1.9;
      spawn("bolt", left + r.width * rnd(0.35, 0.6) - bw / 2, base - 3 * s, bw, bh, {}, BOLT, false);
      // Two flashes of the cloud itself, in step with the bolt.
      [0, 140].forEach(function (d) {
        setTimeout(function () { hit.classList.add("is-flash"); }, d);
        setTimeout(function () { hit.classList.remove("is-flash"); }, d + 70);
      });
    }
  }

  Array.prototype.forEach.call(clouds, function (cloud) {
    var c = { cloud: cloud, hit: document.createElement("span"), big: cloud.classList.contains("cloud-1"), rainT: 0 };
    c.hit.className = "cloud-hit";
    cloud.appendChild(c.hit);
    // The cloud was decorative (aria-hidden); its child is now a button.
    cloud.removeAttribute("aria-hidden");
    fx.oneShot(cloud, "is-poked", "cloudPoke");
    fx.asButton(c.hit, c.big ? "Poke the storm cloud" : "Poke the small cloud", function () { poke(c); });
  });
})();

/* ----------------------------------------------------------------
   Theme switch, made findable. The sun/moon half-hides behind the big
   cloud, so new visitors get one unprompted reveal a few seconds in
   (after the intro teaser has finished): it steps in front of the
   cloud, wiggles and says "Call it a night". Shown on at most three visits
   and never again once the visitor has used it. Also plays the day /
   night chime on every switch.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var btn = document.querySelector(".theme-toggle");
  if (!btn) return;
  var KEY = "folio-theme-hint";
  var state = { shown: 0, used: false };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && typeof saved.shown === "number")
      state = { shown: saved.shown, used: saved.used === true };
  } catch (e) {}
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  btn.addEventListener("click", function () {
    btn.classList.remove("is-hinting");
    if (!state.used) { state.used = true; save(); }
    // script.js's theme handler (registered first) has already flipped
    // data-theme, so this reads the new theme.
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    // after the theme's first paint: the first play builds the audio graph,
    // which shouldn't hold up the tap's visual response
    requestAnimationFrame(function () {
      setTimeout(function () { window.folioSound.play(dark ? "night" : "day"); }, 0);
    });
  });

  if (state.used || state.shown >= 3) return;
  function show() {
    // Only if the sun is actually on screen; otherwise this visit gets no
    // nudge (and the count isn't used up, so a later visit can).
    if (state.used || window.scrollY > 300) return;
    state.shown++;
    save();
    btn.classList.add("is-hinting");
    setTimeout(function () { btn.classList.remove("is-hinting"); }, 3400);
  }
  function start() {
    if (document.hidden) {
      document.addEventListener("visibilitychange", function onVis() {
        if (!document.hidden) {
          document.removeEventListener("visibilitychange", onVis);
          setTimeout(show, 2500);
        }
      });
      return;
    }
    show();
  }
  function schedule() { setTimeout(start, 6500); }
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
})();

/* ----------------------------------------------------------------
   Outfit swap on the profile photo. Hover and the picture breaks into
   pixels in a wave that runs down it: each row first turns into solid
   colour blocks (each block the average colour of that patch, popping a
   little bigger than its slot), then sharpens into the second photo.
   A wave always runs to the end: leaving halfway lets it finish, shows
   the new photo for a beat, then runs it back (and re-entering during
   that beat cancels the return). A finger tap toggles it (mouse and pen
   use hover).

   Drawn on a small canvas, only while something is moving (no idle
   work, no DOM cells, no seams). The second photo (6.5 KB, same framing
   as 01.webp) is fetched when the browser is idle after load, so none
   of this touches the page load or the avatar as LCP. Reduced motion:
   an instant swap.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var avatar = document.querySelector(".profile-avatar");
  if (!avatar || !window.HTMLCanvasElement) return;
  var OLD = "./images/01.webp", NEW = "./images/01-figma.webp";
  var IMG_W = 256, IMG_H = 320; // both photos
  var N = 16; // pixels per side
  // A short change per cell against the row delay keeps the blocky band
  // thin: only ~2-3 rows are solid pixels at any moment as it sweeps down.
  var ROW_DELAY = 40, JITTER = 30, DUR = 280; // ms
  var BLOCK = 0.35; // share of a cell's change spent as a solid block
  var HOLD = 260; // ms the finished swap stays before a queued return
  var still = window.folioFx.still; // reduced motion: an instant swap

  var idle = window.requestIdleCallback || function (f) { setTimeout(f, 300); };
  idle(function () { new Image().src = NEW; });

  var ready = null, canvas, g, W, H, px, bh, oy, xs, ys;
  var avgOld = [], avgNew = [], cells = [], target = 0, raf = 0, lastPointer = "";
  // want: where the pointer says it should end up. running: a wave (or the
  // hold after one) is in progress, so new requests wait for it to finish.
  var want = 0, running = false;

  function load(src) {
    var i = new Image();
    i.src = src;
    return i.decode().then(function () { return i; });
  }
  function init() {
    if (!ready)
      ready = Promise.all([load(OLD), load(NEW)]).then(function (im) {
        canvas = document.createElement("canvas");
        canvas.className = "avatar-swap";
        canvas.setAttribute("aria-hidden", "true");
        avatar.appendChild(canvas);
        g = canvas.getContext("2d");
        for (var i = 0; i < N * N; i++) cells.push({ v: 0, from: 0, start: 0 });
        return { old: im[0], neu: im[1] };
      }).catch(function (err) {
        ready = null; // a failed load (offline, blocked) retries on the next hover
        throw err;
      });
    return ready;
  }

  // The avatar draws its photo as a 4:5 cover background shifted 5% down
  // (app.css). Reproduce that geometry so the canvas lines up exactly. W/H
  // are layout px; px is device pixels per layout px, including the CSS
  // zoom large screens get (app.css), so the canvas is never upscaled.
  function measure(im) {
    var zoom = avatar.getBoundingClientRect().width / avatar.offsetWidth || 1;
    var nextPx = Math.min(window.devicePixelRatio || 1, 3) * zoom;
    if (W === avatar.clientWidth && H === avatar.clientHeight && px === nextPx) return;
    W = avatar.clientWidth;
    H = avatar.clientHeight;
    px = nextPx;
    canvas.width = Math.round(W * px);
    canvas.height = Math.round(H * px);
    bh = (W * IMG_H) / IMG_W;
    oy = 0.05 * (H - bh);
    xs = []; ys = [];
    for (var i = 0; i <= N; i++) {
      xs.push(Math.round((i * canvas.width) / N)); // whole device pixels
      ys.push(Math.round((i * canvas.height) / N));
    }
    avgOld = averages(im.old);
    avgNew = averages(im.neu);
  }
  // Source rect (in photo pixels) behind a canvas rect (device pixels).
  function src(x, y, w, h) {
    return [((x / px) * IMG_W) / W, ((y / px - oy) * IMG_H) / bh, ((w / px) * IMG_W) / W, ((h / px) * IMG_H) / bh];
  }
  // Each cell's average colour: the visible part of the photo scaled down
  // to N x N.
  function averages(img) {
    var off = document.createElement("canvas");
    off.width = off.height = N;
    var o = off.getContext("2d");
    var s = src(0, 0, canvas.width, canvas.height);
    o.drawImage(img, s[0], s[1], s[2], s[3], 0, 0, N, N);
    var d = o.getImageData(0, 0, N, N).data, out = [];
    for (var i = 0; i < N * N; i++) out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    return out;
  }

  function request(to) {
    want = to;
    if (!running && want !== target) go(want);
  }

  function go(to) {
    running = true;
    target = to;
    init().then(function (im) {
      measure(im);
      var now = performance.now(), instant = still();
      cells.forEach(function (c, i) {
        c.from = instant ? to : c.v;
        c.start = instant ? now : now + Math.floor(i / N) * ROW_DELAY + Math.random() * JITTER;
      });
      if (!raf) raf = requestAnimationFrame(function (t) { frame(t, im); });
    }).catch(function () {
      running = false;
    });
  }

  // A wave just finished. If the pointer moved on meanwhile, hold the
  // result briefly, then follow it.
  function settle() {
    if (want === target) {
      running = false;
      return;
    }
    setTimeout(function () {
      running = false;
      if (want !== target) go(want);
    }, still() ? 0 : HOLD);
  }

  function frame(now, im) {
    var busy = false, any = false;
    var s = src(0, 0, canvas.width, canvas.height);
    g.globalAlpha = 1;
    g.drawImage(im.old, s[0], s[1], s[2], s[3], 0, 0, canvas.width, canvas.height);
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], t = (now - c.start) / DUR;
      c.v = t <= 0 ? c.from : c.from + (target - c.from) * Math.min(t, 1);
      if (c.v !== target) busy = true;
      if (c.v <= 0) continue;
      any = true;
      var r = Math.floor(i / N), col = i % N;
      var x = xs[col], y = ys[r], w = xs[col + 1] - x, h = ys[r + 1] - y;
      if (c.v >= 1) {
        var q = src(x, y, w, h);
        g.drawImage(im.neu, q[0], q[1], q[2], q[3], x, y, w, h);
        continue;
      }
      var a = avgOld[i], b = avgNew[i];
      if (c.v < BLOCK) {
        // A solid pixel appearing and taking on the new colour, popping a
        // little bigger than its slot on the way.
        var k = c.v / BLOCK, grow = 1 + 0.28 * Math.sin(Math.PI * k);
        var bw = w * grow, bhh = h * grow;
        g.globalAlpha = Math.min(1, k * 6);
        g.fillStyle = "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + "," + Math.round(a[1] + (b[1] - a[1]) * k) + "," + Math.round(a[2] + (b[2] - a[2]) * k) + ")";
        g.fillRect(x + (w - bw) / 2, y + (h - bhh) / 2, bw, bhh);
        g.globalAlpha = 1;
      } else {
        // The block resolving into the new photo.
        g.fillStyle = "rgb(" + b[0] + "," + b[1] + "," + b[2] + ")";
        g.fillRect(x, y, w, h);
        var p = src(x, y, w, h);
        g.globalAlpha = (c.v - BLOCK) / (1 - BLOCK);
        g.drawImage(im.neu, p[0], p[1], p[2], p[3], x, y, w, h);
        g.globalAlpha = 1;
      }
    }
    // Back on the original photo: clear the canvas, so the avatar's own
    // background shows and a later resize can't leave a stale, stretched
    // bitmap on top of it.
    if (!busy && !any) g.clearRect(0, 0, canvas.width, canvas.height);
    raf = busy ? requestAnimationFrame(function (t) { frame(t, im); }) : 0;
    if (!busy) settle();
  }

  // Mouse and pen hover; a finger taps. The pointer type is taken from the
  // press itself, so a touchscreen laptop and an Apple Pencil both behave.
  avatar.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "touch") request(1);
  });
  avatar.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "touch") request(0);
  });
  avatar.addEventListener("pointerdown", function (e) {
    lastPointer = e.pointerType;
  });
  avatar.addEventListener("click", function () {
    if (lastPointer === "touch") request(want ? 0 : 1);
  });
})();

/* ----------------------------------------------------------------
   Folders: a paper rustle when one opens. */
(function () {
  "use strict";
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".folder"))
      window.folioSound.play("rustle");
  });
})();

/* ----------------------------------------------------------------
   Achievements folder: three colourful butterflies circle it, like the
   flies buzzing over a folder in a podcast app. Small inline SVGs: each
   wing is its own layer so the flap is a compositor transform. The CSS
   (app.css, .wbf) flies them; reduced motion freezes them. */
(function () {
  "use strict";
  // They live between the paper and the glass front, so when they dip
  // into the folder the frosted front covers and blurs them.
  var folder = document.querySelector('.folder[data-cat="wins"] .folder-sheets');
  if (!folder) return;
  var NS = "http://www.w3.org/2000/svg";
  // [upper wing, lower wing] per butterfly
  var tones = [["#ff4fa3", "#ffb0d6"], ["#2f8cff", "#8fd8ff"], ["#ffae1a", "#ffe27a"]];
  // right wing in a 20x18 box; the left is the same path mirrored
  var UP = "M10 9C11 3 17 0 19 3C20.5 6 16 9.5 10 9Z";
  var LO = "M10 9C14 9.5 17.5 12 16 15.5C14.5 18 11 14.5 10 9Z";
  function wing(side, t) {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 20 18");
    svg.setAttribute("class", "wbf-" + side);
    var g = document.createElementNS(NS, "g");
    if (side === "wl") g.setAttribute("transform", "matrix(-1 0 0 1 20 0)");
    [[UP, t[0]], [LO, t[1]]].forEach(function (d) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d[0]);
      p.setAttribute("fill", d[1]);
      g.appendChild(p);
    });
    var dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", "15.5"); dot.setAttribute("cy", "4.5"); dot.setAttribute("r", "1.1");
    dot.setAttribute("fill", "#fff"); dot.setAttribute("opacity", "0.85");
    g.appendChild(dot);
    svg.appendChild(g);
    return svg;
  }
  function body() {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 20 18");
    svg.innerHTML =
      '<rect x="9.2" y="5" width="1.6" height="9" rx="0.8" fill="#2a2233"/>' +
      '<path d="M9.6 5.5C9 3.5 8 2.5 7 2M10.4 5.5C11 3.5 12 2.5 13 2" stroke="#2a2233" stroke-width="0.6" fill="none" stroke-linecap="round"/>';
    return svg;
  }
  tones.forEach(function (t, i) {
    var bf = document.createElement("span");
    bf.className = "wbf wbf-" + (i + 1);
    bf.setAttribute("aria-hidden", "true");
    var bob = document.createElement("span");
    bob.className = "wbf-bob";
    bob.appendChild(wing("wl", t));
    bob.appendChild(wing("wr", t));
    bob.appendChild(body());
    bf.appendChild(bob);
    folder.appendChild(bf);
  });
  // They fly under the frosted glass, so every frame re-blurs the front.
  // Pause them whenever the folder is off screen (or Minimal hides it).
  if ("IntersectionObserver" in window) {
    // In view they fly for a while, then settle (paused) so nothing runs
    // forever; pointing at the folder or scrolling back wakes them.
    var btn = folder.closest(".folder"), seen = false, settleT = 0;
    var wake = function () {
      btn.classList.remove("is-still");
      clearTimeout(settleT);
      settleT = setTimeout(function () { btn.classList.add("is-still"); }, 24000);
    };
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (seen) wake();
      else { clearTimeout(settleT); btn.classList.add("is-still"); }
    }).observe(btn);
    btn.addEventListener("pointerenter", function () { if (seen) wake(); });
  }
})();


/* ----------------------------------------------------------------
   Dress-up doll (Creative mode, standing where the trees are). A paper
   doll made of my own cut-outs: face, top and pants, plus each arm and
   each shoe on its own - the left one only ever changes when you tap
   the left one. Every picture is a canonical "screen-left arm" or
   "screen-left shoe" (toe pointing left, so the feet turn outward);
   the other side is the same file, mirrored. Nothing
   loads until the doll is near the screen.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var doll = document.querySelector(".dz");
  if (!doll) return;
  var stage = doll.querySelector(".dz-stage");
  var shuffleBtn = document.querySelector(".dz-shuffle");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DIR = "./images/dressup/";
  // [width, height] on the 480px stage; arms add the shoulder point (0-1).
  var SZ = {"face-smile":[90,150],"face-wink":[85,143],"face-glasses":[85,143],"face-hearteyes":[90,150],"face-dizzy":[95,143],"face-hearts":[91,150],"top-tee-black":[260,253],"top-hoodie-charcoal":[199,303],"top-denim-blue":[164,245],"top-bomber":[177,290],"top-blazer":[179,304],"top-tee-red":[260,251],"pants-jeans-baggy":[120,280],"pants-jeans-light":[119,280],"pants-jeans-black":[100,280],"pants-jeans-grey":[139,280],"pants-track":[142,280],"pants-trousers":[102,280],"shoe-nike":[120,53],"shoe-boots":[120,70],"shoe-oxford":[120,46],"shoe-slides":[120,41],"shoe-spikes":[120,56],"shoe-wrogn":[120,37],"arm-reach":[114,156,0.908,0.06],"arm-wave":[59,94,0.93,0.478],"arm-gun":[53,250,0.7,-0.12],"arm-gun-tee":[53,220,0.79,-0.15],"arm-relaxed":[46,186,0.911,0.04],"arm-thumbs":[62,89,0.93,0.441],"arm-peace":[56,93,0.93,0.475],"arm-hip":[86,124,0.584,0.04],"top-tee-corporate":[248,269],"top-tank-blue":[179,317]};
  var SET = {
    face: ["smile", "wink", "glasses", "hearteyes", "dizzy", "hearts"],
    top: ["tee-black", "hoodie-charcoal", "denim-blue", "bomber", "blazer", "tee-red", "tank-blue", "tee-corporate"],
    pants: ["jeans-baggy", "jeans-light", "jeans-black", "jeans-grey", "track", "trousers"],
    shoe: ["nike", "boots", "oxford", "slides", "spikes", "wrogn"],
    arm: ["reach", "relaxed", "wave", "thumbs", "peace", "hip", "gun"]
  };
  var K = { face: 1.12, top: 1, pants: 1.18, shoe: 0.86, arm: 1.32 };
  // a few pieces were cut smaller than the rest
  var KX = { "arm-relaxed": 1.32, "arm-wave": 1.22, "arm-thumbs": 1.25, "arm-peace": 1.25,
    // and three tops came out a touch too bulky
    "top-tank-blue": 0.94, "top-hoodie-charcoal": 0.94, "top-blazer": 0.94, "arm-gun-tee": 1.06 };
  // tilt (deg) around the shoulder for poses drawn hanging straight down;
  // the right arm is mirrored, so one value swings both sides outward
  var ROT = { "arm-gun": 6, "arm-gun-tee": 20 };
  // Under a short sleeve the gun arm swaps to a copy cut below the shoulder,
  // so it comes out of the sleeve like the other arms; sleeveless tops keep
  // the full shoulder.
  var SLEEVED = { "tee-black": 1, "tee-red": 1, "tee-corporate": 1 };
  function gunCut(k, top) { return k === "arm-gun" && SLEEVED[top] ? "arm-gun-tee" : k; }
  // stacking: arms come out from under the sleeves, and the neck tucks
  // into the collar, so both sit behind the top
  var SLOTS = {
    pants: { set: "pants", z: 1, label: "pants" },
    shoeL: { set: "shoe", z: 2, label: "left shoe" },
    shoeR: { set: "shoe", z: 2, label: "right shoe", flip: true },
    armL: { set: "arm", z: 3, label: "left arm" },
    armR: { set: "arm", z: 3, label: "right arm", flip: true },
    top: { set: "top", z: 4, label: "top" },
    face: { set: "face", z: 3, label: "face" }
  };
  var state = { face: 0, top: 0, pants: 0, armL: 0, armR: 0, shoeL: 0, shoeR: 0 };
  var CX = 240, TOP_Y = 150, WAIST = 175, NECK = 30; // NECK: how far the neck reaches into the collar
  var parts = {}, body = null, tap = null;
  var HINT_KEY = "dz-tapped";

  function key(slot, i) {
    var c = SLOTS[slot].set, k = c + "-" + SET[c][i == null ? state[slot] : i];
    return c === "arm" ? gunCut(k, SET.top[state.top]) : k;
  }
  function src(k) { return DIR + k + ".webp"; }
  function size(slot) {
    var k = key(slot), c = SLOTS[slot].set, z = SZ[k], m = K[c] * (KX[k] || 1);
    return { w: z[0] * m, h: z[1] * m, ax: z[2], ay: z[3] };
  }

  // Where everything sits, from the current outfit.
  function layout() {
    var t = size("top"), f = size("face"), p = size("pants");
    var waist = TOP_Y + WAIST, feet = waist + p.h + 12;
    var shX = 58, shY = TOP_Y + 44; // inside the shoulder, under the sleeve
    var pos = {
      top: { x: CX - t.w / 2, y: TOP_Y, w: t.w, h: t.h },
      face: { x: CX - f.w / 2, y: TOP_Y + NECK - f.h, w: f.w, h: f.h },
      pants: { x: CX - p.w / 2, y: waist, w: p.w, h: p.h }
    };
    ["shoeL", "shoeR"].forEach(function (s) {
      var z = size(s), right = s === "shoeR";
      pos[s] = { x: right ? CX + 4 : CX - 4 - z.w, y: feet - z.h, w: z.w, h: z.h };
    });
    ["armL", "armR"].forEach(function (s) {
      var z = size(s), right = s === "armR";
      var sx = right ? CX + shX : CX - shX;
      var ax = right ? 1 - z.ax : z.ax;
      pos[s] = { x: sx - ax * z.w, y: shY - z.ay * z.h, w: z.w, h: z.h, ax: z.ax, ay: z.ay };
      var img = parts[s].querySelector("img"), k = key(s), r = ROT[k];
      if (img.getAttribute("src") !== src(k)) img.src = src(k); // the top may have changed
      img.style.transformOrigin = r ? "50% 6%" : "";
      img.style.rotate = r ? r + "deg" : "";
    });
    Object.keys(pos).forEach(function (s) {
      var el = parts[s], q = pos[s];
      el.style.left = q.x + "px"; el.style.top = q.y + "px";
      el.style.width = q.w + "px"; el.style.height = q.h + "px";
    });
  }

  function pop(img) {
    if (reduce || !img.animate) return;
    img.animate([
      { transform: "scale(0.8) rotate(-5deg)", opacity: 0.3 },
      { transform: "scale(1.07) rotate(1.5deg)", opacity: 1, offset: 0.6 },
      { transform: "none", opacity: 1 }
    ], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
  function set(slot, i, quiet, later) {
    var n = SET[SLOTS[slot].set].length;
    state[slot] = ((i % n) + n) % n;
    var img = parts[slot].querySelector("img");
    img.src = src(key(slot));
    if (!later) layout(); // a Shuffle tick lays out once for all pieces
    if (!quiet) pop(img);
  }
  function step(slot) {
    if (spinning) return; // Shuffle's next tick would overwrite the tap
    commit();
    set(slot, state[slot] + 1);
    tapped();
    if (window.folioSound) window.folioSound.play("swish");
  }
  // the first tap retires the hint, for this visit and the next ones
  function tapped() {
    if (!tap) return;
    tap.classList.add("is-gone");
    var t = tap; tap = null;
    setTimeout(function () { t.remove(); }, 300);
    try { localStorage.setItem(HINT_KEY, "1"); } catch (e) {}
  }

  function build() {
    stage.innerHTML = '<span class="dz-ground"></span><div class="dz-body"></div>';
    var seen = false;
    try { seen = localStorage.getItem(HINT_KEY) === "1"; } catch (e) {}
    if (!seen) {
      tap = document.createElement("span");
      tap.className = "dz-tap";
      // a pointing hand pokes the dot, so "tap me" reads at a glance
      tap.innerHTML = '<svg class="dz-hand" viewBox="0 0 24 28" aria-hidden="true"><path d="M9 2.5c-1.1 0-2 .9-2 2V15l-1.6-1.7c-.8-.8-2.1-.8-2.9 0-.7.7-.8 1.9-.1 2.7l4.3 5.4c1.4 1.8 3.6 2.9 5.9 2.9h1.9c3.6 0 6.4-2.9 6.4-6.4v-4.9c0-1-.8-1.9-1.9-1.9-.4 0-.8.1-1.1.4v-.2c0-1-.8-1.9-1.9-1.9-.5 0-1 .2-1.3.5-.3-.7-1-1.2-1.8-1.2-.4 0-.8.1-1.1.4V4.5c0-1.1-.9-2-2-2z"/><path d="M13 10.6v4.6M16.2 11.4v4M19.3 13v2.6" fill="none"/></svg>';
      stage.appendChild(tap);
    }
    body = stage.querySelector(".dz-body");
    Object.keys(SLOTS).forEach(function (s) {
      var o = SLOTS[s], el = document.createElement("button");
      el.type = "button";
      el.className = "dz-part" + (o.flip ? " is-flip" : "");
      el.style.zIndex = o.z;
      el.setAttribute("aria-label", "Change " + o.label);
      el.innerHTML = '<span class="dz-idle"><img alt="" decoding="async" draggable="false"></span>';
      el.addEventListener("click", function () { step(s); });
      body.appendChild(el); parts[s] = el;
    });
    doll.hidden = false;
    Object.keys(SLOTS).forEach(function (s) { set(s, 0, true); });
    if (shuffleBtn) {
      shuffleBtn.hidden = false;
      shuffleBtn.addEventListener("click", function () { tapped(); shuffle(); });
    }
    // Only the first outfit loads up front. The rest of the wardrobe
    // (about 400 KB) is fetched the moment someone reaches for the doll:
    // hover, touch or keyboard focus on it or on Shuffle.
    var warmed = false;
    function warm() {
      if (warmed) return;
      warmed = true;
      Object.keys(SZ).forEach(function (k) { var i = new Image(); i.decoding = "async"; i.src = src(k); held.push(i); });
    }
    [doll, shuffleBtn].forEach(function (el) {
      if (!el) return;
      ["pointerenter", "touchstart", "focusin"].forEach(function (ev) {
        el.addEventListener(ev, warm, { once: true, passive: true });
      });
    });
    wirePoses();
  }

  // Shuffle always lands on a complete look: top, pants, a matching pair
  // of shoes, arms that suit it, and a face for the mood.
  var LOOKS = [
    { face: "smile", top: "tee-black", pants: "jeans-baggy", shoe: "nike", armL: "reach", armR: "reach" },
    { face: "dizzy", top: "hoodie-charcoal", pants: "track", shoe: "slides", armL: "hip", armR: "relaxed" },
    { face: "wink", top: "denim-blue", pants: "jeans-light", shoe: "boots", armL: "relaxed", armR: "wave" },
    { face: "hearteyes", top: "bomber", pants: "jeans-black", shoe: "nike", armL: "thumbs", armR: "peace" },
    { face: "glasses", top: "blazer", pants: "trousers", shoe: "oxford", armL: "reach", armR: "wave" },
    { face: "hearts", top: "tee-red", pants: "jeans-grey", shoe: "wrogn", armL: "reach", armR: "reach" },
    { face: "wink", top: "tank-blue", pants: "jeans-light", shoe: "slides", armL: "relaxed", armR: "peace" },
    { face: "glasses", top: "tee-corporate", pants: "jeans-black", shoe: "nike", armL: "relaxed", armR: "thumbs" }
  ];
  var lastLook = 0;
  function pick(look, slot) {
    var name = slot === "shoeL" || slot === "shoeR" ? look.shoe : look[slot];
    return SET[SLOTS[slot].set].indexOf(name);
  }
  // Slot machine: every piece flicks through the wardrobe, then lands, one
  // piece after another. One timer drives all of them with a single layout
  // per tick, and the white outline (four stacked shadows, the costly part
  // to repaint) rests while he spins.
  var spinning = false;
  function shuffle() {
    if (spinning) return;
    commit();
    spinning = true;
    var next = Math.floor(Math.random() * (LOOKS.length - 1));
    if (next >= lastLook) next++;
    lastLook = next;
    var look = LOOKS[next];
    var slots = ["face", "armL", "armR", "top", "pants", "shoeL", "shoeR"];
    var t = 0, last = reduce ? 0 : 5 + slots.length - 1;
    if (!reduce) body.classList.add("is-spinning");
    (function tick() {
      slots.forEach(function (s, k) {
        var stop = reduce ? 0 : 5 + k;
        if (t < stop) set(s, Math.floor(Math.random() * SET[SLOTS[s].set].length), true, true);
        else if (t === stop) set(s, pick(look, s), true, true);
      });
      layout();
      if (t === 0 && window.folioSound) window.folioSound.play("blip");
      if (t < last) { t++; setTimeout(tick, 60); return; }
      body.classList.remove("is-spinning");
      slots.forEach(function (s) { pop(parts[s].querySelector("img")); });
      spinning = false;
      if (window.folioSound) window.folioSound.play("swish");
    })();
  }

  // The doll reacts to the contact links next to him: hover (or keyboard
  // focus) on one and he strikes a pose; leave the links and he's back in
  // whatever the visitor dressed him in. Mouse and keyboard only, so a tap
  // on a phone just opens the link.
  var POSES = {
    email: { face: "smile", armL: "wave", armR: "relaxed" },
    linkedin: { face: "glasses", top: "blazer", pants: "trousers", shoe: "oxford", armL: "hip", armR: "relaxed" },
    x: { face: "smile", top: "denim-blue", pants: "jeans-light", shoe: "nike", armL: "thumbs", armR: "relaxed" },
    dribbble: { face: "smile", top: "tee-red", pants: "jeans-light", shoe: "slides", armL: "peace", armR: "gun" },
    ai: { face: "smile", top: "tee-corporate", pants: "jeans-light", shoe: "slides", armL: "reach", armR: "reach" }
  };
  var saved = null, poseTimer = 0, poseWant = null;
  function target(pose, slot) {
    var name = slot === "shoeL" || slot === "shoeR" ? pose.shoe : pose[slot];
    return name ? SET[SLOTS[slot].set].indexOf(name) : saved[slot];
  }
  function dress(next) {
    // the top first: which gun arm to show depends on it
    ["top"].concat(Object.keys(SLOTS).filter(function (s) { return s !== "top"; })).forEach(function (s) {
      if (state[s] !== next[s]) set(s, next[s], reduce);
    });
  }
  // load a pose's pieces first, so nothing flashes empty
  var ready = {};
  // Preloaded images are kept, not thrown away: a dropped Image lets the
  // browser forget the file, and every swap would fetch it again.
  var held = [];
  function load(pose) {
    return Promise.all(Object.keys(SLOTS).map(function (s) {
      var name = s === "shoeL" || s === "shoeR" ? pose.shoe : pose[s];
      if (!name) return null;
      var k = gunCut(SLOTS[s].set + "-" + name, pose.top || SET.top[state.top]);
      if (!ready[k]) {
        var i = new Image(); i.src = src(k); held.push(i);
        ready[k] = (i.decode ? i.decode() : Promise.resolve()).catch(function () {});
      }
      return ready[k];
    }));
  }
  function poseOn(name) {
    if (spinning) return;
    clearTimeout(poseTimer);
    poseWant = name;
    var pose = POSES[name];
    load(pose).then(function () {
      if (poseWant !== name || spinning) return;
      if (!saved) saved = Object.assign({}, state);
      var next = {};
      Object.keys(SLOTS).forEach(function (s) { next[s] = target(pose, s); });
      dress(next);
    });
  }
  // a short grace period: gliding from one link to the next goes straight
  // to the next pose instead of flashing back to the outfit in between
  function poseOff() {
    poseWant = null;
    clearTimeout(poseTimer);
    poseTimer = setTimeout(function () {
      if (!saved || poseWant) return;
      var back = saved; saved = null;
      dress(back);
    }, 140);
  }
  // a tap on the doll or Shuffle keeps whatever he's wearing right now
  function commit() {
    clearTimeout(poseTimer);
    poseWant = null; saved = null;
  }
  function wirePoses() {
    var links = document.querySelectorAll(".cf-links a[href]");
    Array.prototype.forEach.call(links, function (a) {
      var h = a.getAttribute("href"), name =
        /^mailto:/.test(h) ? "email" : /linkedin\.com/.test(h) ? "linkedin" :
        /\/\/x\.com/.test(h) ? "x" : /dribbble\.com/.test(h) ? "dribbble" :
        /perplexity\.ai/.test(h) ? "ai" : null;
      if (!name) return;
      a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") poseOn(name); });
      a.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") poseOff(); });
      a.addEventListener("focus", function () { if (a.matches(":focus-visible")) poseOn(name); });
      // Opening the link in a new tab blurs the window too; keep the pose
      // while the pointer is still on the link.
      a.addEventListener("blur", function () { if (document.hasFocus()) poseOff(); });
    });
  }

  // Build only when the bottom of the page is close.
  var started = false;
  function start() { if (!started) { started = true; build(); } }
  if (!("IntersectionObserver" in window)) { start(); return; }
  var foot = document.querySelector(".creative-footer");
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
  }, { rootMargin: "800px 0px" });
  io.observe(foot);
})();

/* ----------------------------------------------------------------
   Tow plane: the CSS flies it. This draws the banner cloth once onto a
   canvas (with the page's own font), slices it into thin strips that
   ripple on the compositor, and pauses everything while the top of the
   page is scrolled out of view.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var tow = document.querySelector(".tow");
  if (!tow) return;
  // reduced motion: CSS hides the tow, so there is nothing to set up
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ripples = []; // Web Animations for the cloth; CSS play-state can't pause these
  var watchers = []; // everything to switch off once the plane is gone
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (es) {
      var off = !es[es.length - 1].isIntersecting;
      tow.classList.toggle("is-still", off);
      ripples.forEach(function (a) { if (off) a.pause(); else a.play(); });
    });
    seen.observe(tow);
    watchers.push(function () { seen.disconnect(); });
  }
  // The plane shares the Minimal/Creative switch's row: trim the band's
  // left edge at the switch so the plane seems to fly behind it.
  var sw = document.querySelector(".mode-toggle");
  function clipAtSwitch() {
    var t = tow.getBoundingClientRect(), r = sw.getBoundingClientRect();
    var k = t.width / (tow.clientWidth || 1); // big screens zoom the band
    tow.style.clipPath = "inset(0 0 0 " + Math.max(0, (r.right - t.left) / k + 10) + "px)";
  }
  if (sw) {
    clipAtSwitch();
    // Resizes and body class changes (mode switch, opening a folder) come in
    // bursts: measure once, in the next frame.
    var clipQ = 0;
    var queueClip = function () {
      if (!clipQ) clipQ = requestAnimationFrame(function () { clipQ = 0; clipAtSwitch(); });
    };
    window.addEventListener("resize", queueClip, { passive: true });
    // the switch moves when the mode changes (the columns differ in width)
    var modeWatch = new MutationObserver(queueClip);
    modeWatch.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    watchers.push(function () {
      window.removeEventListener("resize", queueClip);
      modeWatch.disconnect();
      cancelAnimationFrame(clipQ);
    });
  }
  tow.classList.add("is-clipped"); // CSS holds the flight until now
  // After its three passes the plane is gone for this visit: drop the
  // cloth ripples and hide the tow, so nothing up there runs any more.
  var fly = tow.querySelector(".tow-fly");
  // animationcancel: reduced motion switched on mid-visit hides the tow,
  // so animationend never comes; finish the same way.
  function landed(e) {
    if (e.target !== fly) return;
    ripples.forEach(function (a) { a.cancel(); });
    ripples = [];
    watchers.forEach(function (stop) { stop(); });
    watchers = [];
    tow.classList.add("is-done");
  }
  if (fly) {
    fly.addEventListener("animationend", landed);
    fly.addEventListener("animationcancel", landed);
  }
  var banner = tow.querySelector(".tow-banner");
  var text = banner && banner.textContent.trim();
  if (!text || !document.fonts) return;
  var FONT = '600 10.5px "Hanken Grotesk"';
  var root = document.documentElement;
  var darkMQ = window.matchMedia("(prefers-color-scheme: dark)");
  function isDark() {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : darkMQ.matches;
  }
  var strips = [], base = null, W = 0, H = 0, k = 1;
  // The cloth, drawn once per theme. In dark mode it is drawn a little
  // dimmer here (a CSS filter on the banner would flatten the strips and
  // show their seams). The swallowtail cut is part of the image too.
  function paint() {
    var dim = isDark() ? 0.86 : 1;
    var shade = function (r, g, b) { return "rgb(" + Math.round(r * dim) + "," + Math.round(g * dim) + "," + Math.round(b * dim) + ")"; };
    var cv = document.createElement("canvas");
    cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
    // It is read straight back by toDataURL, so keep it off the GPU: waiting
    // for the graphics process blocked the page for up to 0.9s at load.
    var g = cv.getContext("2d", { willReadFrequently: true });
    g.scale(k, k);
    var CUT = 8;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W - CUT, H / 2); g.lineTo(W, H); g.lineTo(0, H);
    g.closePath(); g.clip();
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, shade(251, 249, 244)); grad.addColorStop(1, shade(236, 231, 220));
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(0, 0, W, 1);
    g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, H - 1, W, 1);
    g.font = FONT; g.fillStyle = "#23222a"; g.textBaseline = "middle";
    g.fillText(text, 10, H / 2 + 0.5);
    var url = "url(" + cv.toDataURL("image/png") + ")";
    strips.forEach(function (st) { st.style.backgroundImage = url; });
    if (base) base.style.background = shade(243, 239, 230);
  }
  document.fonts.load(FONT).then(function () {
    if (tow.classList.contains("is-done")) return;
    W = banner.offsetWidth; H = banner.offsetHeight;
    if (!W || !H) return;
    var zoom = parseFloat(getComputedStyle(tow).zoom) || 1;
    k = Math.min(3, (window.devicePixelRatio || 1) * zoom);
    // Phones get wider strips and no moving shade: half the work for a
    // ripple that looks the same at that size.
    var small = window.innerWidth <= 600;
    var n = Math.max(8, Math.round(W / (small ? 20 : 12))), w = W / n;
    var cloth = document.createElement("span");
    cloth.className = "tow-cloth";
    // A flat cloth-coloured backing just inside the cloth: where two tilted
    // strips meet, their anti-aliased edges let a hair of whatever is
    // behind show through. With this behind them it is cloth, not the
    // (dark) page, so no seams.
    base = document.createElement("span");
    base.className = "tow-base";
    cloth.appendChild(base);
    // Each strip bobs and tilts with the wave's slope (a quarter cycle
    // apart), so neighbouring edges meet and the letters bend instead of
    // stepping. The wave runs from the pole to the tail and grows toward
    // the tail. Plain numbers, no CSS variables, so the compositor runs it.
    var PERIOD = 1150, LAG = 75;
    var off = tow.classList.contains("is-still");
    for (var i = 0; i < n; i++) {
      var f = i / n, amp = 0.25 + f * 0.85, tilt = -(0.96 + f * 2.88);
      var st = document.createElement("i");
      st.className = "tow-strip";
      st.style.cssText = "width:" + (w + 0.4) + "px;margin-right:-0.4px;" +
        "background-size:" + W + "px " + H + "px;background-position:" + (-i * w) + "px 0";
      var sh = document.createElement("b");
      st.appendChild(sh);
      cloth.appendChild(st);
      strips.push(st);
      var timing = { duration: PERIOD, iterations: Infinity, delay: -(n - i) * LAG, easing: "linear" };
      ripples.push(st.animate([
        { transform: "translateY(" + -amp + "px) skewY(0deg)" },
        { transform: "translateY(0px) skewY(" + tilt + "deg)" },
        { transform: "translateY(" + amp + "px) skewY(0deg)" },
        { transform: "translateY(0px) skewY(" + -tilt + "deg)" },
        { transform: "translateY(" + -amp + "px) skewY(0deg)" }
      ], timing));
      if (!small) ripples.push(sh.animate([{ opacity: 0 }, { opacity: 0.055 }, { opacity: 0 }], timing));
    }
    paint();
    if (off) ripples.forEach(function (a) { a.pause(); });
    banner.appendChild(cloth);
    banner.classList.add("is-cloth");
    // repaint the cloth when the theme flips, after the toggle's first
    // paint (the reveal disc still covers the page then). The site always
    // sets data-theme, so this one watcher covers OS changes too.
    var themeWatch = new MutationObserver(function () {
      requestAnimationFrame(function () { setTimeout(paint, 0); });
    });
    themeWatch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    if (tow.classList.contains("is-done")) themeWatch.disconnect();
    else watchers.push(function () { themeWatch.disconnect(); });
  });
})();

/* ----------------------------------------------------------------
   Minimal footer jeep (hidden in Creative): parked among the trees, it drives over to the
   sunflower (which nods hello), turns round and drives back, then
   waits and goes again: three rounds, then it rests until the footer
   scrolls out of view and back in. One transform animation per trip; the wheel
   flicker and bump are CSS, on only while it moves. Every step waits
   while the jeep is off screen or hidden (Creative mode), so nothing
   runs that nobody can see.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var jeep = document.querySelector(".jeep");
  var tree = document.querySelector(".tree-2");
  if (!jeep || !tree || !jeep.animate || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var flower = document.querySelector(".sunflower");
  var visible = false, wake = null, leave = null, trip = null, atTrees = false, D = 0, rounds = 0;
  new IntersectionObserver(function (es) {
    visible = es[es.length - 1].isIntersecting;
    if (trip) { if (visible) trip.play(); else trip.pause(); }
    if (visible && wake) { var w = wake; wake = null; w(); }
    if (!visible && leave) { var l = leave; leave = null; l(); }
  }).observe(jeep);
  function seen() {
    return visible ? Promise.resolve() : new Promise(function (r) { wake = r; });
  }
  function gone() {
    return visible ? new Promise(function (r) { leave = r; }) : Promise.resolve();
  }
  function wait(ms) {
    return new Promise(function (r) { setTimeout(r, ms); }).then(seen);
  }
  function place(x) { jeep.style.transform = "translateX(" + x + "px)"; }
  // Park it among the tree trunks: the distance from its stop by the
  // sunflower, in the jeep's own px (big and small screens zoom the
  // scene, so measure rather than hard-code). Kept in D, so a resize while
  // it waits also moves where the next drive starts. Skipped while hidden.
  function parkAtTrees() {
    if (!jeep.getClientRects().length) return 0;
    place(0);
    var a = jeep.getBoundingClientRect();
    place(100);
    var k = (jeep.getBoundingClientRect().left - a.left) / 100 || 1;
    var d = Math.max(0, (tree.getBoundingClientRect().right - a.left - a.width) / k + 8);
    place(d);
    atTrees = true;
    jeep.classList.add("is-ready");
    D = d;
    return d;
  }
  function drive(from, to) {
    atTrees = false;
    jeep.classList.add("is-driving");
    trip = jeep.animate(
      [{ transform: "translateX(" + from + "px)" }, { transform: "translateX(" + to + "px)" }],
      { duration: 5200, easing: "cubic-bezier(0.45, 0, 0.4, 1)", fill: "forwards" }
    );
    if (!visible) trip.pause();
    return trip.finished.then(function () {
      place(to); // hand the end position to the style, then drop the animation
      trip.cancel();
      trip = null;
      jeep.classList.remove("is-driving");
    });
  }
  function nod() {
    if (!flower) return;
    flower.classList.add("is-nod");
    setTimeout(function () { flower.classList.remove("is-nod"); }, 1000);
  }
  function loop() {
    seen()
      .then(function () { parkAtTrees(); return wait(2500); })
      .then(function () { return drive(D, 0); })
      .then(function () { nod(); return wait(1600); })
      .then(function () { jeep.classList.add("is-right"); return wait(500); })
      .then(function () { return drive(0, D); })
      .then(function () { return wait(600); })
      .then(function () {
        jeep.classList.remove("is-right");
        if (++rounds % 3) loop();
        else gone().then(loop); // rest; seen() in loop waits for the comeback
      })
      .catch(function () { // never let one bad step end the show
        if (trip) { trip.cancel(); trip = null; }
        jeep.classList.remove("is-driving", "is-right");
        setTimeout(loop, 1000);
      });
  }
  // park straight away, so it's already there when the footer scrolls in,
  // and re-park on resize (the trees move at the 900px breakpoint)
  parkAtTrees();
  var queued = false;
  window.addEventListener("resize", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      if (atTrees && !trip) parkAtTrees();
    });
  }, { passive: true });
  loop();
})();
