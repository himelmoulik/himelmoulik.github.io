/* News & Events: one long row. The last visible event is always cut by the edge of the screen, so that everybody sees that the row goes on.
   It moves with the two arrows below the middle, by holding and pulling it with the mouse, with the arrow keys, a touch pad or a finger. */
(function () {
  var box = document.getElementById('row'), all = [].slice.call(box.children), a = document.getElementById('prev'), b = document.getElementById('older'), bar = document.getElementById('bar'), GAP = 28;
  function need(li) { return +li.dataset.w; }
  function tune() {      // makes all events a little larger or smaller until the edge of the screen cuts one near its middle
    var W = box.clientWidth, pad = parseFloat(getComputedStyle(box).paddingLeft), best = 1, bad = 9;
    if (W < 620) { all.forEach(function (li) { li.style.width = (li.classList.contains('end') ? 150 : W * .76) + 'px'; li.style.setProperty('--k', Math.min(1, W * .76 / need(li)).toFixed(3)); }); return state(); }
    for (var k = .88; k < 1.13; k += .01) { var x = pad, cut = 1; for (var i = 0; i < all.length; i++) { var w = need(all[i]) * k; if (x + w > W) { cut = (W - x) / w; break; } x += w + GAP; } var e = Math.max(0, Math.abs(cut - .5) - .12) * 6 + Math.abs(k - 1); if (e < bad) { bad = e; best = k; } }
    all.forEach(function (li) { li.style.width = (need(li) * best).toFixed(1) + 'px'; li.style.setProperty('--k', best.toFixed(3)); }); state();
  }
  function state() { var m = box.scrollWidth - box.clientWidth, p = m > 0 ? box.scrollLeft / m : 0, w = Math.max(.16, box.clientWidth / box.scrollWidth); a.disabled = box.scrollLeft < 4; b.disabled = box.scrollLeft > m - 4; bar.style.width = w * 100 + '%'; bar.style.left = p * (1 - w) * 100 + '%'; }
  var run = 0; function slide(to) { var from = box.scrollLeft, t0 = 0, me = ++run; requestAnimationFrame(function step(t) { if (me !== run) return; t0 = t0 || t; var u = Math.min(1, (t - t0) / 520); box.scrollLeft = from + (to - from) * (1 - Math.pow(1 - u, 3)); if (u < 1) requestAnimationFrame(step); }); setTimeout(function () { if (me === run) box.scrollLeft = to; }, 640); }      // half a second, soft
  ['wheel', 'touchstart', 'pointerdown'].forEach(function (n) { box.addEventListener(n, function () { run++; }, { passive: true }); });
  var g = null; box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; g = { x: e.clientX, s: box.scrollLeft, v: 0, l: e.clientX, t: e.timeStamp, far: false }; });      // hold and pull
  addEventListener('pointermove', function (e) { if (!g) return; var d = e.clientX - g.x; if (!g.far && Math.abs(d) > 5) { g.far = true; box.classList.add('held'); } if (!g.far) return; box.scrollLeft = g.s - d; var q = Math.max(1, e.timeStamp - g.t); g.v = .7 * (e.clientX - g.l) / q + .3 * g.v; g.l = e.clientX; g.t = e.timeStamp; });
  function drop(e) { if (!g) return; var o = g; g = null; setTimeout(function () { box.classList.remove('held'); }, 0); if (o.far && e.timeStamp - o.t < 90 && Math.abs(o.v) > .25) slide(Math.max(0, Math.min(box.scrollWidth - box.clientWidth, box.scrollLeft - Math.max(-1.6, Math.min(1.6, o.v)) * 230))); }      // a quick pull rolls on a little
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); box.addEventListener('dragstart', function (e) { e.preventDefault(); });
  function go(d) {      // to the next event that is not whole yet
    var pad = parseFloat(getComputedStyle(box).paddingLeft), x = box.scrollLeft, W = box.clientWidth, L = all.map(function (li) { return li.offsetLeft - pad; }), to;
    if (d > 0) { var i = all.findIndex(function (li) { return li.offsetLeft + li.offsetWidth > x + W + 2; }); to = i < 0 ? box.scrollWidth : L[i]; if (to < x + 60) to = L[Math.min(all.length - 1, i + 1)]; }
    else { var y = Math.max(0, x - (W - 2 * pad) * .8); to = L.filter(function (l) { return l <= y + 4; }).pop() || 0; }
    slide(Math.max(0, Math.min(to, box.scrollWidth - W)));
  }
  a.onclick = function () { go(-1); }; b.onclick = function () { go(1); };
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  box.addEventListener('scroll', state, { passive: true }); var w = 0; new ResizeObserver(function () { if (box.clientWidth !== w) { w = box.clientWidth; tune(); } }).observe(box); tune();
})();
