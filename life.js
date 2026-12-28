/* Academic Journey: the small life around the two buildings (students, a survey, dogs, cats, squirrels, birds, the moving door).
   Everything follows the clock, so it never stops and goes on while a model is being turned or looked at closely.
   People are plain white and all alike: no colours of skin, hair or clothes.  Sizes are true: 1 metre = M. */
window.LIFE = function (buet, uconn) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
  const clamp = (a, b, x) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(0, 1, x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, turnTo = (a, b, k) => a + Math.atan2(sin(b - a), cos(b - a)) * k;
  const M = .209, P = .355;                                                   // one metre; the height of a person (1.70 m)
  const WHITE = '#fbf8f2', SOFT = '#e4dfd5', WOOD = '#a08a6b', STEEL = '#4b5a60', DARK = '#4a443c', CAP = '#cbbfab';
  const skin = () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#fff8ee', emissiveIntensity: .16 }), mat = skin(), plain = new THREE.MeshLambertMaterial({ vertexColors: true });
  const shade = new THREE.MeshBasicMaterial({ color: '#4a4338', transparent: true, opacity: .30, depthWrite: false });

  /* ---------- making things ---------- */
  // many coloured pieces -> one: [geometry, colour, x, y, z, rx, ry, rz, sx, sy, sz]
  function join(L) {
    const A = [], N = [], K = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [g, col, x = 0, y = 0, z = 0, a = 0, b = 0, d = 0, sx = 1, sy = sx, sz = sx] of L) {
      const t = g.index ? g.toNonIndexed() : g.clone(); t.applyMatrix4(m.compose(V(x, y, z), q.setFromEuler(e.set(a, b, d)), V(sx, sy, sz)));
      c.set(col); A.push(...t.attributes.position.array); N.push(...t.attributes.normal.array); for (let i = 0; i < t.attributes.position.count; i++) K.push(c.r, c.g, c.b);
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return o;
  }
  const S = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), X = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 11), Cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
  // a bent, tapering tube through points (tails)
  function tube(pts, r0, r1, n = 16) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, 1, 10), c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), a = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), t = i / n, r = typeof r0 === 'function' ? r0(t) : mix(r0, r1, t); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; a.setXYZ(k, o.x + (a.getX(k) - o.x) * r, o.y + (a.getY(k) - o.y) * r, o.z + (a.getZ(k) - o.z) * r); } } g.computeVertexNormals(); return g; }
  const GEO = {}, same = (key, L, p, m) => { const o = new THREE.Mesh(GEO[key] ||= join(L()), m); p.add(o); return o; };      // the same shape is made only once and shared
  const mesh = (L, p, m = mat) => { const o = new THREE.Mesh(join(L), m); p.add(o); return o; }, group = p => { const g = new THREE.Group(); p.add(g); return g; };
  [buet, uconn].forEach(i => { i.userData.life = group(i); });

  // shadows lie on the ground, away from the sun, also while the model turns
  let turn = 0, wind = 0; const SUN = Math.atan2(20, 8), oval = new THREE.CircleGeometry(.5, 24); oval.rotateX(-PI / 2); oval.translate(.44, 0, 0);
  function shadow(isl, long, wide) { const m = new THREE.Mesh(oval, shade.clone()); m.scale.set(long, 1, wide); isl.userData.life.add(m); return (x, y, z, on = 1) => { m.visible = on > .02; m.material.opacity = .30 * on; m.position.set(x, y + .012, z); m.rotation.y = SUN - turn; }; }

  /* ---------- ways ----------
     L: points [x, y, z] and between them {wait: s} stands still, {v: 2} from here on twice as fast, {gone: s, to: [x, y, z], fade: 1} leaves the picture and comes back at another place (fade: at the end of the street; without fade: through a door)
     T: seconds for one round; the speed is worked out from it, so the walkers of one campus keep their distances for ever */
  const TB = 88, TU = 80, OFF = { b: [0, .142, .7841, .0682, 0, .0341, .4489, .3636, 0], u: [0, .4188, .0625, .8875, .6625, .9, .6, 0, .2437, .9563, .2125] };
  const WAYS = [], NAMES = {};
  function way(L, T) {
    let rest = 0, w = 0, p = null, k = 1; for (const e of L) if (Array.isArray(e)) { if (p) w += hyp(e[0] - p[0], e[1] - p[1], e[2] - p[2]) / k; p = e; } else if (e.v) k = e.v; else { rest += e.wait || e.gone; if (e.to) p = e.to; }
    const v = w / (T - rest), Q = [], C = [{ s0: 0, seg: [], f0: 0 }]; let t = 0, s = 0, last = null; k = 1;
    for (const e of L) {
      const ch = C[C.length - 1];
      if (Array.isArray(e)) { if (last) { const l = hyp(e[0] - last[0], e[1] - last[1], e[2] - last[2]), d = l / (v * k); if (d > 0) { const q = { t, d, s, l, a: last, b: e, c: ch, k }; Q.push(q); ch.seg.push(q); t += d; s += l; } } last = e; }
      else if (e.v) k = e.v;
      else { const d = e.wait || e.gone; Q.push({ t, d, s, l: 0, a: last, b: last, c: ch, k: 0, gone: !!e.gone }); t += d; if (e.gone) { ch.s1 = s; ch.f1 = e.fade || 0; C.push({ s0: s, seg: [], f0: e.fade || 0 }); if (e.to) last = e.to; } }
    }
    Q.forEach((q, i) => { const a = Q[i - 1], b = Q[i + 1]; if (q.l) { q.e0 = a && !a.l && !a.gone; q.e1 = b && !b.l && !b.gone; } });      // starts and stops softly
    const go = (q, x) => { if (!q.l) return 0; const d = q.d, r = Math.min(.7, d * .4), a = q.e0 ? r : 0, b = q.e1 ? r : 0, v = 1 / (d - (a + b) / 2); return a && x < a ? v * x * x / a / 2 : b && x > d - b ? 1 - v * (d - x) * (d - x) / b / 2 : v * (x - a / 2); };
    const closed = !L.some(e => e.gone);      // a round without a door or an end of the street: always visible, also where it begins
    const z = C[C.length - 1]; z.s1 = s; z.f1 = 0; if (!z.seg.length) { C[0].f0 = z.f0; }
    const at = (u, c) => { if (!c) c = C.find(h => u >= h.s0 && u <= h.s1 && h.seg.length) || C[0]; u = clamp(c.s0, c.s1, u); let q = c.seg[0]; for (const n of c.seg) if (n.s <= u) q = n; const g = q.l ? (u - q.s) / q.l : 0; return [0, 1, 2].map(i => mix(q.a[i], q.b[i], g)); };
    const o = { T, len: s, v, at, chains: C, rests: Q.filter(q => !q.l && !q.gone), get(x) { x = ((x % T) + T) % T; let q = Q[0]; for (const n of Q) if (n.t <= x) q = n; const c = q.c, u = q.s + q.l * clamp(0, 1, go(q, x - q.t)), h = .10, a = at(u - h, c), b = at(u + h, c), i = u - c.s0, j = c.s1 - u, F = .42, D = .09;
      return { p: at(u, c), u, c, at: q, gone: !!q.gone, rest: !q.l, k: q.k, since: x - q.t, left: q.t + q.d - x, dir: Math.atan2(b[0] - a[0], b[2] - a[2]), a: q.gone ? 0 : closed ? 1 : Math.min(ease(i / (c.f0 ? F : D)), ease(j / (c.f1 ? F : D))), door: c.f0 ? (c.f1 ? 9 : j) : c.f1 ? i : Math.min(i, j) }; } };
    WAYS.push(o); return o;
  }

  /* ---------- people ----------
     one person, 1 high: a round head, a soft body, arms and legs.  bag, file, laptop = 1; sit = 'bench' or 'ground' */
  const J = [], run = (isl, f) => J.push([isl, f]);
  function person(isl, o = {}, long = .30) {
    const g = group(isl.userData.life), m = o.solid ? mat : skin(), low = o.sit === 'ground', dy = low ? -.36 : o.sit ? -.16 : 0, w = WHITE;
    const make = () => {
    const T = [[Cap(.12, .19), w, 0, .585, 0, 0, 0, 0, 1, 1, .84], [Cy(.045, .055, .08), w, 0, .75, 0]];
      if (o.bag) T.push([Cap(.09, .10), SOFT, 0, .60, -.155, 0, 0, 0, 1.05, 1, .72], [Cap(.055, .05), SOFT, 0, .545, -.215, 0, 0, 0, 1.1, .8, .5], [X(.022, .22, .012), SOFT, -.075, .63, .092, -.08], [X(.022, .22, .012), SOFT, .075, .63, .092, -.08]);
      if (o.file) T.push([X(.18, .22, .03), SOFT, -.02, .60, .150, -.12, 0, .06], [X(.16, .20, .01), '#f7f4ec', -.02, .605, .168, -.12, 0, .06], [Cap(.034, .15), w, -.128, .60, .09, 1.15, 0, .25], [Cap(.034, .15), w, .118, .56, .09, 1.25, 0, -.3]);
      if (low) [-1, 1].forEach(s => T.push([Cap(.052, .20), w, s * .125, .435, .13, 1.45, s * .75, 0], [Cap(.047, .18), w, s * .02, .415, .235, 1.5708, 0, s * 1.25]));
      else if (o.sit) [-1, 1].forEach(s => T.push([Cap(.052, .17), w, s * .068, .42, .11, 1.5708], [Cap(.046, .20), w, s * .068, .26, .235], [Cap(.032, .06), w, s * .068, .165, .262, 1.5708]));
      if (o.note) T.push([X(.20, .012, .26), SOFT, 0, .520, .225, .30], [X(.18, .004, .24), '#fffdf8', 0, .5285, .2235, .30], [Cy(.005, .005, .11, 6), DARK, .055, .560, .215, .5, 0, -.4], [Cap(.032, .15), w, -.118, .57, .11, 1.05, .25, 0], [Cap(.032, .15), w, .118, .57, .11, 1.05, -.25, 0]);
      if (o.laptop) T.push([X(.27, .012, .18), '#8b9498', 0, .515, .215], [X(.27, .19, .012), '#5b686e', 0, .605, .327, .28], [X(.245, .165, .003), '#dfe7ea', 0, .606, .3195, .28], [X(.235, .002, .10), '#6c777c', 0, .5225, .225], [S(.012, 10, 8), '#9aa6ab', 0, .612, .335], [Cap(.032, .15), w, -.118, .57, .11, 1.05, .25, 0], [Cap(.032, .15), w, .118, .57, .11, 1.05, -.25, 0]);
      return T; };
    const top = group(g), body = same('body' + [!!o.bag, !!o.file, o.sit, !!o.laptop, !!o.note], make, top, m), h = same('head' + !!o.cap, () => [[S(.142, 20, 14), w, 0, .125, 0], ...(o.cap ? [[new THREE.SphereGeometry(.150, 22, 10, 0, 6.2832, 0, 1.32), CAP, 0, .128, -.004], [S(.085, 16, 8), CAP, 0, .160, .135, .10, 0, 0, 1.05, .13, 1.05], [S(.016, 8, 6), CAP, 0, .278, -.004]] : [])], top, m); body.position.y = dy; h.position.y = .765 + dy;
    const arm = s => { const a = same('arm', () => [[Cap(.036, .20), w, 0, -.125, 0], [S(.039, 12, 9), w, 0, -.255, .004]], top, m); a.position.set(s * .15, .715 + dy, 0); return a; }, leg = s => { const a = same('thigh', () => [[Cap(.055, .10), w, 0, -.095, 0], [S(.050, 14, 10), w, 0, -.19, 0]], g, m); a.position.set(s * .062, .40, 0); const k = same('shin', () => [[Cap(.046, .10), w, 0, -.092, 0], [Cap(.036, .07), w, 0, -.166, .034, 1.5708]], a, m); k.position.y = -.19; a.knee = k; return a; };
    const p = { g, top, body, h, A: o.file || o.laptop || o.note ? [] : [arm(-1), arm(1)], F: o.sit ? [] : [leg(-1), leg(1)], dy, m, dir: undefined, sun: shadow(isl, long, .115) };
    g.scale.setScalar(o.s || P); g.userData.who = 'person'; return p;
  }
  const fade = (p, a) => { p.g.visible = a > .01; p.m.transparent = a < .995; p.m.opacity = a; };
  // one step: the legs swing in turn, the knee of the leg that comes forward bends, the hip sinks a little so that the foot stays on the ground;  STEP: how far the clock of the legs runs for one unit of way, so that the feet do not slide
  const STEP = 22; function stride(p, d, k) {
    const f = sin(d) * .56 * k, low = .38 * (cos(f) - 1); [f, -f].forEach((a, i) => { const l = p.F[i]; if (!l) return; l.rotation.x = -a; l.position.y = .40 + low; l.knee.rotation.x = Math.pow(Math.max(0, cos(d + i * PI)), 1.3) * .85 * k; });
    if (p.A[0]) { p.A[0].rotation.set(f * .85, 0, 0); p.A[1].rotation.set(-f * .85, 0, 0); } p.top.position.set(0, low, 0); p.top.rotation.x = .04 * k; }
  // bends down from the hip; the knees fold as in a real crouch.  k = 0 changes nothing
  function bend(p, k, A = 1.02, Dn = .13) { if (k <= 0) return; const a = A * k, d = Dn * k, H = .40, q = sin(a), c = cos(a), g = Math.acos(clamp(0, 1, (.38 - d) / .38)); p.top.rotation.x = a; p.top.position.set(0, H - d - H * c, -H * q); p.F.forEach(f => { f.position.y = .40 - d; f.rotation.x = -g; f.knee.rotation.x = 2 * g; }); }
  const talk = (p, q) => { const on = Math.max(0, sin(q * .55)), w = sin(q * 3.1); p.h.rotation.set(.05 + sin(q * 2.3) * .07 * on, sin(q * .8) * .26, 0); if (p.A[0]) { p.A[0].rotation.set(-.25 - on * (.75 + .3 * w), 0, .10); p.A[1].rotation.set(-.2 - Math.max(0, sin(q * .55 + 2)) * .7, 0, -.10); } };

  const BIRDS = [], walkers = { b: [], u: [] }, MOVERS = { b: [], u: [] };      // MOVERS: t -> places of everybody who moves on the ground; the birds keep away from them
  const mover = (isl, W, off) => MOVERS[isl === buet ? 'b' : 'u'].push(t => { const w = W.get(t + off); return w.a > .1 ? w.p : null; });
  let PAIR = 0; const pair = (isl, a, b, W, off) => { PAIR++; walker(isl, { ...a, side: .068, pair: PAIR }, W, off); walker(isl, { ...b, side: -.068, pair: PAIR, quiet: 1 }, W, off); };      // two friends side by side
  function walker(isl, o, W, off) { const p = person(isl, o), key = isl === buet ? 'b' : 'u', sd = o.side || 0; p.g.userData.pair = o.pair; if (!o.quiet) { walkers[key].push([W, off]); mover(isl, W, off); } run(isl, t => { const w = W.get(t + off); fade(p, w.a); if (w.a <= .01) return p.sun(0, 0, 0, 0); if (!w.rest || p.dir === undefined) p.dir = w.dir; { const x = w.p[0] + cos(p.dir) * sd, z = w.p[2] - sin(p.dir) * sd; p.g.position.set(x, w.p[1], z); p.g.rotation.y = p.dir; p.sun(x, w.p[1], z, w.a); } stride(p, w.u * STEP + sd * 12, w.rest ? 0 : 1); if (sd) p.h.rotation.y = -Math.sign(sd) * (.25 + .3 * Math.max(0, sin(t * .7 + sd * 20)));
    if (o.pet) { const k = w.rest ? ease((w.since - .3) / 1) * ease((w.left - .1) / 1) : 0; if (k) p.g.rotation.y = turnTo(w.dir, Math.atan2(o.pet[0] - w.p[0], o.pet[1] - w.p[2]), k); bend(p, k, .82, .23); p.h.rotation.set(-.12 * k, 0, sin(t * 1.3) * .08 * k); if (k) { p.A[0].rotation.set(mix(p.A[0].rotation.x, -1.0 + sin(t * 4.2) * .20, k), 0, .05 * k); p.A[1].rotation.set(mix(p.A[1].rotation.x, -.55, k), 0, -.1 * k); } } }); }
  function talker(isl, o, x, y, z, face, n) { const p = person(isl, o); p.g.position.set(x, y, z); run(isl, t => { const q = t * .9 + n * 2.1; p.sun(x, y, z, o.sit ? 0 : 1); p.g.rotation.y = face + (o.sit ? 0 : sin(q * .5) * .06); talk(p, q); if (o.look) p.h.rotation.y = o.look + sin(q * .8) * .2; }); }
  // o.cat = [way, offset, rest]: looks at the cat when it sits beside
  function typer(isl, o, x, y, z, face, n) { const p = person(isl, o.note ? o : { ...o, laptop: 1 }); p.g.position.set(x, y, z); p.g.rotation.y = face; run(isl, t => { const q = t + n * 3, up = Math.max(0, sin(q * .33) - .7) * 3.3; p.sun(0, 0, 0, 0); p.h.rotation.set(.34 - up * .36, sin(q * .21) * .12 + up * (o.look || .5), 0); if (o.cat) { const w = o.cat[0].get(t + o.cat[1]), k = w.rest && w.at === o.cat[0].rests[o.cat[2]] ? ease((w.since - .8) / .8) * ease(w.left / .8) : 0; p.h.rotation.y = mix(p.h.rotation.y, -1.05, k); p.h.rotation.x = mix(p.h.rotation.x, .42, k); } p.body.position.y = p.dy + sin(q * 1.4) * .003; }); }
  // two friends talk; when the cat sits down beside them, the second one crouches and strokes it and the first one watches
  function friends(isl, a, b, W, off, rest) { const p = person(isl, { bag: 1 }), q = person(isl), at = (o, x, z) => Math.atan2(x - o[0], z - o[2]);
    run(isl, t => { const w = W.get(t + off), here = w.rest && w.at === W.rests[rest], k = here ? ease((w.since - .5) / 1.1) * ease((w.left - .3) / 1.1) : 0, look = here ? ease(w.since / .8) * ease(w.left / .8) : 0, cx = W.rests[rest].a[0], cz = W.rests[rest].a[2];
      p.g.position.set(...a); q.g.position.set(...b); p.sun(...a); q.sun(...b); stride(p, 0, 0); stride(q, 0, 0); talk(p, t * .9); talk(q, t * .9 + 2.9); const fa = at(a, b[0], b[2]), fb = at(b, a[0], a[2]);
      p.g.rotation.y = turnTo(fa, at(a, cx, cz), look * .8); p.h.rotation.x = mix(p.h.rotation.x, .42, look); p.h.rotation.y = mix(p.h.rotation.y, 0, look); p.A.forEach(m => m.rotation.x = mix(m.rotation.x, -.12, look));
      q.g.rotation.y = turnTo(fb, at(b, cx, cz), look); bend(q, k, .82, .23); if (look) { q.h.rotation.x = mix(q.h.rotation.x, .25 - .40 * k, look); q.h.rotation.y = mix(q.h.rotation.y, sin(t * 1.1) * .10, look); q.A[0].rotation.set(mix(mix(q.A[0].rotation.x, -.15, look), -1.0 + sin(t * 4) * .20, k), 0, .05 * k); q.A[1].rotation.set(mix(mix(q.A[1].rotation.x, -.15, look), -.50, k), 0, -.1 * k); } }); }
  // at a balcony: both hands on the railing, looking around, now and then a wave
  function watcher(isl, x, y, z, n) { const p = person(isl); run(isl, t => { const q = t + n * 11, look = sin(q * .31) * .55 + sin(q * .13 + 1) * .35; p.sun(0, 0, 0, 0); p.g.position.set(x + sin(q * .09) * .14, y, z); p.g.rotation.y = look * .25; p.body.rotation.x = .10; p.h.position.z = .03; p.h.rotation.set(.12 + sin(q * .23) * .10, look * .75, 0); p.A.forEach((a, i) => a.rotation.set(-1.0 + (i ? Math.max(0, sin(q * .37) - .86) * 6 : 0), 0, i ? -.12 : .12)); }); }

  // a survey team measures the height of the building: one at the total station, one with the pole at the foot of the wall; first the instrument looks at the pole, then up to the roof; the pole goes from point to point
  function survey(isl, x, z, spots, T, off) {
    const leg = [0, 1, 2].map(i => i * 2.094 + .5), tri = group(isl.userData.life), top = group(tri); mesh([[Cy(.055, .062, .035, 20), STEEL, 0, .70, 0], [X(.022, .15, .06), STEEL, -.052, .79, 0], [X(.022, .15, .06), STEEL, .052, .79, 0], [X(.126, .018, .04), STEEL, 0, .872, 0], [X(.05, .035, .004), '#a9c0c0', 0, .735, -.034]], top);
    const scope = mesh([[Cy(.034, .030, .16, 18), '#2f3a40', 0, 0, .01, PI / 2], [Cy(.026, .026, .004, 18), '#8fb0bd', 0, 0, .091, PI / 2], [Cy(.018, .018, .03, 12), '#2f3a40', 0, 0, -.082, PI / 2]], top); scope.position.y = .80;
    mesh([...leg.map(a => [Cy(.017, .012, .725, 8), WOOD, .12 * cos(a), .34, -.12 * sin(a), 0, a, .339]), [Cy(.06, .06, .02, 18), WOOD, 0, .68, 0]], tri); tri.position.set(x, 0, z); tri.scale.setScalar(P); tri.userData.who = 'instrument'; const sT = shadow(isl, .24, .06);
    const a = person(isl, { cap: 1 }), b = person(isl, { cap: 1 }), pole = mesh([0, 1, 2, 3, 4, 5].map(i => [Cy(.015, .015, .23, 10), i % 2 ? WHITE : '#a5443f', 0, .115 + i * .23, 0]).concat([[X(.07, .07, .045), STEEL, 0, 1.16, .02], [Cy(.024, .024, .006, 16), '#cfe0e2', 0, 1.16, .044, PI / 2]]), isl.userData.life); pole.scale.setScalar(P);
    const W = way(spots, T); mover(isl, W, off); run(isl, t => { t += off; const w = W.get(t), dx = w.p[0] - x, dz = w.p[2] - z, face = Math.atan2(dx, dz), l = hyp(dx, dz), ux = dx / l, uz = dz / l; top.rotation.y = face; sT(x, 0, z);
      { const c = t % 16, roof = ease((c - 3.6) / 1.1) - ease((c - 8.4) / .7), up = ease((c - 9.4) / .8) - ease((c - 15) / .8), wave = Math.max(0, sin((c - 10.4) * 5)) * up, d = 1 - up; scope.rotation.x = -.62 * roof + .10 * (1 - roof); a.g.position.set(x - ux * .125, 0, z - uz * .125); a.sun(x - ux * .125, 0, z - uz * .125); a.g.rotation.y = face; stride(a, 0, 0); if (d) bend(a, d, .22, .035 + .055 * roof); a.top.position.z -= .040 * d; a.h.rotation.x = .10 * d - .55 * roof - .10 * up; a.A[0].rotation.set(-1.32 + .92 * up, 0, .16); a.A[1].rotation.set(-1.32 - 1.18 * up - wave * .35, 0, -.16 - wave * .3); }
      const go = !w.rest, dir = go ? w.dir : face + PI; b.dir = b.dir === undefined ? dir : turnTo(b.dir, dir, .22); b.g.position.set(...w.p); b.sun(...w.p); b.g.rotation.y = b.dir; stride(b, w.u * STEP, go ? 1 : 0); b.A[1].rotation.set(-1.35, 0, .12); if (!go) { b.A[0].rotation.set(-.12, 0, -.05); b.h.rotation.y = sin(t * .7) * .12; } const C = cos(b.dir), Z = sin(b.dir); pole.position.set(w.p[0] + (Z * .27 + C * .13) * P, 0, w.p[2] + (C * .27 - Z * .13) * P); pole.rotation.z = go ? sin(t * 6) * .03 : 0; });
  }
  // helps the team: holds a board with the numbers, looks up and points at the roof, then writes
  function helper(isl, x, z, face, n) { const p = person(isl, { cap: 1 }), board = mesh([[X(.17, .23, .012), WOOD, 0, 0, 0], [X(.15, .20, .004), '#fffdf8', 0, -.005, .008]], p.top); board.position.set(.08, .575, .215); board.rotation.x = -.75; p.g.position.set(x, 0, z);
    run(isl, t => { const c = (t + n * 7) % 13, up = ease((c - 5) / .8) - ease((c - 9.5) / .8), wr = 1 - up; p.sun(x, 0, z); stride(p, 0, 0); p.g.rotation.y = face + sin(t * .4 + n) * .06; p.A[1].rotation.set(-1.0, 0, -.18); p.A[0].rotation.set(mix(-1.02 + sin(t * 8) * .05, -2.25 + sin(t * 1.6) * .06, up), 0, mix(.42, .10, up)); p.h.rotation.set(mix(.42, -.50, up), up * .1 + sin(t * .8) * .06 * wr, 0); }); }

  /* ---------- dogs: two people come from both ends, meet in the middle, greet and talk; one bends down to the other's dog; then each goes on ---------- */
  function dog(isl, size) {      // size 1: 50 cm at the shoulder; measures in heights of a person
    const g = group(isl.userData.life), m = skin(), k = P * size, w = WHITE, D = '#5b544a';
    const body = group(g); mesh([[Cap(.068, .20), w, 0, .235, -.01, PI / 2], [S(.076), w, 0, .240, .09, 0, 0, 0, .95, 1.05, 1.1], [Cap(.044, .06), w, 0, .300, .135, .7], [Cy(.054, .060, .020, 18), '#a5443f', 0, .300, .130, .7]], body, m);
    const head = mesh([[S(.066, 20, 14), w, 0, .027, .020], [Cap(.028, .050), w, 0, .012, .084, PI / 2], [S(.014, 10, 8), D, 0, .022, .134], [S(.0085, 8, 6), D, -.030, .045, .071], [S(.0085, 8, 6), D, .030, .045, .071], [S(.030, 12, 9), SOFT, -.058, .020, -.005, 0, 0, .25, .55, 1.6, .85], [S(.030, 12, 9), SOFT, .058, .020, -.005, 0, 0, -.25, .55, 1.6, .85]], body, m), jaw = mesh([[Cap(.019, .046), w, 0, -.004, .030, PI / 2], [Cap(.011, .030), '#b9827a', 0, .008, .030, PI / 2]], head, m); head.position.set(0, .325, .155); jaw.position.set(0, -.012, .042);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const n = mesh([[Cap(.022, .15), w, 0, -.095, 0], [S(.026, 10, 8), w, 0, -.180, .010, 0, 0, 0, 1, .7, 1.25]], g, m); n.position.set(a * .044, .20, b * .105 - .005); return n; }), tail = mesh([[tube([[0, 0, 0], [0, .06, -.05], [0, .13, -.06], [0, .17, -.03]], .020, .010), w]], body, m); tail.position.set(0, .27, -.165);
    g.scale.setScalar(k); g.userData.who = 'dog'; return { g, m, body, head, jaw, legs, tail, k, sun: shadow(isl, .15 * size, .075 * size) };
  }
  // a cat that is carried: it lies across the arms, looks at the dog and shrinks back when it barks
  function armCat(p) {
    const g = group(p.top), k = .66, c1 = '#c4b9a9', c2 = '#8f8375', D = DARK; g.position.set(0, .60, .175); g.scale.setScalar(k);
    const body = mesh([[Cap(.075, .20), c1, 0, 0, 0, 0, 0, PI / 2], [S(.082), c1, -.10, -.005, 0], ...[-.10, -.03, .04, .10].map(x => [new THREE.TorusGeometry(.0745, .007, 6, 20, PI), c2, x, 0, 0, 0, PI / 2]), [Cap(.022, .07), c1, .11, -.075, .045, .2, 0, .3], [Cap(.022, .07), c1, .07, -.080, .050, .2, 0, .1], [S(.023, 10, 8), WHITE, .125, -.125, .055], [S(.023, 10, 8), WHITE, .078, -.130, .058]], g, p.m);
    const head = mesh([[S(.066, 22, 16), c1, 0, 0, 0, 0, 0, 0, 1.06, .95, 1], [S(.031, 14, 10), WHITE, 0, -.020, .050, 0, 0, 0, 1.15, .8, .9], [S(.008, 8, 6), '#c08a80', 0, -.010, .077], [S(.0095, 8, 6), D, -.027, .010, .057], [S(.0095, 8, 6), D, .027, .010, .057]], g, p.m); head.position.set(.150, .072, .010); const ears = [-1, 1].map(s => { const e = mesh([[Cone(.027, .058, 4), c2, 0, .029, 0, 0, .78, 0]], head, p.m); e.position.set(s * .039, .040, -.008); return e; });
    const tail = mesh([[tube([[0, 0, 0], [-.05, -.05, .02], [-.06, -.14, .03], [-.03, -.21, .035], [.01, -.23, .03]], .020, .014), c1], [S(.0155, 10, 8), c2, .01, -.23, .03]], g, p.m); tail.position.set(-.15, -.01, .02); return { g, body, head, ears, tail };
  }
  // somebody with a dog meets somebody who carries a cat: the dog starts back and barks at the cat, the cat shrinks into the arms; then all calm down, the two talk, and the dog's owner strokes the cat
  function meeting(isl, W1, W2, off, size) {
    const W = [W1, W2], um = W1.rests[0].s, um2 = W2.rests[0].s, LEN = W1.rests[0].d, A = W1.rests[0].a, p = person(isl), c = person(isl), cat = armCat(c), d = dog(isl, size), lead = mesh([[Cy(1, 1, 1, 6), '#6d675d', 0, 0, 0]], isl.userData.life), up = V(0, 1, 0), a = V(), b = V(), NEAR = [.39, .25];
    [W1, W2].forEach(w => mover(isl, w, off)); MOVERS[isl === buet ? 'b' : 'u'].push(t => { const q = W1.get(t + off); return q.a > .1 ? W1.at(q.u + .36, q.c) : null; });      // the dog runs ahead
    run(isl, t => {
      const w = W.map(q => q.get(t + off)), at = w[0].rest && !w[0].gone ? w[0].since : -1, on = at >= 0, L = LEN;
      const calm = on ? ease((at - 5) / 1.3) : 0, stroke = on ? ease((at - 8.6) / 1) * (1 - ease((at - 15.6) / 1)) : 0, env = on ? ease((at - .6) / .3) * (1 - ease((at - 4.5) / .5)) : 0, bark = Math.pow(Math.max(0, sin(at * 8.2)), 2) * env, fear = on ? ease((at - .2) / .3) * (1 - ease((at - 5.2) / 1.6)) : 0;
      const pos = w.map((q, i) => { const u0 = i ? um2 : um, s = i ? -1 : 1, k = on ? ease((at - 5) / 1.7) : !q.gone && q.c === W[i].chains[0] && q.u > u0 ? 1 - clamp(0, 1, (q.u - u0) / .8) : 0; return [q.p[0] + s * NEAR[i] * k, q.p[1], q.p[2]]; });
      const stepping = on ? ease((at - 5) / .3) * (1 - ease((at - 6.4) / .3)) : 1, face = i => { const q = w[i], k = on ? ease(at / 1) * ease((L - at) / 1) : 0; return k ? turnTo(q.dir, Math.atan2(pos[1 - i][0] - pos[i][0], pos[1 - i][2] - pos[i][2]), k) : q.dir; };
      // the one with the dog
      { const q = w[0], me = pos[0], dir = face(0); fade(p, q.a); p.sun(...me, q.a); p.g.position.set(...me); p.g.rotation.y = dir; stride(p, (on ? at * .23 : q.u) * STEP, on ? stepping * .8 : 1); p.h.rotation.set(0, 0, 0);
        if (on) { const v = ease((at - 5.8) / .8), x0 = p.A[0].rotation.x; if (v) { talk(p, t * .9); p.A[0].rotation.x = mix(x0, p.A[0].rotation.x, v); } const hi = clamp(0, 1, ease((at - 5.6) / .5) - ease((at - 7.8) / .5) + ease((at - L + 2.2) / .5) - ease((at - L + .5) / .5)); p.A[0].rotation.x = mix(p.A[0].rotation.x, -2.5, hi); p.A[0].rotation.z = mix(p.A[0].rotation.z, -.25 + sin(t * 9) * .28, hi); p.h.rotation.x = mix(p.h.rotation.x, .32, 1 - v);
          if (stroke) { p.A[0].rotation.set(mix(p.A[0].rotation.x, -1.28 + sin(t * 3.4) * .07, stroke), 0, mix(p.A[0].rotation.z, .30 + sin(t * 3.4) * .16, stroke)); p.top.rotation.x = .16 * stroke; p.h.rotation.x = mix(p.h.rotation.x, .16, stroke); p.h.rotation.y *= 1 - stroke; } }
        p.A[1].rotation.set(-.62 + sin(t * 2.1) * .06 + env * .25, 0, -.05); }
      // the one with the cat: both arms hold it; when the dog barks, this person turns a little away
      { const q = w[1], me = pos[1], dir = face(1) + fear * .55; fade(c, q.a); c.sun(...me, q.a); c.g.position.set(...me); c.g.rotation.y = dir; stride(c, (on ? at * .15 : q.u) * STEP, on ? stepping * .6 : 1); c.A[0].rotation.set(-.98, 0, .62); c.A[1].rotation.set(-.86, 0, -.66); c.h.rotation.set(on ? .22 * (1 - calm) + Math.max(0, sin(t * 2.2)) * .08 * calm : .04, on ? -fear * .5 + calm * sin(t * .9) * .18 : 0, 0);
        cat.g.position.y = .60 + fear * .035 + sin(t * 2) * .003; cat.body.scale.set(1 - fear * .10, 1 + fear * .14, 1 + fear * .06); cat.head.rotation.set(stroke * -.18 + fear * .25, .55 + sin(t * .8) * .25 * (1 - fear) + fear * .35 - stroke * .3, stroke * sin(t * 1.7) * .16); cat.head.position.y = .072 - fear * .022; cat.ears.forEach((e, i) => e.rotation.set(-fear * .9, 0, (i ? -1 : 1) * fear * .75)); cat.tail.scale.set(1 + fear * .9, 1, 1 + fear * .9); cat.tail.rotation.z = sin(t * (fear > .3 ? 9 : 1.7)) * (.10 + fear * .10); }
      // the dog: ahead of its person; in front of the cat it starts back, barks upwards; later it sits down beside its person
      { const q = w[0], first = q.c === W1.chains[0], before = first && q.u <= um + .001 && (!on || at < L / 2), u = q.u + .36, e = W1.at(before ? Math.min(u, um + .30) : u, q.c), rel = on ? calm : first && q.u > um && !q.gone ? 1 - ease((q.u - um) / .55) : 0, start = on ? sin(PI * clamp(0, 1, (at - .15) / .5)) : 0, retreat = on ? ease((at - .15) / .4) * (1 - calm) : 0, a1 = Math.min(q.a, ease((q.c.s1 - u) / .42)), spot = [A[0] + NEAR[0] - .13, A[2] + .13], sit = on ? ease((at - 6.6) / .6) * (1 - ease((at - L + 1.1) / .6)) : 0;
        const x = mix(e[0] - retreat * .055 + bark * .045, spot[0], rel), z = mix(e[2], spot[1], rel) + sin(PI * rel) * .13, y = q.p[1] + start * .035 + bark * .010;      // it walks round its person
         fade(d, a1); d.sun(x, q.p[1], z, a1); const to = on ? turnTo(q.dir, Math.atan2(pos[1][0] - x, pos[1][2] - z), Math.max(retreat, calm)) : q.dir, go = on ? (calm > .02 && calm < .98 ? .7 : 0) : before && u > um + .30 ? 0 : 1, sp = (on ? t * .3 : q.u) * 34;
        d.g.position.set(x, y + Math.abs(sin(sp)) * .005 * go, z); d.g.rotation.y = to; d.legs.forEach((n, j) => { const f = j < 2; n.rotation.x = sin(sp + (j === 0 || j === 3 ? 0 : PI)) * .55 * go + (f ? -bark * .60 : bark * .15 + retreat * .12 - sit * 1.25); n.position.y = mix(.20, f ? .215 : .085, sit); n.position.z = (f ? 1 : -1) * .105 - .005 + (f ? -.035 : .030) * sit; n.scale.y = mix(1, f ? 1.07 : .75, sit); });
        { const r = -bark * .20 + retreat * .05 - sit * .62, hy = .235, hz = -.13, ny = mix(hy, .115, sit), nz = mix(hz, -.115, sit); d.body.rotation.x = r; d.body.position.set(0, ny - (hy * cos(r) - hz * sin(r)), nz - (hy * sin(r) + hz * cos(r))); }
        d.head.rotation.set(-.22 * retreat - bark * .42 + sit * .42 + calm * -.12, calm * sin(t * 1.1) * .3, 0); d.jaw.rotation.x = bark * .75 + calm * .14; d.tail.rotation.set(-.25 + env * .35 - sit * .5, 0, sin(t * (on ? 15 : 10)) * (on ? .1 + .5 * calm : .4));
        const D0 = p.g.rotation.y, C = cos(D0), Z = sin(D0), me = pos[0]; a.set(me[0] + (C * .16 + Z * .16) * P, me[1] + .52 * P, me[2] + (C * .16 - Z * .16) * P); b.set(x + sin(to) * .10 * d.k, y + .31 * d.k, z + cos(to) * .10 * d.k); const l = a.distanceTo(b); lead.visible = q.a > .3 && a1 > .3; lead.position.copy(a).add(b).multiplyScalar(.5); lead.scale.set(.0024, l, .0024); lead.quaternion.setFromUnitVectors(up, b.sub(a).divideScalar(l)); }
    });
  }

  /* ---------- cats: they walk, stop, sit, look around, run a little, creep; measures in metres ---------- */
  function cat(isl, W, off, c1, c2, petted = []) {
    mover(isl, W, off); const g = group(isl.userData.life), k = M * 1.12, m = skin(), sun = shadow(isl, .085, .042), D = DARK, torso = group(g);
    mesh([[Cap(.066, .25), c1, 0, .215, -.01, PI / 2], [S(.074), c1, 0, .215, -.12, 0, 0, 0, .95, 1.05, 1.15], [S(.068), c1, 0, .222, .11, 0, 0, 0, .92, 1.05, 1], ...[-.10, -.03, .04, .11].map(z => [new THREE.TorusGeometry(.0655, .0065, 6, 20, PI), c2, 0, .216, z])], torso, m);
    const head = mesh([[Cap(.040, .04), c1, 0, -.045, -.035, .75], [S(.064, 22, 16), c1, 0, .02, .02, 0, 0, 0, 1.06, .95, 1], [S(.030, 14, 10), WHITE, 0, .000, .070, 0, 0, 0, 1.15, .8, .9], [S(.008, 8, 6), '#c08a80', 0, .010, .096], [Cone(.026, .056, 4), c2, -.038, .088, .012, 0, .78, .16], [Cone(.026, .056, 4), c2, .038, .088, .012, 0, .78, -.16], [S(.0085, 8, 6), D, -.026, .030, .076], [S(.0085, 8, 6), D, .026, .030, .076], ...[-1, 1].flatMap(s => [-.12, .06].map(r => [X(.055, .0014, .0014), '#cfc8bb', s * .052, .004 + r * .05, .074, 0, s * .3, s * r]))], torso, m); head.position.set(0, .285, .165);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const n = mesh([[Cap(.020, .13), c1, 0, -.082, 0], [S(.024, 10, 8), WHITE, 0, -.164, .010, 0, 0, 0, 1, .65, 1.3]], g, m); n.position.set(a * .036, .178, b * .115 - .005); return n; });
    const tail = mesh([[tube([[0, 0, 0], [0, .04, -.07], [0, .13, -.105], [0, .22, -.09], [0, .27, -.05], [0, .262, -.018]], .018, .013), c1], [S(.0145, 10, 8), c2, 0, .262, -.018]], torso, m); tail.position.set(0, .225, -.175);
    g.scale.setScalar(k); g.userData.who = 'cat'; let sit = 0, low = 0, dir;
    run(isl, t => { const w = W.get(t + off); fade({ g, m }, w.a); sun(...w.p, w.a); if (w.a <= .01) return; if (dir === undefined || !w.rest) dir = dir === undefined ? w.dir : turnTo(dir, w.dir, .25); g.position.set(...w.p); g.rotation.y = dir;
      const long = w.since + w.left, still = w.rest && long > 1.6 ? ease(w.since / .7) * ease(w.left / .7) : 0; sit = still; low = w.k && w.k < .8 ? 1 : 0; const fast = w.k > 1.5, d = w.u * (fast ? 34 : 62), a = w.rest ? 0 : fast ? .95 : .48;
      legs.forEach((n, j) => { const f = j < 2; n.rotation.x = (fast ? sin(d + (f ? 0 : PI * .9) + (j % 2) * .35) : sin(d + (j === 0 || j === 3 ? 0 : PI))) * a + (f ? 0 : -sit * 1.35); n.scale.y = mix(low ? .62 : 1, f ? 1.16 : .60, sit); n.position.y = mix(low ? .118 : .178, f ? .205 : .040, sit); n.position.z = f ? mix(.110, .058, sit) : mix(-.12, -.070, sit); n.position.x = (j % 2 ? 1 : -1) * mix(.036, f ? .026 : .058, sit); });
      // it sits down: the hip goes to the ground, the chest comes up
      { const q = -sit * .80 + (fast && !w.rest ? sin(d) * .13 : 0), hy = .20, hz = -.12, ny = mix(.20, .088, sit) + (low ? -.062 : 0) + (fast && !w.rest ? Math.abs(cos(d)) * .035 : 0), nz = mix(-.12, -.095, sit); torso.rotation.x = q; torso.position.set(0, ny - (hy * cos(q) - hz * sin(q)), nz - (hy * sin(q) + hz * cos(q))); }
      head.rotation.set(sit * .80 + (low ? .10 : 0) + (sit > .5 && sin(t * .41) > .55 ? .45 + sin(t * 7) * .08 : 0), sit * sin(t * .7) * .75 + (w.rest ? 0 : sin(t * .9) * .12), 0); const pt = w.rest && petted.some(i => w.at === W.rests[i]) ? still * ease((w.since - 1.2) / .8) : 0; if (pt) { head.rotation.x = mix(head.rotation.x, sit * .30 + sin(t * 2.1) * .06, pt); head.rotation.y = mix(head.rotation.y, .55 + sin(t * 2.1) * .18, pt); head.rotation.z = sin(t * 2.1 + 1) * .16 * pt; } else head.rotation.z = 0; tail.rotation.set(low || fast ? -1.15 : -sit * .55 + pt * .35, sit * .8, sin(t * (sit ? 1.6 : 3)) * .16); });
  }

  /* ---------- squirrels: hop, stop, sit up and nibble, flee, hide, run up a tree; measures in metres ---------- */
  function squirrel(isl, W, off, climb, tree, T) {
    const g = group(isl.userData.life), k = M * 1.22, m = skin(), sun = shadow(isl, .05, .028), q = group(g), c = '#c9b9a5', c2 = '#ddd0bf', D = DARK;
    const bod = group(q); mesh([[S(.056, 20, 14), c, 0, .058, -.030, 0, 0, 0, .86, .95, 1.05], [Cap(.036, .06), c, 0, .074, .030, 1.15], [S(.030, 14, 10), WHITE, 0, .056, .046, 0, 0, 0, .85, 1.2, .8], [Cap(.013, .035), c, -.034, .016, -.012, PI / 2], [Cap(.013, .035), c, .034, .016, -.012, PI / 2]], bod, m);
    const head = mesh([[S(.032, 18, 13), c, 0, 0, 0, 0, 0, 0, .95, .95, 1.12], [S(.017, 12, 9), c2, 0, -.007, .031, 0, 0, 0, 1, .85, 1], [S(.0048, 8, 6), D, 0, -.003, .048], [S(.0058, 8, 6), D, -.021, .008, .018], [S(.0058, 8, 6), D, .021, .008, .018], [Cone(.011, .030, 8), c, -.017, .037, -.006, 0, 0, .18], [Cone(.011, .030, 8), c, .017, .037, -.006, 0, 0, -.18]], bod, m); head.position.set(0, .112, .066);
    const paws = [-1, 1].map(s => { const a = mesh([[Cap(.010, .038), c, 0, -.024, 0]], bod, m); a.position.set(s * .024, .078, .050); return a; }), nut = mesh([[S(.012, 12, 9), '#8d6d4d', 0, .076, .092]], bod, m);
    const tail = mesh([[tube([[0, 0, 0], [0, .030, -.045], [0, .095, -.070], [0, .165, -.055], [0, .205, -.012], [0, .190, .022]], t => .017 + .031 * Math.pow(sin(PI * Math.min(1, t * 1.02 + .02)), .7), 0, 22), c2]], q, m); tail.position.set(0, .040, -.070);
    g.scale.setScalar(k); g.userData.who = 'squirrel'; let dir;
    run(isl, t => { let x = (((t + off) % T) + T) % T; const [tx, tz, ang] = tree;
      if (x < W.T) { const w = W.get(x), s = w.rest ? ease(w.since / .25) * ease(w.left / .25) : 0, d = w.u * 32, h = w.rest ? 0 : Math.abs(sin(d)); dir = dir === undefined ? w.dir : w.rest ? dir : turnTo(dir, w.dir, .35); g.visible = true; g.position.set(w.p[0], -.012, w.p[2]); g.rotation.y = dir; q.position.y = h * .11; q.rotation.x = w.rest ? 0 : cos(d) * .32; bod.rotation.x = -s * .62; bod.position.z = -s * .02; head.rotation.set(s * .52 + (s ? sin(t * 9) * .05 : 0), s * sin(t * 1.3) * .5, 0); paws.forEach(p => p.rotation.x = -s * 1.15 + (s ? sin(t * 14) * .14 : -cos(d) * .9 * (1 - s))); nut.visible = s > .6 && w.since + w.left > 1.3; tail.rotation.x = w.rest ? .10 + sin(t * 7) * .07 : -.85 + h * .35; sun(w.p[0], -.012, w.p[2], 1 - h * .4); }
      else { x -= W.T; const c = T - W.T, u = x < 1.3 ? x / 1.3 : x > c - 1.3 ? (c - x) / 1.3 : 1, r = tree[3]; nut.visible = false; g.visible = u < .985; g.position.set(tx + sin(ang) * r, .012 + ease(u) * tree[4], tz + cos(ang) * r); g.rotation.y = ang; q.position.y = 0; q.rotation.x = x < c / 2 ? -PI / 2 : PI / 2; bod.rotation.x = 0; head.rotation.set(-.4, 0, 0); tail.rotation.x = -.7 + sin(t * 16) * .06; paws.forEach((p, i) => p.rotation.x = sin(t * 22 + i * PI) * .7); dir = ang; sun(tx + sin(ang) * r, -.012, tz + cos(ang) * r, u < .1 ? 1 : 0); } });
  }

  /* ---------- birds: they fly past in front of the building, sit on trees, roofs or the ground, peck, and fly on; measures in metres ----------
     stops: [x, y, z, seconds, kind]; kind 'tree' sways with the wind, 'ground' pecks, 'far' = out of the picture */
  // when does somebody come nearer than r to a place on the ground?  -> [moment, seconds of peace before it]
const SEEN = {}; function alarms(isl, x, z, T, r = .52) { const key = isl === buet ? 'b' : 'u', n = Math.round(T / .1), all = SEEN[key] ||= Array.from({ length: n }, (_, i) => MOVERS[key].map(f => f(i * .1)).filter(Boolean)), busy = all.map(L => L.some(q => hyp(q[0] - x, q[2] - z) < r)), L = []; for (let i = 0; i < n; i++) if (busy[i] && !busy[(i - 1 + n) % n]) { let k = 1; while (k < n && !busy[(i - k + 2 * n) % n]) k++; L.push([i * .1, (k - 1) * .1]); } return L.sort((a, b) => b[1] - a[1]); }
  // n: which of the quiet times is used;  late: seconds after the first bird of a small flock
  function bird(isl, stops, n, c1, c2, speed = 1.05, late = 0) {
    const TT = isl === buet ? TB : TU, gi = stops.findIndex(q => q[4] === 'ground'); let off = n * 7.3;
    const g = group(isl.userData.life), k = M * 1.30, m = skin(), sun = shadow(isl, .045, .022), bod = group(g);
    same('bird' + c1 + c2, () => [[Cap(.047, .11), c1, 0, .085, 0, PI / 2 - .12], [S(.046, 16, 12), c1, 0, .088, .055], [X(.055, .008, .12), c2, 0, .092, -.140, .10], [X(.042, .010, .05), c2, 0, .090, -.09, .06]], bod, m);
    const head = same('birdhead' + c1, () => [[S(.033, 16, 12), c1, 0, 0, 0], [Cone(.010, .034, 8), '#a98c5a', 0, -.004, .044, PI / 2], [S(.0055, 8, 6), DARK, -.024, .008, .016], [S(.0055, 8, 6), DARK, .024, .008, .016]], bod, m); head.position.set(0, .140, .092);
    const legs = same('birdlegs', () => [[Cy(.0035, .0035, .05, 6), '#a98c5a', -.018, .025, .01], [Cy(.0035, .0035, .05, 6), '#a98c5a', .018, .025, .01], [X(.02, .003, .03), '#a98c5a', -.018, .002, .018], [X(.02, .003, .03), '#a98c5a', .018, .002, .018]], g, m);
    const shape = s => { const q = new THREE.Shape(); q.moveTo(0, .055); q.quadraticCurveTo(s * .14, .085, s * .30, .010); q.quadraticCurveTo(s * .20, -.030, s * .10, -.060); q.lineTo(0, -.065); q.closePath(); const e = new THREE.ExtrudeGeometry(q, { depth: .007, bevelEnabled: false, curveSegments: 10 }); e.rotateX(PI / 2); return e; };
    const wing = [-1, 1].map(s => { const a = same('wing' + s + c2, () => [[shape(s), c2]], bod, m); a.position.set(s * .036, .108, .012); return a; });
    g.scale.setScalar(k); g.userData.bird = 1; const L = []; let T = 0;
    const fl = stops.map((a, i) => { const b = stops[(i + 1) % stops.length], d = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return Math.max(1.1, d * 1.12 / speed) * (i === gi ? .80 : 1); }); let al = null, stay = 0;
    if (gi >= 0) { const q = alarms(isl, stops[gi][0], stops[gi][2], TT), good = q.filter(e => e[1] > 5); al = good.length ? good[n % good.length] : q[0]; stay = al ? Math.min(stops[gi][3], Math.max(1.5, al[1] - 1.2)) : stops[gi][3]; }
    const others = stops.reduce((v, q, i) => v + (i === gi ? 0 : q[3]), 0), f0 = (TT - fl.reduce((v, x) => v + x, 0) - stay) / others;      // the other rests are stretched so that the round takes exactly as long as everybody's
    stops.forEach((a, i) => { const b = stops[(i + 1) % stops.length], d = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up = Math.max(a[1], b[1]) + .25 + d * .10, out = Math.max(a[2], b[2]) + .25, r = i === gi ? stay : a[3] * f0; L.push({ t: T, d: r, a }); T += r; if (i === gi && al) off = T - al[0] - late; const h = i === gi ? .10 : .28; L.push({ t: T, d: fl[i], a, b, flee: i === gi, c1: [mix(a[0], b[0], h), i === gi ? a[1] + .55 : up, mix(a[2], out, .7)], c2: [mix(a[0], b[0], .72), up, mix(b[2], out, .7)] }); T += fl[i]; });
    BIRDS.push({ isl, g, T, off, al, stay, f0, ground: gi >= 0 ? stops[gi] : null });
    const sway = p => { if (p[4] !== 'tree') return p; const h = p[1], ux = cos(turn), uz = sin(turn), q = p[0] * ux + p[2] * uz, a = .05 * Math.pow(h, 1.1), w = sin(wind * 1.35 - q * .5) * .62 + sin(wind * 2.2 - q * .85 + p[2]) * .26 + .3; return [p[0] + ux * w * a, h + sin(wind * 3.1 + p[0] * 5 + p[2] * 7) * .007 * h, p[2] + uz * w * a]; };
    const bz = (a, b, c, d, u) => { const v = 1 - u; return a * v * v * v + 3 * b * v * v * u + 3 * c * v * u * u + d * u * u * u; }; let dir = 0;
    run(isl, t => { const x = (((t + off) % T) + T) % T; let q = L[0]; for (const n of L) if (n.t <= x) q = n; const y = x - q.t;
      if (!q.b) { const p = sway(q.a), far = q.a[4] === 'far', gr = q.a[4] === 'ground', pk = gr ? Math.max(0, sin(t * 1.1 + off)) : 0, hop = gr ? Math.floor((t + off) / 2.3) : 0; g.visible = !far; if (far) return sun(0, 0, 0, 0); g.position.set(p[0] + (gr ? sin(hop * 2.4) * .035 : 0), p[1], p[2] + (gr ? cos(hop * 1.7) * .03 : 0)); g.rotation.y = dir + sin(hop * 1.9) * (gr ? .7 : 0) + (gr ? 0 : sin(t * .3 + off) * .4); fade({ g, m }, 1); bod.rotation.x = pk > .55 ? .62 * ease((pk - .55) / .2) : -.12; head.rotation.set(pk > .55 ? .35 + sin(t * 13) * .25 : 0, sin(t * 1.9 + off) > .3 ? .7 : -.5, 0); legs.visible = true; wing.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-.10, -s * 1.42, s * .34); a.scale.set(.62, 1, .8); }); sun(g.position.x, p[1], g.position.z, gr ? 1 : 0); return; }
      const u = clamp(0, 1, y / q.d), e = u < .12 ? u * u / .24 / .88 : u > .88 ? 1 - (1 - u) * (1 - u) / .24 / .88 : (u - .06) / .88, A = sway(q.a), Bq = sway(q.b), f = s => [0, 1, 2].map(i => bz(A[i], q.c1[i], q.c2[i], Bq[i], s)), p = f(e), n = f(Math.min(1, e + .02)), o = f(Math.max(0, e - .02)), dx = n[0] - o[0], dy = n[1] - o[1], dz = n[2] - o[2], out = Math.min(q.a[4] === 'far' ? ease(e / .16) : 1, q.b[4] === 'far' ? ease((1 - e) / .16) : 1); dir = Math.atan2(dx, dz);
      fade({ g, m }, out); g.position.set(...p); g.rotation.y = dir; bod.rotation.x = -clamp(-.6, .6, Math.atan2(dy, hyp(dx, dz)) * .7); head.rotation.set(0, 0, 0); legs.visible = false; sun(0, 0, 0, 0); const glide = u > .3 && u < .75 && sin(t * .9 + off) > .25, r = glide ? .16 + sin(t * 2) * .05 : sin(t * (q.flee && u < .4 ? 34 : 21) + off) * .85 + .15; wing.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(0, 0, s * r); a.scale.set(1, 1, 1); }); });
  }

  /* ========== BUET ========== */
  const G = .012;      // seconds for one round; where on the round each one starts (found with find_offsets.js: nobody walks into anybody)
  { const I = buet, xe = 1.243, R = 3.38, f = R + .15, k = R - .15, E = 6.12;      // the road: to the right in front (f), to the left behind (k)
    const d = [[xe - .23, .06, -2.62], [xe - .23, .06, -2.30], [xe - .2, .06, -1.5], [xe - .15, G, -.95]], e = [[xe + .23, .06, -2.62], [xe + .23, .06, -2.30], [xe + .2, .06, -1.5], [xe + .15, G, -.95]], rev = L => [...L].reverse();
    const A = way([...d, [xe - .10, G, .3], [xe - .10, G, 2.75], [xe - .45, G, k], [-E, G, k], { gone: 5, to: [E, G, k], fade: 1 }, [xe + .75, G, k], [xe + .40, G, 2.75], [xe + .38, G, .3], ...rev(e), { gone: 6 }], TB);
    const B = way([...d, [xe + .02, G, .3], [xe + .02, G, .95], { wait: 9.5 }, [xe + .04, G, 2.75], [xe + .30, G, f - .06], [xe + .5, G, f], [E, G, f], { gone: 5, to: [-E, G, f], fade: 1 }, [xe + .1, G, f], [xe + .50, G, 2.75], [xe + .50, G, .3], ...rev(e), { gone: 7 }], TB);
    // through the same door, without a stop for the cat; and two who only pass along the road
    const C = way([...d, [xe + .02, G, .3], [xe + .04, G, 2.75], [xe + .30, G, f - .06], [xe + .5, G, f], [E, G, f], { gone: 4, to: [-E, G, f], fade: 1 }, [xe + .1, G, f], [xe + .50, G, 2.75], [xe + .50, G, .3], ...rev(e), { gone: 5 }], TB), E1 = way([[E, G, k], [-E, G, k], { gone: 7, to: [E, G, k], fade: 1 }], TB / 2), E2 = way([[-E, G, f], [E, G, f], { gone: 7, to: [-E, G, f], fade: 1 }], TB / 2), o = i => TB * OFF.b[i];
    Object.assign(NAMES, { A, B, C, E1, E2 }); pair(I, { bag: 1 }, {}, A, o(0)); walker(I, { file: 1 }, A, o(1)); pair(I, {}, { bag: 1 }, C, o(5)); walker(I, { bag: 1, cap: 1 }, C, o(6)); walker(I, { bag: 1 }, E1, o(7)); walker(I, { bag: 1, pet: [xe + .125, 1.03] }, B, TB * OFF.b[2]);
    survey(I, -3.20, 2.22, [[-2.90, 0, .24], { wait: 9 }, [-2.90, 0, .70], [-2.74, 0, .94], [-2.20, 0, .94], { wait: 9 }, [-2.74, 0, .94], [-2.94, 0, .66], [-3.06, 0, .32], [-3.92, 0, .30], { wait: 9 }, [-2.90, 0, .24]], TB / 2, 3); helper(I, -2.86, 2.36, -2.5, 0);
    // the second team, in the garden on the right
    survey(I, 2.74, 2.24, [[2.72, 0, .26], { wait: 11 }, [3.40, 0, .34], { wait: 9 }, [2.42, 0, .62], { wait: 10 }, [2.72, 0, .26]], TB / 2, 11); helper(I, 2.40, 2.36, 2.6, 1); typer(I, { sit: 'ground', note: 1, look: -.7 }, 3.08, 0, 2.42, -.5, 2);
    const floor = n => .80 + (n - 1) * .675, zb = .05 * .78 - 1.47; watcher(I, -3.72, floor(3), zb, 0); watcher(I, 3.62, floor(2), zb, 1);      // two of the open balconies
    // the cat of the house lives on the way to the entrance: somebody who comes out strokes it, later one of the two friends does; it strolls to the road and to the wall and runs a little
    const K = way([[xe + .16, G, 1.03], { wait: 11 }, [xe + .52, G, 1.15], [xe + .72, G, 1.5], [xe + .74, G, 2.15], { wait: 4 }, { v: 3 }, [xe + .60, G, 2.70], [xe + .15, G, 2.96], { v: 1 }, { wait: 2.2 }, [xe - .28, G, 2.80], [xe - .36, G, 2.20], [xe - .345, G, 1.93], { wait: 13 }, [xe - .30, G, 1.45], { v: 3 }, [xe - .42, G, .55], [xe - .58, G, -.10], { v: 1 }, [xe - .64, G, -.34], { wait: 5 }, [xe - .30, G, -.30], [xe + .10, G, .05], [xe + .30, G, .55], [xe + .16, G, 1.03]], TB), oK = K.rests[0].t - B.rests[0].t + TB * OFF.b[2] + .7;
    Object.assign(NAMES, { K }); cat(I, K, oK, '#ebe5da', '#b5aa9b', [0, 3]); friends(I, [xe - .74, G, 1.70], [xe - .48, G, 1.80], K, oK, 3);
    // the second cat lives in the garden on the left, among the students with the instrument
    const K2 = way([[-3.35, 0, .56], { wait: 6 }, { v: .55 }, [-3.02, 0, .92], [-2.86, 0, 1.50], { wait: 3 }, { v: 1 }, [-2.92, 0, 1.92], { wait: 6 }, [-3.16, 0, 1.78], [-3.62, 0, 1.82], [-3.86, 0, 2.02], [-3.80, 0, 2.27], { wait: 10 }, [-4.15, 0, 2.36], { v: 3.2 }, [-4.52, 0, 2.20], [-4.62, 0, 1.62], [-4.95, 0, 1.50], { v: 1 }, { wait: 4 }, { v: .55 }, [-4.55, 0, 1.18], [-4.30, 0, .80], { wait: 2 }, { v: 1 }, [-3.90, 0, .52], [-3.35, 0, .56]], TB);
    cat(I, K2, 0, '#c4b9a9', '#94897b'); typer(I, { sit: 'ground', cap: 1, look: .9, cat: [K2, 0, 3] }, -3.56, 0, 2.27, .45, 1);      // a classmate sits right beside the tripod and calculates
    const s = window.SIGNS, sign = [.575 + 1.9 / (s ? s.buet[0] : 5), 1.075 * .78 - 1.47], far = 7.4;
    // a squirrel among the trees on the right
    { const T = TB / 2, s0 = [4.82, 0, 1.95]; squirrel(I, way([s0, { wait: .8 }, [5.12, 0, 2.14], { wait: 2.2 }, [5.45, 0, 1.98], [5.85, 0, 1.76], [6.12, 0, 1.66], { wait: 1.8 }, [5.72, 0, 1.26], [5.40, 0, .85], [5.30, 0, .46], [5.05, 0, .37], { wait: 3 }, [4.62, 0, .55], [4.32, 0, .74], [4.04, 0, .71], { wait: 2.6 }, [3.74, 0, .92], [3.70, 0, 1.45], [3.76, 0, 1.92], { wait: 1.8 }, [4.10, 0, 2.18], [4.45, 0, 2.26], { wait: 2 }, [4.66, 0, 2.10], s0, { wait: .3 }], T - 6), T * OFF.b[3], 1, [4.71, 1.83, .785, .10, .62], T); }
    bird(I, [[2.55, G, R, 14, 'ground'], [far, 3.3, 3.0, 9, 'far'], [-1.05, 2.33, 1.63, 10, 'tree'], [-far, 2.6, 3.4, 5, 'far'], [xe - .42, sign[0], sign[1], 9]], 0, '#8f959a', '#767d83');
    bird(I, [[2.80, G, R + .04, 13, 'ground'], [far, 3.0, 3.4, 12, 'far'], [-6.21, 1.50, 1.43, 9, 'tree'], [-far, 2.9, 3.0, 3, 'far'], [xe - .18, sign[0], sign[1], 11]], 0, '#a3a7a9', '#868c91', 1.05, -.25);
    bird(I, [[-4.5, G, R + .02, 13, 'ground'], [-far, 3.4, 2.6, 8, 'far'], [3.44, .92, 2.13, 10, 'tree'], [6.26, 1.42, 1.48, 12, 'tree']], 1, '#d8d2c6', '#aaa294');
    bird(I, [[-.55, G, R, 12, 'ground'], [xe + .55, sign[0], sign[1], 12], [far, 3.7, 2.4, 9, 'far'], [-far, 3.2, 2.8, 14, 'far']], 1, '#8f959a', '#767d83', 1.25);
    bird(I, [[4.9, G, R - .02, 12, 'ground'], [6.26, 1.44, 1.42, 10, 'tree'], [-far, 3.6, 2.7, 10, 'far'], [4.95, 2.05, 1.83, 9, 'tree']], 2, '#a3a7a9', '#868c91', 1.15);
    bird(I, [[-2.3, G, R + .03, 13, 'ground'], [-4.69, 2.05, 1.83, 11, 'tree'], [far, 2.7, 3.2, 8, 'far'], [xe - .55, sign[0], sign[1], 10]], 0, '#d8d2c6', '#aaa294', 1.1);
    bird(I, [[-2.08, G, R - .02, 12, 'ground'], [-6.10, 1.46, 1.52, 10, 'tree'], [-far, 3.0, 3.1, 9, 'far'], [xe + .30, sign[0], sign[1], 12]], 0, '#8f959a', '#767d83', 1.1, -.3);
    bird(I, [[xe + .62, G, 2.35, 12, 'ground'], [3.50, .90, 2.05, 9, 'tree'], [far, 3.5, 2.7, 10, 'far'], [-1.12, 2.31, 1.68, 10, 'tree']], 1, '#a3a7a9', '#868c91', 1.2);
    bird(I, [[-far, 3.6, 2.5, 6, 'far'], [far, 3.0, 3.0, 12, 'far'], [6.20, 1.46, 1.55, 11, 'tree'], [-far, 2.7, 3.3, 9, 'far'], [4.88, 2.03, 1.90, 10, 'tree']], 3, '#8f959a', '#767d83', 1.35); }

  /* ========== UConn ========== */
  { const I = uconn, Wz = 3.15, f = Wz + .13, k = Wz - .13, E = 5.42, KX = .7998, KY = .93, KZ = .7905, to = (x, y, z) => [x * KX, y * KY - .1116, z * KZ - .30], T0 = .765, T1 = .365;      // to: from the measures of the building to the plate
    // down on the inner side of a stair (o = .17), up on the outer side (o = -.17)
    const stair = (s, o) => [to(s * .015, T0, -.10), to(s * .02, T0, .24), to(s * .05, T0, .60 + o * .6), to(s * .45, T0, .82 + o), ...Array.from({ length: 11 }, (_, i) => { const t = i / 10 * 1.28; return to(s * (.62 + sin(t) * (.92 - o)), T0 - (T0 - T1) * i / 10, .80 + (1 - cos(t)) * .92 + cos(t) * o); }), to(s * (1.46 - o * .96), T1, 1.74), to(s * (1.45 - o * .96), .13, 2.28), [s * (1.16 - o * .77), G, 1.75], [s * (1.25 - o * .8), G, 2.6]], rev = L => [...L].reverse(), q = .17;
    const A = way([...stair(1, q), [1.6, G, f], [E, G, f], { gone: 5, to: [-E, G, f], fade: 1 }, [-1.8, G, f], ...rev(stair(-1, -q)), { gone: 6 }], TU);
    const B = way([...stair(-1, q), [-1.75, G, k], [-E, G, k], { gone: 5, to: [E, G, k], fade: 1 }, [1.75, G, k], ...rev(stair(1, -q)), { gone: 7 }], TU);
    Object.assign(NAMES, { UA: A, UB: B }); const o = i => TU * OFF.u[i]; walker(I, { bag: 1 }, A, o(0)); walker(I, { file: 1 }, B, o(1)); walker(I, { file: 1 }, A, o(8)); pair(I, {}, { bag: 1 }, B, o(9)); walker(I, { bag: 1, cap: 1 }, B, o(10));
    const D1 = way([[-E, G, f], [-.44, G, f - .03], { wait: 20 }, [.4, G, f], [E, G, f], { gone: 6, to: [-E, G, f], fade: 1 }], TU), D2 = way([[E, G, k], [.44, G, k + .03], { wait: 20 }, [-.4, G, k], [-E, G, k], { gone: 6, to: [E, G, k], fade: 1 }], TU);
    Object.assign(NAMES, { D1, D2 }); meeting(I, D1, D2, TU * OFF.u[2], 1.12);
    talker(I, { bag: 1 }, -2.16, -.01, 2.70, 1.45, .3); talker(I, {}, -1.90, -.01, 2.72, -1.6, 1.9);
    // two talk on the right, two sit on the grass in front
    talker(I, { bag: 1 }, 2.16, -.01, 2.70, 1.45, 3.1); talker(I, { cap: 1 }, 2.43, -.01, 2.70, -1.5, .9); typer(I, { sit: 'ground', look: .8 }, 1.42, -.01, 3.60, .55, 3); talker(I, { sit: 'ground' }, 1.70, -.01, 3.62, -.75, 5.5);
    // the bench between the stairs: one with a laptop, a friend beside
    { const [x, y, z] = to(0, .51, 1.505); typer(I, { sit: 'bench', look: .7 }, x - .13, y - .074, z, .08, 0); talker(I, { sit: 'bench', look: -.55 }, x + .13, y - .074, z, -.12, .8); }
    // the door: both leaves open before somebody comes and close behind
    { const D = group(I.userData.life), L0 = .76, zc = .29, brown = '#7b4a30', leaf = [-1, 1].map(s => { const q = group(D); q.position.set(s * .222, 0, zc - .012); const x = u => s * (u - .222); mesh([[X(.214, .41, .026), brown, x(.115), L0 + .205, -.013], ...[.035, .125].flatMap(u => [0, 1, 2].map(j => [X(.067, .07, .030), '#39464b', x(u + .0415), L0 + .165 + j * .09, -.013])), ...[.035, .125].flatMap(u => [0, 1, 2].map(j => [X(.030, .05, .0306), '#5d6f77', x(u + .052), L0 + .165 + j * .09, -.013, 0, 0, .12])), [X(.158, .085, .029), '#6a3e28', x(.1175), L0 + .065, -.013], [Cy(.0045, .0045, .12, 8), '#c5a869', x(.025), L0 + .22, .016], [Cy(.003, .003, .016, 6), '#c5a869', x(.025), L0 + .17, .008, PI / 2], [Cy(.003, .003, .016, 6), '#c5a869', x(.025), L0 + .27, .008, PI / 2], [Cy(.0045, .0045, .12, 8), '#c5a869', x(.025), L0 + .22, -.042]], q, plain); return q; });
      D.position.set(0, -.1116, -.30); D.scale.set(KX, KY, KZ); D.userData.door = 1;
      run(I, t => { let o = 0; for (const [W, off] of walkers.u) for (let q = -1.3; q <= 1.5; q += .1) { const w = W.get(t + off + q); if (!w.gone && w.door < .40) o = Math.max(o, q > 0 ? (1.5 - q) / 1.0 : (1.3 + q) / 1.0); } o = ease(o); D.userData.open = o; leaf[0].rotation.y = -1.62 * o; leaf[1].rotation.y = 1.62 * o; }); }
    // two squirrels, one on each side
    // four squirrels, two on each side; every one has its own trees and bushes
    const T = TU / 2, s1 = [-5.23, 0, 2.72], s2 = [2.91, 0, 2.34], s3 = [-2.26, 0, 2.34], s4 = [5.27, 0, 2.72], sq = (L, o, tree) => squirrel(I, way(L, T - 6), T * o, 1, tree, T);
    sq([s1, { wait: .8 }, [-5.0, 0, 2.82], [-4.72, 0, 2.86], { wait: 2.2 }, [-4.60, 0, 3.32], [-4.48, 0, 3.46], [-4.42, 0, 3.66], [-4.24, 0, 3.70], { wait: 2.4 }, [-4.12, 0, 3.52], [-4.02, 0, 3.05], [-4.12, 0, 2.70], { wait: .7 }, [-4.36, 0, 2.42], [-4.28, 0, 2.06], [-3.83, 0, 1.96], { wait: 2.6 }, [-3.35, 0, 1.93], [-3.12, 0, 1.96], { wait: 1.6 }, [-3.36, 0, 1.90], [-3.83, 0, 1.94], [-4.30, 0, 2.02], [-4.40, 0, 2.50], { wait: 1.2 }, [-4.9, 0, 2.70], s1, { wait: .3 }], OFF.u[3], [-5.35, 2.6, .785, .075, .52]);
    sq([s2, { wait: 1 }, [3.12, 0, 2.55], [3.36, 0, 2.72], { wait: 2.8 }, [3.62, 0, 2.74], [3.98, 0, 2.62], { wait: 1.6 }, [3.98, 0, 2.30], [3.96, 0, 1.96], [4.18, 0, 1.92], { wait: 3 }, [3.98, 0, 1.94], [3.72, 0, 1.94], { wait: 1.4 }, [3.42, 0, 2.02], [3.40, 0, 2.44], { wait: 1.8 }, [3.15, 0, 2.52], s2, { wait: .4 }], OFF.u[4], [2.84, 2.27, .785, .042, .28]);
    sq([s3, { wait: .8 }, [-2.55, 0, 2.38], { wait: 2.6 }, [-2.62, 0, 2.05], [-2.88, 0, 1.95], { wait: 2.8 }, [-2.60, 0, 1.92], [-2.20, 0, 1.97], [-1.68, 0, 1.95], { wait: 2 }, [-1.44, 0, 2.06], [-1.42, 0, 2.46], { wait: 1.8 }, [-1.68, 0, 2.54], [-2.02, 0, 2.44], s3, { wait: .4 }], OFF.u[5], [-2.19, 2.27, -.785, .042, .28]);
    sq([s4, { wait: .8 }, [5.0, 0, 2.86], { wait: 2.4 }, [4.70, 0, 2.72], [4.51, 0, 2.42], [4.51, 0, 2.02], [4.80, 0, 1.96], { wait: 3 }, [5.10, 0, 1.97], [5.40, 0, 1.95], { wait: 1.6 }, [5.70, 0, 2.06], [5.74, 0, 2.48], { wait: 2.2 }, [5.62, 0, 2.80], [5.38, 0, 2.86], s4, { wait: .4 }], OFF.u[6], [5.35, 2.6, -.785, .075, .52]);
    const lamp = s => [...to(s * .66, 1.70, 1.24)], far = 6.9;
    bird(I, [[-3.0, G, Wz, 13, 'ground'], [-far, 2.9, 3.0, 9, 'far'], [5.35, 1.20, 2.6, 11, 'tree'], [far, 2.4, 3.4, 6, 'far'], [...lamp(-1), 9]], 0, '#8f959a', '#767d83');
    bird(I, [[-2.76, G, Wz - .03, 12, 'ground'], [-far, 2.6, 3.5, 12, 'far'], [-4.3, .85, 3.55, 9, 'tree'], [far, 2.7, 3.0, 4, 'far'], [...lamp(1), 11]], 0, '#a3a7a9', '#868c91', 1.05, -.25);
    bird(I, [[2.9, G, Wz + .02, 12, 'ground'], [4.60, 3.155, 3.45, 13], [-5.35, 1.20, 2.6, 12, 'tree'], [-far, 3.0, 2.8, 8, 'far'], [-2.19, .64, 2.27, 8, 'tree']], 1, '#d8d2c6', '#aaa294');
    bird(I, [[.05, G, 2.55, 12, 'ground'], [far, 3.3, 2.4, 8, 'far'], [-far, 2.9, 2.8, 15, 'far'], [4.48, 3.125, 3.455, 10]], 1, '#8f959a', '#767d83', 1.25);
    bird(I, [[4.4, G, Wz, 12, 'ground'], [2.84, .64, 2.27, 9, 'tree'], [far, 3.1, 3.2, 9, 'far'], [-far, 3.2, 2.6, 12, 'far'], [5.35, 1.22, 2.52, 9, 'tree']], 2, '#a3a7a9', '#868c91', 1.15);
    bird(I, [[-1.35, -.012, 3.58, 12, 'ground'], [-4.24, .84, 3.60, 10, 'tree'], [far, 2.8, 3.3, 8, 'far'], [...lamp(-1), 10]], 0, '#d8d2c6', '#aaa294', 1.1);
    bird(I, [[-4.1, G, Wz + .02, 12, 'ground'], [-5.30, 1.22, 2.66, 10, 'tree'], [-far, 3.1, 3.0, 9, 'far'], [4.40, 3.09, 3.46, 11]], 1, '#8f959a', '#767d83', 1.1);
    bird(I, [[3.62, G, Wz, 12, 'ground'], [2.90, .63, 2.32, 9, 'tree'], [far, 3.3, 2.8, 10, 'far'], [...lamp(1), 11]], 0, '#a3a7a9', '#868c91', 1.2);
    bird(I, [[far, 3.2, 2.6, 7, 'far'], [-far, 2.8, 3.1, 12, 'far'], [-2.13, .63, 2.32, 9, 'tree'], [far, 2.5, 3.5, 9, 'far'], [5.28, 1.21, 2.68, 10, 'tree']], 3, '#8f959a', '#767d83', 1.35); }

  return { step(isl, t, yaw = 0, w = 0) { turn = yaw; wind = w; for (const [i, f] of J) if (i === isl) f(t); }, count: J.length, WAYS, OFF, TB, TU, BIRDS, NAMES };
};
