/* News & Events: two rows of events (three on an upright tablet, one on a telephone held sideways), newest first, read downwards and then to the right.
   They fill the first screen together with the two arrows; the column at the edge of the screen is always cut, so that everybody sees that it goes on.
   The rows move with the arrows, by holding and pulling them with the mouse, with the arrow keys, a touch pad or a finger. */
(function () {
  var box = document.getElementById('row'), all = [].slice.call(box.children), a = document.getElementById('prev'), b = document.getElementById('older'), bar = document.getElementById('bar');
  var first = box.parentNode, set = function (n, v) { box.style.setProperty(n, v); }, mid = function (a, b, x) { return Math.max(a, Math.min(b, x)); };
  function tune() {      // the cards get all the height that is left on the first screen ("More news" starts below it) and the shape of a photo, 3 to 2; then they are made a little wider or narrower until the edge of the screen cuts a column near its middle
    var W = box.clientWidth, H = innerHeight, S = getComputedStyle(box), pad = parseFloat(S.paddingLeft), rows = H < 501 ? 1 : H > 999 && W < 1101 ? 3 : 2, old = first.style.minHeight; first.style.minHeight = '0'; set('--rows', rows); box.classList.toggle('low', rows === 1);
    var gap = parseFloat(getComputedStyle(box).columnGap), h = mid(165, 430, (H - first.getBoundingClientRect().top - scrollY - (first.offsetHeight - box.offsetHeight) - (rows - 1) * gap) / rows); first.style.minHeight = old;
    var col = Math.min(h * 1.46, W * (W < 641 ? .80 : .62)), v = (W - pad + gap) / (col + gap), n = Math.floor(v), f = v - n; if (W > 640) { v = f < .15 ? n - .35 : f < .34 ? n + .34 : f > .66 ? n + .66 : v; col = (W - pad + gap) / v - gap; }
    set('--h', h.toFixed(1) + 'px'); set('--col', col.toFixed(1) + 'px'); set('--f', mid(15.5, 25, Math.min(col * .049, h * .073)).toFixed(2) + 'px'); state();
  }
  function state() { if (box.scrollLeft > 60) b.classList.add('used'); var m = box.scrollWidth - box.clientWidth, p = m > 0 ? box.scrollLeft / m : 0, w = Math.max(.16, box.clientWidth / box.scrollWidth); a.disabled = box.scrollLeft < 4; b.disabled = box.scrollLeft > m - 4; bar.style.width = w * 100 + '%'; bar.style.left = p * (1 - w) * 100 + '%'; }
  var run = 0; function slide(to) { var from = box.scrollLeft, t0 = 0, me = ++run; requestAnimationFrame(function step(t) { if (me !== run) return; t0 = t0 || t; var u = Math.min(1, (t - t0) / 520); box.scrollLeft = from + (to - from) * (1 - Math.pow(1 - u, 3)); if (u < 1) requestAnimationFrame(step); }); setTimeout(function () { if (me === run) box.scrollLeft = to; }, 640); }      // half a second, soft
  ['wheel', 'touchstart', 'pointerdown'].forEach(function (n) { box.addEventListener(n, function () { run++; }, { passive: true }); });
  var g = null; box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; g = { x: e.clientX, s: box.scrollLeft, v: 0, l: e.clientX, t: e.timeStamp, far: false }; });      // hold and pull
  addEventListener('pointermove', function (e) { if (!g) return; var d = e.clientX - g.x; if (!g.far && Math.abs(d) > 5) { g.far = true; box.classList.add('held'); } if (!g.far) return; box.scrollLeft = g.s - d; var q = Math.max(1, e.timeStamp - g.t); g.v = .7 * (e.clientX - g.l) / q + .3 * g.v; g.l = e.clientX; g.t = e.timeStamp; });
  function drop(e) { if (!g) return; var o = g; g = null; setTimeout(function () { box.classList.remove('held'); }, 0); if (o.far && e.timeStamp - o.t < 90 && Math.abs(o.v) > .25) slide(Math.max(0, Math.min(box.scrollWidth - box.clientWidth, box.scrollLeft - Math.max(-1.6, Math.min(1.6, o.v)) * 230))); }      // a quick pull rolls on a little
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); box.addEventListener('dragstart', function (e) { e.preventDefault(); });
  function go(d) {      // to the next event that is not whole yet
    var pad = parseFloat(getComputedStyle(box).paddingLeft), x = box.scrollLeft, W = box.clientWidth, L = all.map(function (li) { return li.offsetLeft - pad; }).filter(function (l, i, a) { return !i || l > a[i - 1] + 2; }), w = all[0].offsetWidth, to;
    if (d > 0) { var i = L.findIndex(function (l) { return l + pad + w > x + W + 2; }); to = i < 0 ? box.scrollWidth : L[i]; if (to < x + 60) to = L[Math.min(L.length - 1, i + 1)]; if (box.scrollWidth - W - to < 90) to = box.scrollWidth; }
    else { var y = Math.max(0, x - (W - 2 * pad) * .8); to = L.filter(function (l) { return l <= y + 4; }).pop() || 0; }
    slide(Math.max(0, Math.min(to, box.scrollWidth - W)));
  }
  a.onclick = function () { go(-1); }; b.onclick = function () { go(1); };
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  box.addEventListener('scroll', state, { passive: true }); var w = 0, hh = 0; function again() { if (box.clientWidth !== w || Math.abs(innerHeight - hh) > 130 || (innerWidth > 1100 && innerHeight !== hh)) { w = box.clientWidth; hh = innerHeight; tune(); } }      // a telephone hides its address line while one scrolls: that alone changes nothing
  new ResizeObserver(again).observe(box); addEventListener('resize', again); again(); if (document.fonts) document.fonts.ready.then(tune);
})();
