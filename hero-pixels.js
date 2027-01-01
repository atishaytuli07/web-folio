/* The pixels behind a case study's hero answer the pointer: they light up
   under it and fade out behind it, on the same 4px grid as the halftone in
   styles/case-study.css. Nothing runs once the pointer has left. */
(function () {
  "use strict";
  var tile = document.querySelector(".cw-hero .cw-show, .cs-stage");
  if (!tile || !window.matchMedia) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var CELL = 4;
  var TEX_W = 920; // drift.png as the stylesheet sizes it
  var TEX_H = 520;
  var REACH = 21; // cells
  var SOFT = 0.34; // how gradually a pixel comes up, of a full glow
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  var canvas = document.createElement("canvas");
  canvas.className = "cw-px";
  canvas.setAttribute("aria-hidden", "true");
  var ctx = canvas.getContext("2d");
  if (!ctx) return;
  tile.insertBefore(canvas, tile.firstChild);

  var cols, rows, left, top, heat, picture, colour;
  var rings = [];
  var frame = 0;
  var before = 0;
  var aim = null; // where the pointer is
  var spot = null; // where the glow is, a little behind it
  var power = 0;

  function size() {
    var w = tile.clientWidth;
    var h = tile.clientHeight;
    // The halftone is centred, so its first whole cell starts off the edge.
    left = (((w - TEX_W) / 2) % CELL) - CELL;
    top = (((h - TEX_H) / 2) % CELL) - CELL;
    cols = Math.ceil((w - left) / CELL);
    rows = Math.ceil((h - top) / CELL);
    canvas.width = cols;
    canvas.height = rows;
    canvas.style.cssText =
      "left:" + left + "px;top:" + top + "px;width:" + cols * CELL + "px;height:" + rows * CELL + "px";
    heat = new Float32Array(cols * rows);
    picture = ctx.createImageData(cols, rows);
  }

  // The colour is the stylesheet's, so light and dark each have their own.
  function readColour() {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(canvas).color;
    ctx.fillRect(0, 0, 1, 1);
    colour = ctx.getImageData(0, 0, 1, 1).data;
  }

  function light(x, y, reach, strength) {
    var x0 = Math.max(0, Math.floor(x - reach));
    var x1 = Math.min(cols - 1, Math.ceil(x + reach));
    var y0 = Math.max(0, Math.floor(y - reach));
    var y1 = Math.min(rows - 1, Math.ceil(y + reach));
    for (var j = y0; j <= y1; j++)
      for (var i = x0; i <= x1; i++) {
        var far = Math.hypot(i - x, j - y) / reach;
        if (far >= 1) continue;
        var glow = strength * (1 - far) * (1 - far) * (1 + 2 * far);
        var at = j * cols + i;
        if (glow > heat[at]) heat[at] = glow;
      }
  }

  function ring(r) {
    var band = 10;
    for (var j = 0; j < rows; j++)
      for (var i = 0; i < cols; i++) {
        var off = Math.abs(Math.hypot(i - r.x, j - r.y) - r.at) / band;
        if (off >= 1) continue;
        var glow = r.strength * (1 - off * off) * (1 - off * off);
        var at = j * cols + i;
        if (glow > heat[at]) heat[at] = glow;
      }
  }

  function draw(now) {
    var dt = Math.min(50, now - before || 16);
    before = now;
    var keep = Math.pow(0.5, dt / 300);
    var px = picture.data;
    var lit = false;
    for (var k = 0; k < heat.length; k++) heat[k] *= keep;
    power += ((aim ? 1 : 0) - power) * (1 - Math.exp(-dt / 140));
    if (aim) {
      var ease = 1 - Math.exp(-dt / 85);
      var dx = (aim.x - spot.x) * ease;
      var dy = (aim.y - spot.y) * ease;
      // A fast move leaves no gaps in the trail.
      var steps = Math.min(10, Math.ceil(Math.hypot(dx, dy) / 4)) || 1;
      for (var s = 1; s <= steps; s++)
        light(spot.x + (dx * s) / steps, spot.y + (dy * s) / steps, REACH, power);
      spot.x += dx;
      spot.y += dy;
    }
    rings = rings.filter(function (r) {
      r.at += dt * 0.07;
      r.strength *= Math.pow(0.5, dt / 520);
      if (r.strength < 0.06) return false;
      ring(r);
      return true;
    });
    for (var j = 0, n = 0; j < rows; j++)
      for (var i = 0; i < cols; i++, n++) {
        var from = 0.06 + (BAYER[(j & 3) * 4 + (i & 3)] / 16) * (0.94 - SOFT);
        var up = Math.max(0, Math.min(1, (heat[n] - from) / SOFT));
        var p = n * 4;
        px[p] = colour[0];
        px[p + 1] = colour[1];
        px[p + 2] = colour[2];
        px[p + 3] = colour[3] * up * up * (3 - 2 * up);
        if (heat[n] > 0.05) lit = true;
      }
    ctx.putImageData(picture, 0, 0);
    frame = lit || rings.length ? requestAnimationFrame(draw) : 0;
  }

  function start() {
    if (frame) return;
    readColour();
    before = 0;
    frame = requestAnimationFrame(draw);
  }

  function cell(e) {
    var box = tile.getBoundingClientRect();
    return { x: (e.clientX - box.left - left) / CELL, y: (e.clientY - box.top - top) / CELL };
  }

  tile.addEventListener("pointermove", function (e) {
    aim = cell(e);
    if (!spot) spot = { x: aim.x, y: aim.y };
    start();
  });
  // A finger that starts to scroll ends in pointercancel, not pointerleave.
  ["pointerleave", "pointercancel"].forEach(function (name) {
    tile.addEventListener(name, function () {
      aim = spot = null;
      power = 0;
    });
  });
  tile.addEventListener("pointerdown", function (e) {
    var at = cell(e);
    rings.push({ x: at.x, y: at.y, at: 0, strength: 1 });
    if (rings.length > 3) rings.shift();
    start();
  });

  size();
  if (window.ResizeObserver)
    new ResizeObserver(function () {
      if (tile.clientWidth !== canvas.clientWidth) size();
    }).observe(tile);
})();
