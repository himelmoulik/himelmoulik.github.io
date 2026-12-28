/* Academic Journey: three campus models. Needs files/three.min.js and signs.js. Everything runs from this folder, without the internet. */
(function () {
const views = [...document.querySelectorAll('.view')], q0 = new URLSearchParams(location.search), calm = q0.has('still');      // ?still: no opening turn (for making pictures).  The one slow opening turn is kept for everybody: it is the only sign that the models can be turned
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }      // no 3D here: the still pictures stay
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.03;
renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .3)];      // the lawn looks like a thin plate
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xf3f7fa, 0x8d8a72, 1.55));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.8); sun.position.set(-8, 25, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -11, near: 1, far: 70 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(sun);
function mergeGeometries(L) {      // many small pieces into one, so that it runs smoothly
  let n = 0; L.forEach(g => n += g.attributes.position.count); const p = new Float32Array(n * 3), m = new Float32Array(n * 3); let o = 0;
  L.forEach(g => { p.set(g.attributes.position.array, o); m.set(g.attributes.normal.array, o); o += g.attributes.position.count * 3; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); return g;
}

/* ---------- helpers ---------- */
const mats = {};
const M = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .82, ...o }); };
// brick wall: thin mortar lines worked out from the position on the wall
const BR = {};
function brickM(c) {
  if (BR[c]) return BR[c];
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: .9 });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=transformed; vWn=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <color_fragment>', `#include <color_fragment>
      { float u = abs(vWn.z) > abs(vWn.x) ? vWp.x : vWp.z; float v = vWp.y / .046; float r = floor(v); float q = u / .125 + mod(r, 2.) * .5;
        float fv = fwidth(v), fu = fwidth(q); float lv = smoothstep(.0, .09 + fv, min(fract(v), 1. - fract(v))); float lu = smoothstep(.0, .035 + fu, min(fract(q), 1. - fract(q)));
        float tone = fract(sin(dot(vec2(floor(q), r), vec2(12.98, 78.2))) * 43758.5) - .5; float k = 1. - smoothstep(.35, 1.1, fv);
        if (abs(vWn.y) < .5) diffuseColor.rgb *= mix(1., mix(1.22, 1., lv * lu) * (1. + tone * .15), k); }`);
  };
  return BR[c] = m;
}
let PL = 0; const plant = f => (...a) => { PL++; const r = f(...a); PL--; return r; };      // everything made inside plant(...) moves in the wind
const add = (g, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, typeof m === 'string' ? M(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (PL) o.userData.plant = 1; p.add(o); return o; };
const B = (p, w, h, d, c, x, y, z) => add(new THREE.BoxGeometry(w, h, d), c, p, x, y + h / 2, z);          // y = bottom
const C = (p, r1, r2, h, c, x, y, z, s = 16) => add(new THREE.CylinderGeometry(r1, r2, h, s), c, p, x, y + h / 2, z);
const rrect = (w, d, r) => { const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
const slab = (p, w, d, h, r, c, x, y, z) => { const g = new THREE.ExtrudeGeometry(rrect(w, d, r), { depth: h, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return add(g, c, p, x, y, z); };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
// the name of a building, from signs.js:  w = width, x y z = its middle
const PICS = []; function label(p, k, w, x, y, z, tilt = 0) { const t = new THREE.TextureLoader().load(SIGNS[k][1], () => PICS.forEach(f => f())); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = add(new THREE.PlaneGeometry(w, w / SIGNS[k][0]), new THREE.MeshStandardMaterial({ map: t, roughness: .85, transparent: true }), p, x, y, z); o.rotation.x = tilt; o.castShadow = false; return o; }
const plants = [];
const reg = (p, kind, x, y, z, r) => plants.push({ p, kind, x, y, z, r });
function tree(p, x, z, s, col) {
  reg(p, 'tree', x, 1.2 * s, z, 1.02 * s);
  C(p, .07 * s, .12 * s, .9 * s, '#6b4a35', x, 0, z, 7);
  const m = M(col, { flatShading: true });
  [[0, 1.35, 0, .72], [.38, 1.1, .18, .48], [-.36, 1.15, -.12, .5], [.05, 1.12, .4, .42]].forEach(([a, b, c, r]) => { const o = add(new THREE.IcosahedronGeometry(r * s, 1), m, p, x + a * s, b * s, z + c * s); o.rotation.set(rnd() * 3, rnd() * 3, 0); });
}
// one feathery palm leaf: a folded ribbon that rises, then hangs down
function frond(len, wid, rise, droop) {
  const n = 7, P = [], at = t => [len * t * (1 - .12 * t * t), rise * t - droop * t * t, wid * Math.sin(Math.PI * Math.min(1, .12 + t * .88)) * (1 - t * .35)];
  for (let i = 0; i < n; i++) { const [z0, y0, w0] = at(i / n), [z1, y1, w1] = at((i + 1) / n); [-1, 1].forEach(k => { const a = [0, y0, z0], b = [0, y1, z1], c = [k * w0, y0 - w0 * .55, z0 + .04 * len], d = [k * w1, y1 - w1 * .55, z1 + .04 * len]; k > 0 ? P.push(...a, ...d, ...b, ...a, ...c, ...d) : P.push(...a, ...b, ...d, ...a, ...d, ...c); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const leafM = c => M(c, { side: THREE.DoubleSide, flatShading: true });
function crown(p, x, y, z, n, len, wid, cols) { for (let i = 0; i < n; i++) { const up = i % 3, o = add(frond(len * (.86 + rnd() * .22), wid, len * [.55, .3, .02][up], len * [.75, .78, .62][up]), leafM(cols[i % cols.length]), p, x, y, z); o.rotation.y = i / n * 6.283 + rnd() * .25; } }
function trunk(p, x, z, h, r0, r1, lean, c) { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * .1, h * .55, 0), new THREE.Vector3(lean, h, 0)); const n = 14; for (let i = 0; i < n; i++) { const a = cv.getPoint(i / n), b = cv.getPoint((i + 1) / n), t = i / n, o = add(new THREE.CylinderGeometry(r0 + (r1 - r0) * (t + 1 / n), (r0 + (r1 - r0) * t) * 1.06, a.distanceTo(b) * 1.04, 9), i % 2 ? c : '#7d6650', p, x + (a.x + b.x) / 2, (a.y + b.y) / 2, z); o.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y); } }
function palm(p, x, z, s) {
  reg(p, 'palm', x + .32 * s, 2.75 * s, z, 1.2 * s); reg(p, 'trunk', x + .15 * s, 1.2 * s, z, .3 * s);
  trunk(p, x, z, 2.85 * s, .13 * s, .075 * s, .32 * s, '#8d7358'); crown(p, x + .32 * s, 2.85 * s, z, 15, 1.2 * s, .17 * s, ['#3f7a4a', '#4f8c55', '#5c9a58']);
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(.085 * s, 8, 6), '#7c8f3f', p, x + .32 * s + Math.cos(i * 1.6) * .11 * s, 2.72 * s, z + Math.sin(i * 1.6) * .11 * s);
}
const bush = plant((p, x, z, r, c = '#5d8f58') => (reg(p, 'bush', x, r * .55, z, r * .95), add)(new THREE.IcosahedronGeometry(r, 1), M(c, { flatShading: true }), p, x, r * .55, z));
const lamp = (p, x, z) => { C(p, .035, .05, 1.15, '#23303a', x, 0, z, 8); add(new THREE.SphereGeometry(.11, 12, 10), M('#fff3cf', { emissive: '#ffdf94', emissiveIntensity: .7 }), p, x, 1.22, z); };

/* ---------- base: a plain model table ---------- */
const world = new THREE.Group(); scene.add(world);
const RAD = 2.1;      // round corners: the plates pass each other when they turn
const island = (x, w, d, c, zc = 0) => { const g = new THREE.Group(); g.position.x = x; world.add(g); slab(g, w, d, .9, RAD, c, 0, -1.0, zc); g.userData.rim = [w / 2 + .08, zc - d / 2 - .08, zc + d / 2 + .08]; return g; };
const bar = (p, a, b, r, c) => { const u = new THREE.Vector3(...a), w = new THREE.Vector3(...b), o = add(new THREE.CylinderGeometry(r, r, u.distanceTo(w), 10), c, p); o.position.copy(u).add(w).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.sub(u).normalize()); return o; };
function fern(p, x, z, s, c = '#3f6f3c') { const m = M(c, { flatShading: true }); for (let i = 0; i < 7; i++) { const g = new THREE.ConeGeometry(.055 * s, .62 * s, 4); g.translate(0, .28 * s, 0); const o = add(g, m, p, x, 0, z); o.rotation.set((rnd() - .5) * 1.5, i, (rnd() - .5) * 1.5); } }
function areca(p, x, z, s) { reg(p, 'areca', x, 1.5 * s, z, .8 * s); trunk(p, x, z, 1.5 * s, .05 * s, .035 * s, .04 * s, '#a89b78'); crown(p, x + .04 * s, 1.48 * s, z, 11, .78 * s, .1 * s, ['#6f9a45', '#5c8a41', '#82a94f']); }
tree = plant(tree); palm = plant(palm); fern = plant(fern); areca = plant(areca);

/* ---------- measured building parts ---------- */
const BOXES = p => (x0, x1, y0, y1, z0, z1, c) => B(p, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), c, (x0 + x1) / 2, y0, (z0 + z1) / 2);
// a wall with real openings: ops = [x0, x1, y0, y1]
function wall(p, x0, x1, y0, y1, zb, zf, ops, c) { const b = BOXES(p), ys = [...new Set([y0, y1, ...ops.flatMap(o => [o[2], o[3]])])].filter(y => y >= y0 && y <= y1).sort((a, d) => a - d);
  for (let i = 0; i < ys.length - 1; i++) { const a = ys[i], d = ys[i + 1]; if (d - a < 1e-4) continue; const cut = ops.filter(o => o[2] < d - 1e-5 && o[3] > a + 1e-5).sort((m, n) => m[0] - n[0]); let x = x0; cut.forEach(o => { if (o[0] > x + 1e-4) b(x, o[0], a, d, zb, zf, c); x = Math.max(x, o[1]); }); if (x < x1 - 1e-4) b(x, x1, a, d, zb, zf, c); } }
// slates: thin courses with a little change of tone
const SL = {}; function slateM(c) { if (SL[c]) return SL[c]; const m = new THREE.MeshStandardMaterial({ color: c, roughness: .92, side: THREE.DoubleSide, flatShading: true });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=transformed; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <color_fragment>', `#include <color_fragment>
      { float v = vWp.y / .040, r = floor(v), u = (abs(vWn.x) > abs(vWn.z) ? vWp.z : vWp.x) / .105 + mod(r, 2.) * .5, fv = fwidth(v), k = 1. - smoothstep(.4, 1.3, fv); float l = smoothstep(0., .16 + fv, fract(v)); float t = fract(sin(dot(vec2(floor(u), r), vec2(12.98, 78.2))) * 43758.5) - .5; diffuseColor.rgb *= mix(1., mix(.80, 1.03, l) * (1. + t * .17), k); }`); }; return SL[c] = m; }
const poly = (p, m, tris) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3)); g.computeVertexNormals(); return add(g, m, p); };
const quad = (a, b, c, d) => [a, b, c, a, c, d];

/* ===== 1. Notre Dame College, Dhaka: Archbishop Ganguly Bhaban, measured from photos (one floor = 1) ===== */
const ndc = island(-15.2, 15.6, 9.1, '#9fb67e');
{
  const g = new THREE.Group(); g.position.set(-3.98, 0, -1.55); g.scale.setScalar(1.001); ndc.add(g); const b = BOXES(g);
  const brick = brickM('#9a5f50'), brick2 = brickM('#8a5245'), pale = '#ccd3d5', white = '#e9e8e3', steel = '#4a3f38', dark = '#2c2f31', cur = '#a79f90', deep = '#5b4a43', soffit = '#cfcdc6';
  const Dp = 3.1, L = 3.63, XM = 5.34, S = 6.33, R = 7.86, N = 6, P = .36;
  const grid = (x0, x1, y0, y1, z, nx, ny, back) => { b(x0, x1, y0, y1, z - .03, z, back); for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; b(x - .008, x + .008, y0, y1, z, z + .018, steel); } for (let i = 0; i <= ny; i++) { const y = y0 + (y1 - y0) * i / ny; b(x0, x1, y - .008, y + .008, z, z + .018, steel); } };
  // --- left: brick wall; each floor has two wide windows and one narrow, each with a low strip of small panes above it
  const W3 = [[.60, 1.50, 9], [1.64, 2.53, 9], [2.93, 3.26, 3]], ops = []; for (let f = 0; f < N; f++) W3.forEach(([a, c]) => ops.push([a, c, f + .33, f + .70], [a, c, f + .75, f + .96]));
  wall(g, 0, L, 0, N + P, -.2, 0, ops, brick); b(.05, L, 0, N - .03, -Dp + .1, -.24, deep); b(0, .2, 0, N + P, -Dp, -.2, brick2); b(0, L, 0, N + P, -Dp, -Dp + .15, brick2);
  for (let f = 0; f < N; f++) W3.forEach(([a, c, n], k) => { const open = (f * 5 + k * 3) % 7 === 2; grid(a, c, f + .33, f + .70, -.17, n, 3, open ? dark : cur); if (!open) for (let i = 0; i < n; i += 3) b(a + (c - a) * (i + .15) / n, a + (c - a) * (i + .8) / n, f + .34, f + .69, -.172, -.166, '#8f887b'); grid(a, c, f + .75, f + .96, -.17, n, 2, '#66706f');
    b(a - .03, c + .03, f + .695, f + .755, -.2, .045, brick2); b(a - .03, c + .03, f + .285, f + .33, -.2, .03, brick2); b(a - .03, c + .03, f + .96, f + 1.0, -.02, .018, brick2); });
  // --- middle: two bays. First and second floor: open corridors with pale beams; third: steel windows; fourth: open; fifth: low windows
  const cols = [L, (L + XM) / 2, XM], bays = [[L, (L + XM) / 2 - .08], [(L + XM) / 2 + .08, XM - .08]];
  cols.slice(1).forEach(x => b(x - .08, x + .08, x === XM ? 0 : 1, N, -.3, .04, brick)); b(L, XM, N - .0, N + P, -.2, .0, brick); b(L, XM, 1, N, -Dp, -1.25, deep); b(L, XM, N - .02, N + .03, -Dp + .1, -.22, soffit);
  bays.forEach(([a, c], k) => {
    for (let f = 1; f < N; f++) { const y = f; b(a, c, y - .0, y + .02, -1.25, -.06, soffit);
      if (f < 3) { b(a, c, y, y + .20, -.14, -.02, brick); b(a, c, y + .20, y + .26, -.18, .03, pale); b(a, c, y + .65, y + .72, -.2, .02, pale); b(a, c, y + .925, y + 1.0, -.3, .03, pale); b(a, c, y + .74, y + .925, -.9, -.86, soffit);
        b(a + .06, a + .36, y + .02, y + .62, -1.26, -1.2, k ? '#6d3a30' : dark); grid(a + .44, c - .03, y + .26, y + .60, -1.2, 5, 2, '#59625a'); }
      if (f === 3) { wall(g, a, c, y, y + 1, -.2, 0, [[a + .03, c - .03, y + .30, y + .87]], brick); grid(a + .03, c - .03, y + .30, y + .60, -.15, 9, 2, '#6e7c80'); b(a + .03, c - .03, y + .60, y + .655, -.2, -.05, pale); grid(a + .03, c - .03, y + .655, y + .87, -.15, 9, 2, '#7d8a8c'); }
      if (f === 4) { wall(g, a, c, y, y + 1, -.2, 0, [[a + .02, c - .02, y + .28, y + .88]], brick); b(a, c, y + .60, y + .66, -.2, -.04, '#aab3b6'); b(a, c, y + .88, y + .9, -1.2, -.2, soffit); }
      if (f === 5) { wall(g, a, c, y, y + 1, -.2, 0, [[a + .03, c - .03, y + .34, y + .83]], brick); grid(a + .03, c - .03, y + .34, y + .56, -.15, 9, 2, '#7d8a8c'); b(a + .03, c - .03, y + .56, y + .64, -.2, -.05, '#aab3b6'); b(a + .03, c - .03, y + .64, y + .83, -.2, -.17, '#54595b'); } } });
  // --- right: concrete frame with the open stair, floor beams that run past the columns, brick panels between pale strips
  const Z = .06, top = N + .74; b(XM + .08, S, 0, N, -Dp, -1.35, '#6d625a'); [XM + .15, S - .07].forEach(x => b(x - .07, x + .07, 0, top, -.34, Z, pale));
  b(S, R, 0, top - .02, -Dp, -.02, brick); [S + .765, R - .07].forEach(x => b(x - .07, x + .07, 0, top, -.2, Z, pale)); b(R - .06, R, 0, top, -Dp, 0, brick2); b(XM + .08, S, N + .04, top - .02, -Dp, -.02, brick);
  for (let f = 1; f <= N; f++) { b(XM + .02, R + .12, f - .055, f + .035, -.5, .3, pale); [XM + .15, S - .07, R - .07].forEach(x => b(x - .085, x + .085, f - .17, f + .035, -.1, .42, pale)); b(XM + .08, S, f - .03, f, -1.35, -.3, soffit); }
  for (let f = 0; f < N; f++) { if (f) { b(XM + .22, S - .14, f + .03, f + .235, -.16, -.02, brick); b(XM + .22, S - .14, f + .235, f + .285, -.2, .02, pale); } const o = add(new THREE.BoxGeometry(.9, .07, .55), '#cdbb93', g, (XM + S) / 2, f + .62, -.95); o.rotation.z = (f % 2 ? 1 : -1) * .5; }
  b(XM + .02, R + .04, top, top + .05, -Dp, Z + .02, pale); b(XM + .1, R - .06, top - .1, top - .06, -Dp + .1, -.1, soffit);
  // roof edge, stair room
  b(-.03, XM, N + P, N + P + .045, -.24, .04, white); b(-.03, .2, N + P, N + P + .045, -Dp, .04, white); b(-.03, XM, N + P, N + P + .045, -Dp - .03, -Dp + .18, white); b(.15, L, N - .02, N + .03, -Dp + .1, -.15, soffit); b(4.0, 5.25, N, N + .95, -2.7, -1.3, '#cdc0a5'); b(3.93, 5.32, N + .95, N + 1.02, -2.78, -1.22, pale);
  // --- entrance: deep pale canopy, one brick column with a pale foot, a passage through the house
  b(3.23, 5.83, .79, 1.0, -.1, 1.02, pale); b(3.29, 5.77, 1.0, 1.02, -.04, .96, '#bfc6c7'); b(3.3, 5.76, .775, .79, 0, .95, white); label(g, 'ndc', 1.32, 4.53, .893, 1.025); const mx = (L + XM) / 2; b(mx - .09, mx + .09, .15, .79, .42, .62, brick); b(mx - .1, mx + .1, 0, .16, .41, .63, pale); b(XM - .02, XM + .22, 0, .79, .02, .82, pale);
  b(L, XM, 0, .8, -1.3, -1.26, '#3d4540'); [L + .1, L + .62, mx, XM - .5].forEach(x => b(x - .045, x + .045, 0, .8, -1.1, -1.0, pale)); b(L + .05, L + .09, .05, .7, -.95, -.1, brick2); b(XM - .5, XM - .1, .3, .66, -.99, -.97, '#9fb0a4');
  [[1.05, .035], [.95, .07], [.85, .105]].forEach(([z, y]) => b(L - .05, XM + .1, 0, y, -1.2, z, '#c3baab')); b(XM + .3, S - .2, .32, .72, -.04, -.0, dark); b(XM + .22, S - .14, 0, .3, -.16, -.02, brick);
  // climbers on the canopy corners, planted bed with brick edge, pots, flag pole
  [[3.42, .5], [3.62, .28], [5.62, .45], [5.74, .2]].forEach(([x, z]) => { for (let i = 0; i < 7; i++) add(new THREE.IcosahedronGeometry(.055 + rnd() * .05, 0), M('#6d8a4a', { flatShading: true }), g, x + (rnd() - .5) * .3, 1.07 + rnd() * .16, z + (rnd() - .5) * .3); });
  b(-.1, 3.15, 0, .08, .78, .86, brick2); b(-.1, 3.15, 0, .05, 0, .8, '#5b4a37'); for (let i = 0; i < 26; i++) fern(g, .02 + i * .122, .28 + (i % 3) * .17, .62 + rnd() * .25, i % 2 ? '#2f5f34' : '#3f7140'); add(new THREE.IcosahedronGeometry(.27, 1), M('#2f5735', { flatShading: true }), g, 2.35, .25, .52);
  for (let i = 0; i < 6; i++) { C(g, .06, .045, .11, '#b8552f', S + .12 + i * .25, 0, .36, 10); fern(g, S + .12 + i * .25, .36, .42, '#7d9c46'); } C(g, .014, .014, 2.4, '#d8d8d4', 3.12, 0, 1.0, 6);
  // paved yard and planting, clear of the walls
  B(ndc, 8.9, .03, 1.7, '#c9bda6', 0, -.022, .75); B(ndc, 2.7, .03, 2.9, '#c9bda6', .55, -.022, 2.95);
  palm(ndc, -4.75, 1.7, .95); palm(ndc, 4.7, 1.9, .92); palm(ndc, 6.35, -1.9, .85); tree(ndc, -6.05, -.6, .92, '#3f6b3c'); tree(ndc, -6.25, 2.15, .68, '#6f9a45'); tree(ndc, -5.35, -3.1, .8, '#557f45'); tree(ndc, 6.1, 1.35, .78, '#3f6b3c'); tree(ndc, 5.15, -3.2, .74, '#557f45');
  tree(ndc, -2.45, 3.1, .56, '#3f6b3c'); tree(ndc, 3.35, 3.1, .52, '#6f9a45'); areca(ndc, -3.75, 3.1, .62); areca(ndc, 5.0, 3.1, .6);
  for (let i = 0; i < 6; i++) bush(ndc, -3.75 + i * .5, 1.95, .17, i % 2 ? '#4f7f4b' : '#5d8f58'); for (let i = 0; i < 4; i++) bush(ndc, 2.25 + i * .5, 1.95, .17, i % 2 ? '#5d8f58' : '#4f7f4b'); for (let x = -6.75; x < 6.8; x += .45) if (Math.abs(x - .55) > 1.6) bush(ndc, x, 3.95, .165, Math.round(x * 2) % 2 ? '#4f8148' : '#649350');
}

/* ===== 2. BUET, Dhaka: Dr. Jamilur Reza Choudhury Civil Engineering Building, seen from its entrance side, measured from photos.
   From left to right: a wing, the white tower with round corners, the strip of open stair landings, the bay with the entrance, a second wing.
   Each wing has ONE column of open balconies; above the entrance there are only windows.  NB = bays in each wing (the real ones are longer), BAL = the bay with the balconies, counted from the outer end ===== */
const SX = .86;      // BUET and Castleman are a little shorter in length than in reality, so that everything on them is shown larger
const NB = 4, BAL = 2, bw = 1.42, SW = .74, TW = 2.15, BL = (2 * NB + 1) * bw + SW + TW;
const buet = island(-.4, BL * SX + .4, 8.1,  '#8fae70', .12);
{
  const g = new THREE.Group(); g.position.set(0, 0, -1.35); g.scale.set(SX, 1.001, .78); buet.add(g); const b = BOXES(g);
  const paint = '#e2dac9', paint2 = '#cfc5b0', panel = '#ded5c3', fin = '#e9e5da', red = brickM('#8a4a42'), dash = '#9a8a76', glass = '#33424a', glass2 = '#465761', bar1 = '#8f9698', white = '#f1eee6', tow = '#f7f4ed', dark = '#2f3437', in1 = '#b9ab96', in2 = '#8d7f6e';
  const gh = .80, fh = .675, cw = .062, Dp = 3.3, yl = f => f ? gh + (f - 1) * fh : 0, yF = yl(5), yb = yF + .88 * fh, yr = yF + 1.95 * fh, lean = Math.atan2(.46, .82 * fh);      // ground floor, four window floors, the floor with the fins, a low attic
  const win = (x, y0, y1, w, k) => { b(x - w / 2, x + w / 2, y0, y1, 0, .012, k ? glass2 : glass); for (let i = 0; i <= 4; i++) b(x - w / 2 + w * i / 4 - .007, x - w / 2 + w * i / 4 + .007, y0, y1, .012, .026, bar1); b(x - w / 2, x + w / 2, y0 + (y1 - y0) * .68, y0 + (y1 - y0) * .68 + .014, .012, .026, bar1); };
  // one hanging box: a ledge, a panel in front of it, thick square ends
  const box = (x, y, w) => { b(x - w / 2, x + w / 2, y - .05, y, 0, .5, paint2); b(x - w / 2 + .03, x + w / 2 - .03, y - .425 * fh, y - .05, .37, .45, panel); b(x - w / 2, x + w / 2, y - .055, y + .012, .45, .5, paint); [-1, 1].forEach(s => b(x + s * (w / 2 - .035), x + s * w / 2, y - .26 * fh, y, .2, .5, paint)); };
  const cooler = (x, y) => { b(x - .1, x + .1, y, y + .115, .02, .14, '#e9e9e5'); C(g, .045, .045, .01, '#7c8284', x - .01, y + .055, .145, 12).rotation.x = Math.PI / 2; };
  function wing(X, n, bal, ent) { const E = X + n * bw, ops = []; const at = i => X + i * bw;
    if (bal >= 0) ops.push([at(bal) + cw, at(bal + 1) - cw, yl(1), yF - .02]); if (ent >= 0) ops.push([at(ent) + cw, at(ent + 1) - cw, 0, gh - .06]);
    b(X, E, 0, yr, -Dp, -1.3, dash); b(X, X + .1, 0, yr, -1.3, -.12, dash); b(E - .1, E, 0, yr, -1.3, -.12, dash); [X - .03, E].forEach(x => { b(x, x + .03, 0, yr, -Dp, .04, paint2); for (let f = 1; f <= 6; f++) b(x - .012, x + .042, yl(f) - .035, yl(f) + .035, -Dp, .04, paint); }); wall(g, X, E, 0, yr, -.13, 0, ops, dash);
    for (let i = 0; i < n; i++) { const x0 = at(i), xc = x0 + bw / 2, B0 = i === bal, En = i === ent;
      for (let f = 0; f <= 4; f++) { const y = yl(f); if (B0 && f) continue; if (En && !f) continue;
        if (!f) { b(x0 + cw, x0 + bw - cw, 0, .17, 0, .03, red); b(x0 + cw, x0 + bw - cw, .17, .195, 0, .045, paint); b(x0 + cw, x0 + bw - cw, .60, gh - .06, 0, .02, red); [-.25, .25].forEach((k, j) => win(xc + k * bw, .20, .58, .36, (i + j) % 3 === 0)); b(xc - .016, xc + .016, .195, .60, 0, .04, paint); if (i % 3 === 1) cooler(xc + .3, .62); }
        else { b(x0 + cw, x0 + bw - cw, y + .02, y + .215 * fh, 0, .022, red); b(x0 + cw, x0 + bw - cw, y + .215 * fh, y + .245 * fh, 0, .045, paint); [-.25, .25].forEach((k, j) => win(xc + k * bw, y + .25 * fh, y + .80 * fh, .35, (i * 3 + f + j) % 4 === 0)); if ((i * 5 + f * 3) % 6 === 2) cooler(xc + (f % 2 ? .02 : -.3), y + .02 + .215 * fh); } }
      // the two lower rows are one wide box in each bay, the three upper rows two small ones
      for (let r = 1; r <= 5; r++) { if (B0 && r < 5) continue; if (En && r === 1) { b(x0 + cw, x0 + bw - cw, gh - .05, gh, 0, .5, paint2); continue; } if (r < 3) box(xc, yl(r), bw - .2); else [-.245, .245].forEach(k => box(xc + k * bw, yl(r), .62)); }
      // fins: eleven slim leaning fins below a deep band; attic windows, set back
      b(x0 + cw, x0 + bw - cw, yF + .01, yF + .21 * fh, 0, .02, red); b(x0 + cw, x0 + bw - cw, yF + .21 * fh, yF + .235 * fh, 0, .035, paint); b(x0 + cw + .03, x0 + bw - cw - .03, yF + .25 * fh, yb, 0, .012, glass); for (let k = 0; k < 7; k++) b(x0 + .16 + k * .182, x0 + .172 + k * .182, yF + .25 * fh, yb, .012, .024, bar1);
      for (let k = 0; k < 11; k++) { const o = add(new THREE.BoxGeometry(.03, Math.hypot(.82 * fh, .46), .15), fin, g, x0 + .13 + k * (bw - .26) / 10, yF + .47 * fh, .36); o.rotation.x = lean; }
      b(x0 + .022, x0 + bw - .022, yb, yb + .60 * fh, .50, .66, i % 2 ? paint : '#dfd6c4'); b(x0 + .022, x0 + bw - .022, yb, yb + .05, .02, .62, paint2); b(x0 + .022, x0 + bw - .022, yb + .585 * fh, yb + .605 * fh, .46, .67, white);
      [-.25, .25].forEach((k, j) => win(xc + k * bw, yF + 1.45 * fh, yF + 1.85 * fh, .36, j));
      // open balconies: a deep, shaded room with one column, a door behind, and a straight railing with thick posts
      if (B0) { const a = x0 + cw, c = x0 + bw - cw; b(a, c, yl(1), yF, -1.29, -1.24, in2); for (let f = 1; f <= 4; f++) { const y = yl(f); b(a, c, y - .075, y, -1.25, .24, paint2); b(a, c, y - .09, y + .02, .2, .27, white); b(xc - .05, xc + .05, y, y + fh - .075, -.78, -.68, in1); b(a + .1, a + .4, y, y + .74 * fh, -1.24, -1.21, dark); b(xc + .14, c - .08, y + .28 * fh, y + .74 * fh, -1.24, -1.21, '#59656a'); b(a, c, y + .225, y + .265, .185, .275, white); for (let k = 0; k <= 11; k++) { const x = a + .03 + k * (c - a - .06) / 11; b(x - .017, x + .017, y, y + .23, .205, .255, white); } } b(a, c, 0, .02, 0, .01, paint); }
      if (En) entrance(x0, xc); }
    // columns with small twin brackets under every row of boxes
    for (let i = 0; i <= n; i++) { const x = at(i); b(x - cw, x + cw, 0, yF + .9 * fh, 0, .15, paint); b(x - .06, x + .06, yb - .05, yb + .56 * fh, 0, .47, paint2); b(x - .05, x + .05, yb + .2, yr, 0, .05, paint); for (let r = 1; r <= 5; r++) [-1, 1].forEach(s => { const k = s < 0 ? i - 1 : i; if (k < 0 || k >= n || (k === bal && r < 5)) return; b(x + s * .012, x + s * .05, yl(r) - .24 * fh, yl(r), .13, .47, paint); }); }
    // sloping roof edge
    const x0 = X - .04, x1 = E + .04, S = M(paint, { side: THREE.DoubleSide }), h = yr + .52 * fh; poly(g, S, [quad([x0, yr, .5], [x1, yr, .5], [x1, h, .14], [x0, h, .14]), [[x0, yr, .5], [x0, h, .14], [x0, yr, -.1]], [[x0, h, .14], [x0, h, -.1], [x0, yr, -.1]], [[x1, yr, .5], [x1, h, .14], [x1, yr, -.1]], [[x1, h, .14], [x1, h, -.1], [x1, yr, -.1]]]);
    b(x0, x1, yr - .03, yr + .005, -.1, .5, paint2); b(x0, x1, yr, h, .02, .15, paint2); [x0, x1 - .14].forEach(x => b(x, x + .14, yr, h, -Dp, .1, paint2)); b(x0, x1, yr, h, -Dp, -Dp + .14, paint2); b(X, E, yr, yr + .2, -Dp + .1, -.02, '#d2cabb'); }
  // the entrance: a wide flat canopy with the name board, a shallow arch behind it, a passage through the house
  function entrance(x0, xc) { const a = x0 + cw, c = x0 + bw - cw; b(a, c, 0, gh, -1.25, -1.2, '#4a4f50'); [-.27, .27].forEach(k => { b(xc + k - .2, xc + k + .2, .06, .6, -1.2, -1.17, dark); b(xc + k - .14, xc + k + .14, .1, .54, -1.17, -1.16, '#aebcb9'); }); b(xc - .05, xc + .05, .06, .74, -.75, -.65, in1); [[.34, .03], [.2, .06]].forEach(([z, y]) => b(a - .04, c + .04, 0, y, -1.2, z, '#c9c1b2'));
    const q = new THREE.Shape(); q.moveTo(a, .50); q.lineTo(a, gh - .05); q.lineTo(c, gh - .05); q.lineTo(c, .50); q.lineTo(c - .2, .50); q.quadraticCurveTo(xc, .70, a + .2, .50); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: .1, bevelEnabled: false, curveSegments: 20 }), paint, g, 0, 0, .02);
    b(x0 - .14, x0 + bw + .14, .47, .56, 0, 1.12, paint); b(x0 - .16, x0 + bw + .16, .545, .575, -.0, 1.14, paint2); [x0 + .02, x0 + bw - .02].forEach(x => b(x - .07, x + .07, 0, .47, .82, .96, paint)); b(xc - .95, xc + .95, .575, .575 + 1.9 / SIGNS.buet[0], 1.05, 1.1, '#7b2632'); label(g, 'buet', 1.9, xc, .575 + .95 / SIGNS.buet[0], 1.103); }
  const X0 = -BL / 2, Xt = X0 + NB * bw, Xs = Xt + TW, Xb = Xs + SW; wing(X0, NB, BAL, -1); wing(Xb, NB + 1, NB - BAL, 0);
  // the strip of stair landings: open and dark, half a floor apart from the rooms; panes in front of the two upper ones
  b(Xs, Xb - .06, 0, yr + .3, -Dp, -1.0, in2); b(Xb - .15, Xb - .06, 0, yr + .3, -1.0, -.16, tow); for (let k = 0; k <= 7; k++) { const y = -.1 + k * fh, y0 = Math.max(0, y); b(Xs - .1, Xb - .06, y0, y + .36, -.3, -.16, tow); b(Xs - .1, Xb - .06, y + .34, y + .37, -.32, -.12, white); if (k < 7) { b(Xs - .1, Xb - .06, y + .37, y + fh, -.98, -.94, dark); if (k > 4) { b(Xs, Xb - .15, y + .37, y + fh, -.24, -.22, '#5d6d74'); for (let i = 1; i < 4; i++) b(Xs + i * .15, Xs + .012 + i * .15, y + .37, y + fh, -.22, -.21, bar1); } } } b(Xs - .1, Xb - .06, yr + .02, yr + .42, -.9, -.16, tow);
  // the tower: plain, taller, round corners, standing well forward; narrow slits on its side; a white room, rails and masts on top
  const th = yr + .98 * fh; slab(g, TW - .16, 4.3, th - .16, .52, tow, (Xt + Xs) / 2, .08, -1.05); for (let f = 0; f < 6; f++) { b(Xt - .012, Xt + .02, yl(f) + .28, yl(f) + .56, .3, .44, glass); b(Xs - .02, Xs + .012, yl(f) + .28, yl(f) + .56, .42, .56, glass); }
  b(Xt + .1, Xs - .15, th, th + .42, -2.7, -.9, white); b(Xt + .03, Xs - .08, th + .42, th + .48, -2.78, -.82, paint); [[.1, .55], [.38, .82], [.65, .62]].forEach(([k, h]) => { C(g, .012, .012, h, '#8a8f92', Xt + k * TW, th + .48, -1.8, 6); b(Xt + k * TW - .03, Xt + k * TW + .03, th + .48 + h * .55, th + .48 + h, -1.8, -1.77, '#dfe2e2'); }); [X0 + 1.6, Xb + 3.6].forEach(x => { b(x, x + 1.5, yr, yr + .52, -2.6, -1.4, '#d9d1c0'); b(x - .07, x + 1.57, yr + .52, yr + .58, -2.68, -1.32, paint); });
  // building, then the garden right in front of it, then the road; one straight way leads through the garden to the entrance
  const xe = (Xb + bw / 2) * SX, xt = Xt * SX, xs = Xs * SX, W2 = BL / 2 * SX + .22, road = '#cbbfa9'; B(buet, BL * SX - 1.5, .03, .8, road, 0, -.022, 3.5); B(buet, 1.75, .03, 4.2, road, xe, -.022, 1.3);
  tree(buet, -W2 + .75, 1.55, .74, '#3f6b3c'); tree(buet, W2 - .7, 1.6, .70, '#5d8f4b'); tree(buet, xe + 1.75, 2.3, .46, '#7ea04a'); palm(buet, xt + .55, 1.75, .78); palm(buet, W2 - 2.25, 1.95, .70); palm(buet, -W2 + 2.05, 1.95, .70);
  [[xt + 1.55, 1.35, .74], [xt - .55, 1.55, .62], [xs - .2, 2.3, .58], [-W2 + 3.35, 2.35, .56], [xe + 2.75, 1.6, .62], [W2 - 1.35, 2.45, .54]].forEach(p => areca(buet, ...p));
  for (let x = -W2 + .25; x < W2 - .1; x += .43) if (Math.abs(x - xe) > 1.05) bush(buet, x, 2.98, .165, Math.round(x * 2) % 2 ? '#4f8148' : '#649350'); for (let x = -W2 + .45; x < W2 - .3; x += .56) if (Math.abs(x - xe) > 1.15 && (x < xt - .2 || x > xs + .2)) bush(buet, x, -.02, .15, '#5d8f4b');
  [[-5.6, .75, .2], [-3.9, 1.0, .17], [-2.9, .7, .19], [-1.0, .95, .18], [3.5, .85, .18], [4.7, 1.15, .2], [5.9, .8, .17], [-4.7, 1.75, .16], [4.0, 2.2, .16]].forEach(([x, z, r]) => bush(buet, x * SX, z, r, '#7ea04a'));
}
/* ===== 3. University of Connecticut: Francis L. Castleman Building, measured from the front photo (half of the main house = 4.85) ===== */
const uconn = island(15.4, 14.3 * SX, 7.75, '#86ab62', -.65);
{
  const g = new THREE.Group(), K = .93; g.position.set(0, -.12 * K, -.95); g.scale.set(K * SX, K, K * .85); uconn.add(g); const b = BOXES(g);
  const brick = brickM('#7d5046'), brick2 = brickM('#6f463d'), stone = '#d6ccba', stone2 = '#c8bca7', stone3 = '#b7a98f', trim = '#ded5c4', slate = slateM('#62666e'), frame = '#cfd0c6', iron = '#1f2224', lit = '#b4c2c5', dk = '#36434a';
  const y = { belt: .435, floor: .575, sill1: .80, w1: .84, t1: 1.46, sill2: 1.83, w2: 1.87, t2: 2.48, wall: 2.52, eave: 2.72 }, D = 4.4, ww = .30;
  // --- one metal window: narrow side lights, a wide middle, a heavier bar half way; the blinds hang at different heights
  let seed = 3; const r1 = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const win = (x, y0, y1, w, z, ax) => { const P = ax ? new THREE.Group() : g; if (ax) { P.position.set(ax[0], 0, ax[1]); P.rotation.y = ax[2]; g.add(P); } const c = BOXES(P), h = y1 - y0, s = y0 + h * (.30 + .34 * r1()), L = x - w / 2, Rr = x + w / 2; c(L, Rr, y0, s, z - .03, z, dk); c(L, Rr, s, y1, z - .03, z, lit);
    [[L, L + .016], [Rr - .016, Rr], [L + w * .235, L + w * .235 + .011], [Rr - w * .235 - .011, Rr - w * .235]].forEach(([a, d]) => c(a, d, y0, y1, z, z + .02, frame)); [[0, .018], [.5, .022], [.86, .011]].forEach(([k, t]) => c(L, Rr, y0 + h * k, y0 + h * k + t, z, z + .021, frame)); c(L, Rr, y1 - .016, y1, z, z + .02, frame); [.25, .68].forEach(k => { c(L, L + w * .235, y0 + h * k, y0 + h * k + .009, z, z + .018, frame); c(Rr - w * .235, Rr, y0 + h * k, y0 + h * k + .009, z, z + .018, frame); }); };
  const lintel = (x, yb, w, z, P = g) => { const q = new THREE.Shape(); q.moveTo(-w / 2 - .012, 0); q.lineTo(w / 2 + .012, 0); q.lineTo(w / 2 + .055, .095); q.lineTo(-w / 2 - .055, .095); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false }), stone, P, x, yb, z - .012); };
  const sill = (x, yt, w, z) => b(x - w / 2 - .035, x + w / 2 + .035, yt - .042, yt, z - .1, z + .04, stone);
  const quoin = (x, s, y0, y1, z) => { const h = .121; for (let i = 0, q = y0; q < y1 - .02; i++, q += h) b(x, x + s * (i % 2 ? .105 : .178), q + .004, Math.min(q + h - .004, y1), z - .12, z + .016, stone); };
  const dent = (x0, x1, yy, z) => { const k = Math.round((x1 - x0) / .085); for (let i = 0; i < k; i++) { const x = x0 + (i + .5) * (x1 - x0) / k; b(x - .02, x + .02, yy - .035, yy, z - .03, z + .02, trim); } };
  const cornice = (x0, x1, z0, z1) => { b(x0 - .04, x1 + .04, y.wall, y.wall + .07, z0 - .04, z1 + .05, stone); b(x0 - .1, x1 + .1, y.wall + .07, y.wall + .14, z0 - .1, z1 + .12, trim); b(x0 - .17, x1 + .17, y.wall + .14, y.eave, z0 - .17, z1 + .19, trim); };
  // a gable front: raking cornice with small blocks, round window with a stone ring
  const gable = (xc, hw, h, z, face, ring) => { const e = y.eave, q = new THREE.Shape(); q.moveTo(-hw, 0); q.lineTo(hw, 0); q.lineTo(0, h); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: .1, bevelEnabled: false }), face, g, xc, e - .02, z - .1); const an = Math.atan2(h, hw), Ln = Math.hypot(hw, h);
    [-1, 1].forEach(s => { [[.075, .12, .09], [.05, .2, .15]].forEach(([t, dz, up]) => { const o = add(new THREE.BoxGeometry(Ln + .12, t, .1 + dz), trim, g, xc + s * (hw / 2 + .02), e + h / 2 + up - .06, z - .02 + dz / 2); o.rotation.z = -s * an; }); const k = Math.round(Ln / .098); for (let i = 1; i < k; i++) { const u = i / k, o = add(new THREE.BoxGeometry(.05, .045, .07), trim, g, xc + s * hw * (1 - u), e + h * u - .055, z + .03); o.rotation.z = -s * an; } });
    [[ring + .055, trim, .03], [ring + .02, stone3, .045], [ring, '#6f93a3', .055]].forEach(([R, c, dz]) => { const o = add(new THREE.CylinderGeometry(R, R, .03, 40), c, g, xc, e + h * .43, z + dz); o.rotation.x = Math.PI / 2; }); for (let i = 0; i < 4; i++) { const o = add(new THREE.BoxGeometry(ring * 2, .009, .01), frame, g, xc, e + h * .43, z + .075); o.rotation.z = i * Math.PI / 4; } const t2 = add(new THREE.TorusGeometry(ring * .45, .005, 6, 24), frame, g, xc, e + h * .43, z + .075); };
  // --- main house: on each side of the middle, five windows in a row and one alone near the corner; plain eaves
  const X6 = [1.765, 2.22, 2.69, 3.155, 3.62, 4.33], ops = []; [-1, 1].forEach(s => X6.forEach(x => { ops.push([s * x - ww / 2, s * x + ww / 2, y.w1, y.t1], [s * x - ww / 2, s * x + ww / 2, y.w2, y.t2]); }));
  wall(g, -4.85, 4.85, y.floor, y.wall, -.14, 0, ops, brick); wall(g, -4.85, 4.85, 0, y.belt, -.14, 0, [-1, 1].flatMap(s => X6.map(x => [s * x - .15, s * x + .15, .02, .40])), brick2); b(-4.85, 4.85, 0, y.wall, -D, -.16, brick2); b(-4.89, 4.89, y.belt, y.floor, -D - .03, .045, stone); cornice(-4.85, 4.85, -D, 0);
  [-1, 1].forEach(s => { X6.forEach(x => { win(s * x, y.w1, y.t1, ww, -.09); win(s * x, y.w2, y.t2, ww, -.09); lintel(s * x, y.t1, ww, 0); sill(s * x, y.w1, ww, 0); sill(s * x, y.w2, ww, 0); b(s * x - .15, s * x + .15, .02, .4, -.12, -.09, dk); [-.15, -.05, .05, .14].forEach(k => b(s * x + k, s * x + k + .012, .02, .4, -.09, -.07, frame)); b(s * x - .15, s * x + .15, .2, .213, -.09, -.07, frame); b(s * x - .19, s * x + .19, .40, .435, -.02, .03, stone); }); quoin(s * 4.85, -s, y.floor, y.wall, 0); quoin(s * 1.385, s, y.floor, y.wall, 0); });
  // slate roof: hipped, with the raised slate boxes behind, vents
  const hip = (x0, x1, z0, z1, e, h, rx, rz) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, A = [x0, e, z1], Bq = [x1, e, z1], Cq = [x1, e, z0], Dq = [x0, e, z0], R1 = [cx - rx, e + h, cz + rz], R2 = [cx + rx, e + h, cz + rz], R3 = [cx + rx, e + h, cz - rz], R4 = [cx - rx, e + h, cz - rz]; poly(g, slate, [quad(A, Bq, R2, R1), quad(Bq, Cq, R3, R2), quad(Cq, Dq, R4, R3), quad(Dq, A, R1, R4), quad(R1, R2, R3, R4)]); };
  hip(-5.04, 5.04, -D - .19, .2, y.eave, .94, 2.75, .02); b(-2.78, 2.78, y.eave + .915, y.eave + .955, -D / 2 - .03, -D / 2 + .05, '#54585f'); [-1, 1].forEach(s => { b(s * 3.2, s * 4.75, y.eave, y.eave + .62, -4.9, -3.3, slate); b(s * 3.15, s * 4.8, y.eave + .62, y.eave + .655, -4.95, -3.25, '#4c5057'); hip(Math.min(s * 3.15, s * 4.8), Math.max(s * 3.15, s * 4.8), -4.95, -3.25, y.eave + .655, .13, .5, .45); });
  [[-2.95, -.95], [-2.62, -.95], [2.7, -.75]].forEach(([x, z], i) => { C(g, .032, .032, .2, i === 1 ? '#c9ccce' : '#2e3235', x, y.eave + .42, z, 10); C(g, .05, .05, .02, '#2e3235', x, y.eave + .6, z, 10); });
  // --- stone middle part with pediment
  const pz = .24, cz = pz + .07; const pops = [[-.965 - ww / 2, -.965 + ww / 2, y.w1, y.t1], [.965 - ww / 2, .965 + ww / 2, y.w1, y.t1], [-.965 - ww / 2, -.965 + ww / 2, y.w2, y.t2], [.965 - ww / 2, .965 + ww / 2, y.w2, y.t2]];
  wall(g, -1.385, 1.385, y.belt, y.wall, 0, pz, [...pops, [-.6, .6, y.belt, y.wall]], stone); b(-1.385, 1.385, 0, y.belt, 0, pz, stone2); b(-1.43, 1.43, y.belt, y.floor, 0, pz + .04, stone2); [-1, 1].forEach(s => { win(s * .965, y.w1, y.t1, ww, pz - .1); win(s * .965, y.w2, y.t2, ww, pz - .1); [y.w1, y.w2].forEach(v => sill(s * .965, v, ww, pz)); });
  // centre bay: window in a heavy frame, inscribed panel with scrolls on a ledge, arched door
  wall(g, -.64, .64, y.floor, y.wall, 0, cz, [[-.19, .19, 2.03, 2.485], [-.235, .235, y.floor, 1.47]], stone); win(0, 2.03, 2.485, .38, cz - .1); [[-.33, -.2], [.2, .33]].forEach(([a, c]) => b(a, c, 1.98, 2.52, cz, cz + .035, stone2)); b(-.33, .33, 2.485, 2.53, cz, cz + .04, stone2); [-1, 1].forEach(s => { b(s * .36, s * .64, 2.36, y.wall, cz, cz + .05, stone); b(s * .435, s * .585, 2.24, 2.5, cz, cz + .085, stone2); for (let i = 0; i < 3; i++) b(s * (.455 + i * .045), s * (.475 + i * .045), 2.27, 2.45, cz + .085, cz + .097, stone3); b(s * .425, s * .595, 2.5, 2.55, cz, cz + .11, trim); });
  b(-.40, .40, 1.76, 1.98, cz, cz + .06, stone2); b(-.33, .33, 1.80, 1.94, cz + .06, cz + .068, stone); label(g, 'eng', .58, 0, 1.868, cz + .071); label(g, 'cast', .98, 0, 1.698, cz + .173); [-1, 1].forEach(s => { [[.445, 1.80, .055], [.40, 1.92, .036]].forEach(([x, v, r]) => { const o = add(new THREE.CylinderGeometry(r, r, .1, 18), stone2, g, s * x, v, cz + .05); o.rotation.x = Math.PI / 2; }); }); b(-.4, .4, 1.965, 2.005, cz, cz + .085, trim); b(-.53, .53, 1.675, 1.75, 0, cz + .17, stone2); b(-.56, .56, 1.725, 1.755, 0, cz + .2, trim); dent(-.52, .52, 1.675, cz + .1);
  { const o = new THREE.Shape(); o.moveTo(-.51, 0); o.lineTo(.51, 0); o.lineTo(.51, 1.1); o.lineTo(-.51, 1.1); o.closePath(); const h = new THREE.Path(); h.moveTo(-.235, 0); h.lineTo(-.235, .655); h.absarc(0, .655, .235, Math.PI, 0, true); h.lineTo(.235, 0); h.closePath(); o.holes.push(h); add(new THREE.ExtrudeGeometry(o, { depth: .09, bevelEnabled: false, curveSegments: 40 }), stone, g, 0, y.floor, cz);
    const rg = new THREE.Shape(); rg.absarc(0, 0, .315, 0, Math.PI); rg.lineTo(-.315, -.655); rg.lineTo(-.235, -.655); rg.lineTo(-.235, 0); const inn = []; for (let i = 0; i <= 30; i++) { const a = Math.PI - Math.PI * i / 30; rg.lineTo(Math.cos(a) * .235, Math.sin(a) * .235); } rg.lineTo(.235, -.655); rg.lineTo(.315, -.655); rg.closePath(); add(new THREE.ExtrudeGeometry(rg, { depth: .03, bevelEnabled: false }), trim, g, 0, y.floor + .655, cz + .09); b(-.05, .05, 1.45, 1.575, cz + .1, cz + .15, trim);
    const L0 = .76, zc = cz - .02; b(-.235, .235, L0 - .05, 1.23, zc - .06, zc - .03, '#26302f'); [-1, 1].forEach(s => { b(s * .008, s * .222, L0, 1.17, zc - .03, zc, '#7b4a30'); [.035, .125].forEach(k => [0, 1, 2].forEach(j => b(s * (k + .008), s * (k + .075), L0 + .13 + j * .09, L0 + .20 + j * .09, zc, zc + .006, '#39464b'))); b(s * .02, s * .03, L0 + .16, L0 + .28, zc, zc + .02, '#c5a869'); }); b(-.235, .235, 1.17, 1.24, zc - .03, zc + .03, '#2f8a78');
    const f = new THREE.Shape(); f.absarc(0, 0, .222, 0, Math.PI); f.closePath(); add(new THREE.ShapeGeometry(f, 30), '#2c393d', g, 0, 1.24, zc); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, o2 = add(new THREE.BoxGeometry(.215, .008, .012), frame, g, Math.cos(a) * .11, 1.24 + Math.sin(a) * .11, zc + .008); o2.rotation.z = a; } [.1, .17].forEach(r => { const t = add(new THREE.TorusGeometry(r, .004, 5, 26, Math.PI), frame, g, 0, 1.24, zc + .012); }); }
  cornice(-1.385, 1.385, 0, pz); dent(-1.38, 1.38, y.wall + .07, pz + .08); gable(0, 1.50, .82, pz + .1, stone, .118);
  // swags round the window, urns on both sides
  [-1, 1].forEach(s => { [[.20, .215, .045, .5], [.29, .10, .04, .9]].forEach(([x, v, r, a]) => { const o = add(new THREE.CylinderGeometry(r, r, .04, 16), trim, g, s * x, y.eave + v, pz + .115); o.rotation.x = Math.PI / 2; const l = add(new THREE.BoxGeometry(.13, .026, .035), trim, g, s * (x + .045), y.eave + v - .05, pz + .115); l.rotation.z = -s * a; }); const ux = .5, uy = y.eave; C(g, .075, .06, .05, trim, s * ux, uy + .0, pz + .17, 14); C(g, .02, .045, .06, trim, s * ux, uy + .05, pz + .17, 14); C(g, .085, .03, .1, trim, s * ux, uy + .1, pz + .17, 16); add(new THREE.SphereGeometry(.062, 14, 9, 0, 6.3, 0, 1.6), trim, g, s * ux, uy + .2, pz + .17); C(g, .006, .02, .06, trim, s * ux, uy + .25, pz + .17, 8); });
  { const e = y.eave + .02, h = .90, hw = 1.62, zf = pz + .26, zb = -2.0; [-1, 1].forEach(s => poly(g, slate, [quad([s * hw, e, zf], [0, e + h, zf], [0, e + h, zb], [s * hw, e, zb])])); }
  // --- end houses with their own brick gables, standing a little forward; narrow links with a tall window, a small balcony and a broken pediment
  [-1, 1].forEach(s => { const xi = s * 5.37, xo = s * 7.57, xc = s * 6.47, zf = .22, x0 = Math.min(xi, xo), x1 = Math.max(xi, xo), W3 = [-.445, 0, .445], w = .27, o = []; W3.forEach(k => o.push([xc + k - w / 2, xc + k + w / 2, y.w1, y.t1], [xc + k - w / 2, xc + k + w / 2, y.w2, y.t2]));
    wall(g, x0, x1, y.floor, y.wall, zf - .14, zf, o, brick); wall(g, x0, x1, 0, y.belt, zf - .14, zf, W3.map(k => [xc + k - .14, xc + k + .14, .02, .4]), brick2); b(x0, x1, 0, y.wall, -4.1, zf - .16, brick2); b(x0 - .04, x1 + .04, y.belt, y.floor, -4.13, zf + .045, stone); cornice(x0, x1, -4.1, zf);
    W3.forEach(k => { win(xc + k, y.w1, y.t1, w, zf - .09); win(xc + k, y.w2, y.t2, w, zf - .09); lintel(xc + k, y.t1, w, zf); sill(xc + k, y.w1, w, zf); sill(xc + k, y.w2, w, zf); b(xc + k - .14, xc + k + .14, .02, .4, zf - .12, zf - .09, dk); [-.14, -.05, .04, .128].forEach(q => b(xc + k + q, xc + k + q + .012, .02, .4, zf - .09, zf - .07, frame)); b(xc + k - .18, xc + k + .18, .4, .435, zf - .02, zf + .03, stone); });
    quoin(xi, s, y.floor, y.wall, zf); quoin(xo, -s, y.floor, y.wall, zf); gable(xc, 1.18, .66, zf + .1, brick, .085); { const e = y.eave + .02, h = .74, hw = 1.29, z1 = zf + .26, z2 = -4.28, m = -3.1; poly(g, slate, [quad([xc - hw, e, z1], [xc, e + h, z1], [xc, e + h, m], [xc - hw, e, z2]), quad([xc + hw, e, z1], [xc, e + h, z1], [xc, e + h, m], [xc + hw, e, z2]), [[xc - hw, e, z2], [xc + hw, e, z2], [xc, e + h, m]]]); }
    // outer side wall: windows, and a stone bay with a round top
    const sx = xo + s * .001; for (let i = 0, q = y.floor; q < y.wall - .02; i++, q += .121) [zf, -4.1].forEach((z0, j) => b(xo - s * .02, xo + s * .016, q + .004, q + .117, z0, z0 + (j ? 1 : -1) * (i % 2 ? .105 : .178), stone)); [-.28, -.80, -2.95, -3.47].forEach(z => { [[y.w1, y.t1], [y.w2, y.t2]].forEach(([a, c], j) => { win(0, a, c, .27, .012, [xo, z, s * Math.PI / 2]); b(xo, xo + s * .03, a - .042, a, z - .17, z + .17, stone); if (!j) b(xo, xo + s * .02, c, c + .09, z - .18, z + .18, stone); }); });
    b(xo, xo + s * .12, 0, y.wall, -2.42, -1.3, stone); { const a = add(new THREE.CylinderGeometry(.6, .6, .16, 36, 1, false, 0, Math.PI), stone, g, xo + s * .07, y.wall, -1.86); a.rotation.set(0, 0, 0); a.rotation.order = 'YXZ'; a.rotation.y = 0; a.rotation.z = Math.PI / 2; a.scale.set(.36, 1, 1); if (s < 0) a.rotation.z = Math.PI / 2; } [[.62, 1.42], [1.72, 2.4]].forEach(([a, c]) => win(0, a, c, .5, .012, [xo + s * .12, -1.86, s * Math.PI / 2]));
    // link
    const l0 = Math.min(s * 4.85, xi), l1 = Math.max(s * 4.85, xi), lx = (l0 + l1) / 2, lz = -.5; b(l0, l1, 0, y.wall, -3.6, lz, brick); b(l0, l1, y.wall, y.eave, -3.6, lz + .08, trim); b(l0, l1, y.belt, y.floor, lz, lz + .03, stone); b(lx - .15, lx + .15, 1.2, 2.02, lz, lz + .04, stone); win(lx, 1.24, 1.95, .2, lz + .05); b(lx - .19, lx + .19, 2.02, 2.07, lz, lz + .09, trim); [-1, 1].forEach(q => { const o3 = add(new THREE.BoxGeometry(.17, .035, .07), trim, g, lx + q * .1, 2.13, lz + .05); o3.rotation.z = -q * .5; }); add(new THREE.SphereGeometry(.035, 10, 8), trim, g, lx, 2.17, lz + .05); b(lx - .2, lx + .2, 1.17, 1.2, lz, lz + .2, iron); for (let i = 0; i <= 8; i++) b(lx - .2 + i * .05 - .004, lx - .2 + i * .05 + .004, 1.2, 1.38, lz + .19, lz + .198, iron); b(lx - .2, lx + .2, 1.38, 1.392, lz + .185, lz + .2, iron); b(lx - .09, lx + .09, .12, .55, lz, lz + .02, '#2b2f31'); });
  // --- terrace with curved stairs, railings and two lamps; planter and lower steps
  const T0 = .76, T1 = .36, z0 = cz + .09, zt = z0 + .86; const rail = (a, c, r = .011) => bar(g, a, c, r, iron); b(-.62, .62, 0, T0 - .04, .1, zt, stone2); b(-.66, .66, T0 - .04, T0, .1, zt + .04, trim); for (let i = 0; i < 5; i++) b(-.62 + i * .31 - .002, -.62 + i * .31 + .002, .36, T0 - .05, zt, zt + .003, stone3); b(-.62, .62, .54, .543, zt, zt + .003, stone3);
  const post = (x, yb, z, h = .33) => C(g, .0065, .0065, h, iron, x, yb, z, 5); for (let i = 0; i <= 20; i++) post(-.62 + i * .062, T0, zt); rail([-.62, T0 + .34, zt], [.62, T0 + .34, zt]); rail([-.62, T0 + .05, zt], [.62, T0 + .05, zt], .006);
  [-1, 1].forEach(s => { const n = 9, A = 1.28, Rr = .92, Pt = (t, off) => [s * (.62 + Math.sin(t) * Rr - Math.sin(t) * off), z0 + .40 + (1 - Math.cos(t)) * Rr + Math.cos(t) * off]; for (let i = 0; i < n; i++) { const t = (i + .5) / n * A, h = T0 - (T0 - T1) * (i + .5) / n, [x, z] = Pt(t, 0), o = add(new THREE.BoxGeometry(.165, h, .8), i % 2 ? stone : stone2, g, x, h / 2, z); o.rotation.y = -s * t; }
    [-.4, .4].forEach(off => { let pr; for (let i = 0; i <= 18; i++) { const t = i / 18 * A, [x, z] = Pt(t, off), h = T0 - (T0 - T1) * i / 18; post(x, h - .02, z, .35); const q = [x, h + .34, z]; if (pr) { rail(pr, q); rail([pr[0], pr[1] - .28, pr[2]], [q[0], q[1] - .28, q[2]], .005); } pr = q; } });
    C(g, .032, .045, .1, iron, s * .66, T0, zt - .02, 10); C(g, .014, .024, .62, iron, s * .66, T0 + .08, zt - .02, 10); add(new THREE.CylinderGeometry(.052, .036, .13, 6), M('#f2ead8', { emissive: '#f0dfb8', emissiveIntensity: .25 }), g, s * .66, T0 + .77, zt - .02); C(g, .012, .062, .055, iron, s * .66, T0 + .835, zt - .02, 6); C(g, .004, .01, .05, iron, s * .66, T0 + .885, zt - .02, 6);
    for (let i = 0; i < 4; i++) b(s * 1.12, s * 1.78, 0, T1 - .058 * i, zt + .52 + i * .115, zt + .52 + (i + 1) * .115, i % 2 ? stone : stone2); [1.12, 1.78].forEach(x => { rail([s * x, T1 + .33, zt + .5], [s * x, .12 + .34, zt + .98]); post(s * x, T1, zt + .5, .33); post(s * x, .1, zt + .98, .36); }); });
  b(-1.86, 1.86, 0, T1, zt - .02, zt + .52, '#d3c8b4'); b(-1.05, 1.05, 0, T1 - .02, zt + .52, zt + .9, stone2); b(-1.0, 1.0, T1 - .02, T1 + .01, zt + .54, zt + .88, '#5b4a37'); for (let i = 0; i < 13; i++) add(new THREE.IcosahedronGeometry(.085 + (i % 3) * .012, 1), M(i % 2 ? '#4f7f4b' : '#5d8f58', { flatShading: true }), g, -.9 + i * .15, T1 + .06, zt + .71); b(-.42, .42, T1 + .12, T1 + .15, zt + .2, zt + .32, '#7a5a3c'); [-.3, .3].forEach(x => b(x - .02, x + .02, T1, T1 + .12, zt + .22, zt + .3, iron));
  // iron fence in front of the low windows
  [-1, 1].forEach(s => { rail([s * 2.0, .44, .52], [s * 4.8, .44, .52], .008); rail([s * 2.0, .2, .52], [s * 4.8, .2, .52], .005); for (let i = 0; i <= 36; i++) post(s * (2.0 + i * .0778), .1, .52, .36); });
  // steel sculpture on the lawn: a tapered post and a leaning frame
  const sc = new THREE.Group(); sc.position.set(4.35 * SX, 0, 2.9); uconn.add(sc); const steel = M('#c6ccd1', { metalness: .25, roughness: .35 }); { const o = add(new THREE.CylinderGeometry(.075, .15, 1.5, 4), steel, sc, 0, .75, 0); o.rotation.y = Math.PI / 4; b.call; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { const f = add(new THREE.BoxGeometry(.09, .05, .09), steel, sc, a * .12, .025, c * .12); }); } const T_ = [0, 1.5, 0], A_ = [-.66, 2.43, .12], Q_ = [.86, 3.05, -.1], R_ = [.53, 2.47, -.05]; [[T_, A_, .04], [A_, Q_, .05], [Q_, T_, .045], [A_, R_, .036]].forEach(([p, q, r]) => { const o = bar(sc, p, q, r, steel); });
  // paths and planting as in the photos
  const pw = '#d5c9b2'; B(uconn, 12.6 * SX, .03, .4, pw, 0, -.022, 2.5);
  tree(uconn, -5.4, 2.35, .60, '#c4562c'); tree(uconn, 5.4, 2.35, .60, '#cf7a2f'); tree(uconn, -4.3, 2.75, .42, '#d99a3a'); tree(uconn, -2.55 * SX, 1.62, .32, '#7ea04a'); tree(uconn, 3.3 * SX, 1.62, .32, '#7ea04a');
  [[-1.95, .19], [-3.35, .22], [-3.9, .26], [-4.45, .22], [4.35, .24], [4.9, .26], [2.05, .19], [5.6, .2], [6.3, .2], [-5.6, .2], [-6.3, .2]].forEach(([x, r]) => bush(uconn, x * SX, 1.62, r * .92, '#4f7f4b'));
}


// no plant may touch a building: compares every plant with every building part
function checkPlants() {
  world.updateMatrixWorld(true); const bad = [];
  [ndc, buet, uconn].forEach((isl, k) => {
    const solid = []; isl.children.filter(c => c.isGroup && c.scale.x !== 1 || c.isGroup && c.children.length > 200).forEach(g => g.traverse(o => { if (o.isMesh && !(o.geometry.type === 'IcosahedronGeometry' || o.geometry.type === 'ConeGeometry')) solid.push(new THREE.Box3().setFromObject(o)); }));
    plants.filter(q => q.p === isl).forEach(q => { const c = new THREE.Vector3(q.x + isl.position.x, q.y, q.z); if (solid.some(b => b.distanceToPoint(c) < q.r)) bad.push([k + 1, q.kind, +q.x.toFixed(2), +q.z.toFixed(2)]); });
    const T = plants.filter(q => q.p === isl && (q.kind === 'tree' || q.kind === 'palm')); T.forEach((a, i) => T.slice(i + 1).forEach(b => { if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < (a.r + b.r) * .8) bad.push([k + 1, a.kind + '/' + b.kind, a.x, b.x]); }));
  }); return bad;
}
if (new URLSearchParams(location.search).has('check')) { window.__bad = checkPlants(); const n = plants.length; for (const g of [ndc, buet, uconn]) reg(g, 'WRONG', 3, 1.5, -2.5, .5); window.__selftest = checkPlants().filter(b => b[1] === 'WRONG').length + ' of 3 wrong plants found'; plants.length = n; window.__plants = n; }
// every plate turns around its own middle
[ndc, buet, uconn].forEach(isl => { const m = isl.userData.rim, c = (m[1] + m[2]) / 2; isl.children.forEach(o => o.position.z -= c); m[1] -= c; m[2] -= c; });
// join the still pieces of each campus into a few big ones, so that it runs smoothly
[ndc, buet, uconn].forEach(isl => {
  world.updateMatrixWorld(true); const inv = isl.matrixWorld.clone().invert(), bin = new Map(), old = [];
  isl.traverse(o => { if (!o.isMesh || o.material.map) return; const k = o.material.uuid + o.castShadow + !!o.userData.plant; if (!bin.has(k)) bin.set(k, { m: o.material, s: o.castShadow, w: o.userData.plant, g: [] });
    const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); q.applyMatrix4(o.matrixWorld).applyMatrix4(inv); bin.get(k).g.push(q); old.push(o); });
  old.forEach(o => o.removeFromParent()); bin.forEach(b => { const o = new THREE.Mesh(mergeGeometries(b.g), b.m); o.castShadow = b.s; o.receiveShadow = true; o.userData.plant = b.w; isl.add(o); });
});

/* ---------- quiet landscape: only the buildings keep their colours ---------- */
[...Object.values(mats), ...Object.values(BR)].forEach(m =>{ const h={}; m.color.getHSL(h); const c='#'+m.color.getHexString(); if(['#2f8a78','#5f8f98'].includes(c)) return; const green=h.h>.16&&h.h<.45&&h.s>.12, fall=['#c4562c','#cf7a2f','#d99a3a','#b9a23c','#c4512f','#d98a35','#e0a63c','#6b2b33','#7a323a','#b8552f'].includes(c), wood=['#8d7358','#7d6650','#a89b78','#6b4a35','#5b4636','#7c8f3f','#5b4a37'].includes(c); if(green||fall||wood){ const L=.80+(h.l-.4)*.22; m.color.setHSL(.115,.14,wood?.70:Math.min(.90,Math.max(.76,L))); m.needsUpdate=true; } });

/* ---------- a light wind from left to right: only the plants move, the higher the more ---------- */
const WIND = { t: { value: 0 }, d: { value: new THREE.Vector2(1, 0) } }, WM = {};
const windy = m => WM[m.uuid] ||= Object.assign(m.clone(), { onBeforeCompile(s) { s.uniforms.uT = WIND.t; s.uniforms.uD = WIND.d; s.vertexShader = 'uniform float uT; uniform vec2 uD;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float h = max(position.y, 0.), q = dot(position.xz, uD), a = .05 * pow(h, 1.1), w = sin(uT * 1.35 - q * .5) * .62 + sin(uT * 2.2 - q * .85 + position.z) * .26 + .3;
    transformed.xz += uD * w * a; transformed.y += sin(uT * 3.1 + position.x * 5. + position.z * 7.) * .007 * h; }`); } });
[ndc, buet, uconn].forEach(isl => isl.children.forEach(o => { if (o.userData.plant) o.material = windy(o.material); }));

/* ---------- viewer: each campus large, in its own picture; it can be turned left, right, up and down ---------- */
const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.ShadowMaterial({ opacity: .07 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.29; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(20, 1.7, 1, 900), YC = 2.45, TURN = .56, LOW = .08, HIGH = .34, REST = .21, BX = 1.44, FOOT = -.912, GO = .56, LENS = 4.3;      // LENS: the same for all three, so that the same angle also looks the same      // BX, FOOT: the picture is larger than its place on the page (more room at the sides and above), so a turned model never has to shrink or gets cut
// w, d: half size of the lawn; bw, bd, h: half size and height of the building with its trees
// when the page opens, the three stand tilted and turn once, together, until they look straight at the visitor: this shows that they are real 3D models
const SITE = { ndc: { g: ndc }, buet: { g: buet }, uconn: { g: uconn } };
// A: the angle of all three.  They stand alike and turn together: whoever turns one, turns all
const YAW = 0, y0 = calm ? +(q0.get('yaw') || YAW) : YAW - GO, p0 = calm ? +(q0.get('tilt') || REST) : REST, A = { yaw: y0, ty: y0, p: p0, tp: p0, hold: false, touched: calm && q0.has('yaw') };      // ?still&yaw=..&tilt=.. : a picture at any angle
const Q = views.map(v => { const c = SITE[v.dataset.k], cv = v.querySelector('canvas'); return Object.assign(c, { v, cv, x: cv.getContext('2d'), yaw: A.yaw, p: REST, on: false }); });
// two pictures lie on top of each other: the building with its ground and shadows, drawn once, and the moving plants, drawn again and again (light work)
const hide = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); scene.remove(sun);
Q.forEach(c => { c.g.visible = false; c.g.position.set(0, 0, 0); c.st = []; c.pl = []; c.g.updateMatrixWorld(true); const inv = c.g.matrixWorld.clone().invert(), L = [];
  c.g.traverse(o => { if (!o.isMesh) return; if (o.userData.plant) { o.geometry.computeBoundingBox(); return c.pl.push(o); } c.st.push(o); if (!o.material.map) L.push(o.geometry); });
  c.occ = new THREE.Mesh(mergeGeometries(L), hide); c.occ.renderOrder = -1; c.occ.visible = false; c.g.add(c.occ);      // stands in for the building, unseen: plants behind it stay hidden
  c.sun = sun.clone(); Object.assign(c.sun.shadow, { normalBias: sun.shadow.normalBias, autoUpdate: false }); c.sun.visible = false; scene.add(c.sun);
  const t = document.createElement('canvas'); c.cv.after(t); c.top = t; c.y = t.getContext('2d'); c.wt = 0; });
let W = 0, H = 0, R = 1, raf = 0, last = 0, now0 = performance.now();
function sky() {      // the clouds have their own strip: always below the menu and above the highest roof
  const e = document.querySelector('.sky'), t = document.querySelector('.trio'); if (!e || !t) return; if (innerWidth < 821) { e.style.cssText = ''; return; }
  const v = views[1].getBoundingClientRect(), o = t.getBoundingClientRect().top, roof = v.bottom - v.width * .585 - 8, menu = document.querySelector('.bar').getBoundingClientRect().bottom - 15, top = Math.max(menu, roof - 150); e.style.bottom = 'auto'; e.style.top = top - o + 'px'; e.style.height = Math.max(34, roof - top) + 'px'; }
function size() {      // every picture has its own size; one drawing surface, as large as the largest, serves all of them
  R = Math.max(1.7, Math.min((devicePixelRatio || 1) * 1.6, 3)); W = H = 0;      // drawn larger than shown, so that thin bars and bricks stay crisp
  Q.forEach(c => { const r = c.cv.getBoundingClientRect(); c.W = Math.round(r.width); c.H = Math.round(r.height); W = Math.max(W, c.W); H = Math.max(H, c.H); }); if (!W) return;
  sky(); renderer.setPixelRatio(R); renderer.setSize(W, H, false); Q.forEach(c => { c.cv.width = c.top.width = Math.round(c.W * R); c.cv.height = c.top.height = Math.round(c.H * R); c.dirty = true; }); kick(); }
function drawn(c) {      // the still picture stays if this computer cannot really draw the 3D (the place where the building should be is empty)
  const w = c.cv.width, h = c.cv.height, d = c.x.getImageData(w * .4 | 0, h * .8 | 0, Math.max(1, w * .2 | 0), 4).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n > d.length / 16; }
function edge(c, Y, P, yl, f) {      // walks once round the edge of the plate, seen at this angle: how far right or left, how high, how near
  const [w, z0, z1] = c.g.userData.rim, cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(P), sp = Math.sin(P);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i <= 6; i++) { const t = i / 12 * Math.PI, x = a * (w - RAD + RAD * Math.cos(t)), z = (b > 0 ? z1 : z0) + b * RAD * (Math.sin(t) - 1), Z = -x * sy + z * cy, h = -.3 - yl; f(x * cy + z * sy, h * cp - Z * sp, Z * cp + h * sp); }
}
function fit(c) {      // the place from which the plate, seen from the front, fills exactly the width of its place on the page. The same distance is kept at every angle, so nothing ever shrinks
  const hx = Math.tan(cam.fov * Math.PI / 360) * cam.aspect / BX; let D = 0; edge(c, YAW, REST, YC, (X, u, n) => { D = Math.max(D, Math.abs(X) / hx + n); }); return D;
}
function aim(c) {
  Q.forEach(o => { o.g.visible = o.sun.visible = o === c; }); const Y = c.yaw; cam.aspect = c.W / c.H; cam.fov = Math.atan(c.H / (2 * LENS * c.W / BX)) * 114.5916;
  const D = c.D = fit(c), y = YC - .35 * Math.max(0, (c.p - REST) / (HIGH - REST));      // seen from above, the model stays in the middle
  cam.position.set(0, y + Math.sin(c.p) * D, Math.cos(c.p) * D); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); { const t = Math.tan(cam.fov * Math.PI / 360); let low = 9; edge(c, Y, c.p, y, (X, u, n) => { low = Math.min(low, u / ((D - n) * t)); }); cam.projectionMatrix.elements[9] = low - FOOT; }      // the lowest edge of the plate always stays on one line above the words, at every angle
  c.g.rotation.y = Y; WIND.d.value.set(Math.cos(Y), Math.sin(Y));
  if (c.sy !== Y) { c.sy = Y; c.sun.shadow.needsUpdate = true; }
}
function paint(c, moving, q) {      // q: sharpness
  c.st.forEach(o => o.visible = !moving); floor.visible = !moving; c.occ.visible = moving; c.pl.forEach(o => { o.material.colorWrite = o.material.depthWrite = moving; });
  const to = moving ? c.y : c.x, w = Math.round(c.cv.width * q), h = Math.round(c.cv.height * q); let [a, b, d, e] = [0, 0, w, h];
  if (moving) { a = b = 9; d = e = -9; const v = new THREE.Vector3(); c.g.updateMatrixWorld(true); cam.updateMatrixWorld(); c.pl.forEach(o => { const m = o.geometry.boundingBox; for (let i = 0; i < 8; i++) { v.set(i & 1 ? m.max.x : m.min.x, i & 2 ? m.max.y : m.min.y, i & 4 ? m.max.z : m.min.z).applyMatrix4(o.matrixWorld).project(cam); a = Math.min(a, v.x); d = Math.max(d, v.x); b = Math.min(b, v.y); e = Math.max(e, v.y); } });      // only the part of the picture where plants are
    const X = t => Math.max(0, Math.min(w, Math.round((t + 1) / 2 * w))), Z = t => Math.max(0, Math.min(h, Math.round((1 - t) / 2 * h))); [a, b, d, e] = [X(a - .03), Z(e + .03), X(d + .03), Z(b - .03)]; }
  renderer.setViewport(0, H - h / R, w / R, h / R); renderer.setScissor(a / R, H - e / R, (d - a) / R, (e - b) / R); renderer.setScissorTest(moving); renderer.render(scene, cam); renderer.setScissorTest(false);
  to.clearRect(0, 0, c.cv.width, c.cv.height); if (d > a && e > b) to.drawImage(renderer.domElement, a, b, d - a, e - b, a / q, b / q, (d - a) / q, (e - b) / q);
}
function draw(c, now, fast) {      // fast: while it turns, a little less sharp and therefore smooth on every computer; as soon as it stands still it is drawn sharp
  const q = fast ? .62 : 1; aim(c); paint(c, false, q); paint(c, true, q); c.soft = fast; c.wt = now; if (!c.ready && drawn(c)) { c.ready = true; c.v.classList.add('ready'); }
}
let side = null;
function frame(now) {
  raf = 0; const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; let more = false; if (!calm) WIND.t.value = now / 1000;
  const k = 1 - Math.exp(-dt * (A.hold ? 12 : A.touched ? 5 : 1.35)); A.yaw += (A.ty - A.yaw) * k; A.p += (A.tp - A.p) * k; const move = Math.abs(A.ty - A.yaw) + Math.abs(A.tp - A.p) > .0008;
  if (side !== A.yaw > 0) { side = A.yaw > 0; Q.forEach((c, i) => c.v.style.zIndex = side ? 3 - i : 1 + i); }      // the one that stands nearer lies on top
  for (const c of Q) { c.yaw = A.yaw; c.p = A.p; if (!c.on) { c.dirty = true; continue; }
    if (move || c.dirty || c.soft) { draw(c, now, move); c.dirty = false; } else if (!calm && now - c.wt > 40) { c.wt = now; aim(c); paint(c, true, 1); } if (move || c.soft || !calm) more = true; }      // the wind: 25 small pictures a second
  if (more && !document.hidden) kick();
}
function kick() { if (!raf) raf = requestAnimationFrame(frame); }
const clamp = (a, b, x) => Math.max(a, Math.min(b, x));
Q.forEach(c => { let s = null; const e = c.v, held = b => { A.hold = b; Q.forEach(o => o.v.classList.toggle('held', b)); };
  e.addEventListener('pointerdown', o => { s = [o.clientX, o.clientY, A.ty, A.tp]; A.touched = true; held(true); e.setPointerCapture(o.pointerId); });
  e.addEventListener('pointermove', o => { if (!s) return; const w = Math.max(...Q.map(q => q.W)); A.ty = clamp(-TURN, TURN, s[2] + (o.clientX - s[0]) / w * 2.7); A.tp = clamp(LOW, HIGH, s[3] + (o.clientY - s[1]) / w * 2.4); kick(); });
  ['pointerup', 'pointercancel'].forEach(n => e.addEventListener(n, () => { if (!s) return; s = null; held(false); }));
  new IntersectionObserver(i => { c.on = i[i.length - 1].isIntersecting; if (c.on) { c.dirty = true; kick(); } }, { rootMargin: '80px' }).observe(c.v);
});
// the opening turn
{ const hello = new IntersectionObserver(i => { if (i[i.length - 1].isIntersecting) { hello.disconnect(); setTimeout(() => { if (!A.touched) { A.ty = YAW; kick(); } }, 200); } }, { threshold: .4 }); hello.observe(Q[0].v); }
{ const o = new ResizeObserver(size); views.forEach(v => o.observe(v)); } document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); size();
PICS.push(() => { Q.forEach(c => c.dirty = true); kick(); });      // draw again when the names have loaded
// test helper: how far a model reaches outside its picture at an angle (0 = everything visible)
window.__journey = { TURN, LOW, HIGH, SITE, A, YAW, GO, outside(k, a, p) { const c = SITE[k], v = new THREE.Vector3(), o = [c.yaw, c.p]; c.yaw = a; c.p = p; draw(c, now0); scene.updateMatrixWorld(true); let m = -1; c.g.children.forEach(q => { if (!q.isMesh) return; const g = q.geometry.attributes.position; for (let i = 0; i < g.count; i += 4) { v.fromBufferAttribute(g, i); if (v.y < -.3) v.y = -.3; v.applyMatrix4(q.matrixWorld).project(cam); m = Math.max(m, Math.abs(v.x) - 1, Math.abs(v.y) - 1); } }); [c.yaw, c.p] = o; c.dirty = true; kick(); return +m.toFixed(3); } };
})();
