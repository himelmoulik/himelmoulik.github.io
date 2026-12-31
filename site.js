/* the light animation when a page opens: the parts that are on the first screen rise into their places one after the other (class "up", style.css).  Nothing moves while one scrolls */
(function () {
  ['.hero .who,.hero .big,.hero .role,.hero .links', '.pic', '.ints h2', '.ints li', '.hi', '.head .title,.cvhead .title', '.cvhead .links', '.row > li', '.steps', '.sheet', '.words', '.onward'].forEach(function (q) {
    [].forEach.call(document.querySelectorAll(q), function (e, i) { var r = e.getBoundingClientRect(); if (r.top > innerHeight * .98 || r.left > innerWidth) return; e.style.setProperty('--n', Math.min(8, i + (e.matches('.ints li,.pic,.cvhead .links') ? 2 : e.matches('.hi,.steps') ? 5 : 0))); e.classList.add('up'); }); });
  // Home: the small glowing arrow leads down to "About me"; it disappears as soon as one scrolls
  var down = document.querySelector('.down'); if (down) {
    var seen = function () { down.classList.toggle('gone', scrollY > 24); }; addEventListener('scroll', seen, { passive: true }); seen();
    down.addEventListener('click', function (e) { e.preventDefault(); var from = scrollY, way = document.getElementById('about').getBoundingClientRect().top, t0 = 0; requestAnimationFrame(function step(t) { t0 = t0 || t; var u = Math.min(1, (t - t0) / 750); scrollTo({ top: from + way * (u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2), behavior: 'instant' }); if (u < 1) requestAnimationFrame(step); }); });
  }
  // the red line in the menu goes to the clicked page at once
  document.querySelectorAll('.bar nav a').forEach(function (a) { a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; var o = document.querySelector('.bar nav .on'), i = o && o.querySelector('i'); if (!i || o === a) return; o.classList.remove('on'); a.classList.add('on'); a.append(i); }); });
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });      // back with the browser's arrow: the line must stand under the right page again
  // when a part has arrived, the animation is taken off again, so that other scripts can move it freely
  document.addEventListener('animationend', function (e) { if (e.animationName === 'rise') e.target.classList.remove('up'); });
})();
