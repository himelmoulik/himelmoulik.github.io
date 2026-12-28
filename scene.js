/* Academic Journey: two campus models. Needs files/three.min.js, signs.js (names) and life.js (people). Everything runs from this folder, without the internet. */
(function () {
const views = [...document.querySelectorAll('.view')], q0 = new URLSearchParams(location.search), calm = q0.has('still');      // ?still: no opening turn (for making pictures).  The one slow opening turn is kept for everybody: it is the only sign that the models can be turned
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true }); } catch (e) { return; }      // no 3D here: the still pictures stay
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.03;
renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .3)];      // the lawn looks like a thin plate
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xf3f7fa, 0x8d8a72, 1.55));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.8); sun.position.set(-8, 25, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -11, near: 1, far: 70 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 2.4; scene.add(sun);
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
      { float u = abs(vWn.z) > abs(vWn.x) ? vWp.x : vWp.z; float v = vWp.y / .0262; float r = floor(v); float q = u / .074 + mod(r, 2.) * .5;
        float fv = fwidth(v), fu = fwidth(q); float lv = smoothstep(.0, .10 + fv, min(fract(v), 1. - fract(v))); float lu = smoothstep(.0, .04 + fu, min(fract(q), 1. - fract(q)));
        float tone = fract(sin(dot(vec2(floor(q), r), vec2(12.98, 78.2))) * 43758.5) - .5; float k = 1. - smoothstep(.28, .62, fv);
        if (abs(vWn.y) < .5) diffuseColor.rgb *= mix(1., mix(1.22, 1., lv * lu) * (1. + tone * .20), k); }`);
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
const RB = .22;      // the back corners stay nearly square, so that the plate carries the whole building
const island = (x, w, z0, z1, mid, c) => { const g = new THREE.Group(), a = w / 2, q = new THREE.Shape(); g.position.x = x; world.add(g); q.absarc(a - RAD, -z1 + RAD, RAD, -Math.PI / 2, 0); q.absarc(a - RB, -z0 - RB, RB, 0, Math.PI / 2); q.absarc(-a + RB, -z0 - RB, RB, Math.PI / 2, Math.PI); q.absarc(-a + RAD, -z1 + RAD, RAD, Math.PI, Math.PI * 1.5); q.closePath();
  const e = new THREE.ExtrudeGeometry(q, { depth: .9, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4, curveSegments: 24 }); e.rotateX(-Math.PI / 2); add(e, c, g, 0, -1.0, 0); g.userData.rim = [a + .08, z0 - .08, z1 + .08]; g.userData.mid = mid; return g; };      // mid: the line round which it turns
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
      { float v = vWp.y / .030, r = floor(v), u = (abs(vWn.x) > abs(vWn.z) ? vWp.z : vWp.x) / .078 + mod(r, 2.) * .5, fv = fwidth(v), k = 1. - smoothstep(.3, .75, fv); float l = smoothstep(0., .16 + fv, fract(v)); float t = fract(sin(dot(vec2(floor(u), r), vec2(12.98, 78.2))) * 43758.5) - .5; diffuseColor.rgb *= mix(1., mix(.80, 1.03, l) * (1. + t * .17), k); }`); }; return SL[c] = m; }
const FX = {}; function fxM(name, c, code, o = {}) { const k = name + c; if (FX[k]) return FX[k]; const m = new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=transformed; vWn=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <color_fragment>', '#include <color_fragment>\n{' + code + '}'); }; m.customProgramCacheKey = () => name; return FX[k] = m; }
// glass: a soft slanting reflection of the sky
const glassM = c => fxM('glass', c, 'float u = abs(vWn.z) > abs(vWn.x) ? vWp.x : vWp.z, d = u * 1.9 + vWp.y * 1.25, a = smoothstep(.30, .50, fract(d)) * (1. - smoothstep(.62, .80, fract(d))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .52, .57), a * .34 + .05 * fract(vWp.y * 1.7));', { roughness: .4 });
// blinds: thin slats
const blindM = c => fxM('blind', c, 'float v = vWp.y / .0125, f = fwidth(v), l = smoothstep(0., .28 + f, fract(v)); diffuseColor.rgb *= mix(1., mix(.80, 1.03, l), 1. - smoothstep(.3, .8, f));');
// cut stone: thin joints
const stoneM = c => fxM('stone', c, 'float u = abs(vWn.z) > abs(vWn.x) ? vWp.x : vWp.z, v = vWp.y / .1125, r = floor(v), q = u / .27 + mod(r, 2.) * .5, fv = fwidth(v), fu = fwidth(q); float l = smoothstep(0., .035 + fv, min(fract(v), 1. - fract(v))) * smoothstep(0., .016 + fu, min(fract(q), 1. - fract(q))), t = fract(sin(dot(vec2(floor(q), r), vec2(12.98, 78.2))) * 43758.5) - .5; if (abs(vWn.y) < .5) diffuseColor.rgb *= mix(1., mix(.83, 1., l) * (1. + t * .05), 1. - smoothstep(.10, .30, fv));');
// plaster and concrete: faint pour lines, a little uneven
const plasterM = c => fxM('plaster', c, 'float v = vWp.y / .3375, f = fwidth(v), l = smoothstep(0., .008 + f, min(fract(v), 1. - fract(v))); vec2 g = floor(vec2(vWp.x + vWp.z, vWp.y) * 60.); float n = fract(sin(dot(g, vec2(12.98, 78.2))) * 43758.5) - .5; float k = 1. - smoothstep(.02, .09, f); if (abs(vWn.y) < .5) diffuseColor.rgb *= mix(1., mix(.93, 1., l) * (1. + n * .018), k);');
// paving: slabs with thin joints
const paveM = c => fxM('pave', c, 'vec2 q = vWp.xz / vec2(.30, .20), f = fwidth(q); q.x += mod(floor(q.y), 2.) * .5; vec2 e = min(fract(q), 1. - fract(q)); float l = smoothstep(0., .022 + f.x, e.x) * smoothstep(0., .03 + f.y, e.y), t = fract(sin(dot(floor(q), vec2(12.98, 78.2))) * 43758.5) - .5; if (vWn.y > .5) diffuseColor.rgb *= mix(1., mix(.86, 1., l) * (1. + t * .05), 1. - smoothstep(.12, .35, max(f.x, f.y)));');
// a road or a walk from one end of the plate to the other; its ends follow the round corners
function street(isl, zm, wide, c) { const [w, , z1] = isl.userData.rim, X = w - .08, P = [], n = 14; for (let i = 0; i <= n; i++) { const z = zm - wide / 2 + wide * i / n, d = Math.max(0, z - (z1 - .08 - RAD)); P.push([X - RAD + Math.sqrt(RAD * RAD - d * d) - .02, z]); } const q = new THREE.Shape(); P.forEach(([x, z], i) => i ? q.lineTo(x, -z) : q.moveTo(x, -z)); P.reverse().forEach(([x, z]) => q.lineTo(-x, -z)); q.closePath(); const g = new THREE.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return add(g, c, isl, 0, -.022, 0); }
const poly = (p, m, tris) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3)); g.computeVertexNormals(); return add(g, m, p); };
const quad = (a, b, c, d) => [a, b, c, a, c, d];

performance.mark('t start');
const SX = .86;      // BUET and Castleman are a little shorter in length than in reality, so that everything on them is shown larger
const NB = 4, BAL = 2, bw = 1.42, SW = .74, TW = 2.15, BL = (2 * NB + 1) * bw + SW + TW;
const buet = island(-.4, BL * SX + .4, -4.0, 4.17, .12, '#8fae70');
{
  const g = new THREE.Group(); g.position.set(0, 0, -1.35); g.scale.set(SX, 1.001, .78); buet.add(g); const b = BOXES(g);
  const paint = '#e2dac9', paint2 = '#cfc5b0', panel = '#ded5c3', fin = '#e9e5da', red = brickM('#8a4a42'), dash = '#9a8a76', glass = glassM('#33424a'), glass2 = glassM('#465761'), bar1 = '#8f9698', white = '#f1eee6', tow = plasterM('#f7f4ed'), dark = '#2f3437', cloth = fxM('cloth', '#bdb29d', 'float u = vWp.x / .016, f = fwidth(u); diffuseColor.rgb *= mix(1., .86 + .18 * abs(sin(u * 3.1416)), 1. - smoothstep(.3, .9, f));'), in1 = '#b9ab96', in2 = '#8d7f6e';
  const gh = .80, fh = .675, cw = .062, Dp = 3.3, yl = f => f ? gh + (f - 1) * fh : 0, yF = yl(5), yb = yF + .88 * fh, yr = yF + 1.95 * fh, lean = Math.atan2(.46, .82 * fh);      // ground floor, four window floors, the floor with the fins, a low attic
  const win = (x, y0, y1, w, k) => { b(x - w / 2, x + w / 2, y0, y1, 0, .012, k ? glass2 : glass); for (let i = 0; i <= 4; i++) b(x - w / 2 + w * i / 4 - .007, x - w / 2 + w * i / 4 + .007, y0, y1, .012, .026, bar1); b(x - w / 2, x + w / 2, y0 + (y1 - y0) * .68, y0 + (y1 - y0) * .68 + .014, .012, .026, bar1);
    for (const q of [.17, .34, .51, .84]) b(x - w / 2, x + w / 2, y0 + (y1 - y0) * q, y0 + (y1 - y0) * q + .005, .020, .025, bar1); [[y0 - .004, y0 + .008], [y1 - .008, y1 + .004]].forEach(([a, c]) => b(x - w / 2 - .008, x + w / 2 + .008, a, c, .010, .032, '#a9aca8')); const n = Math.round((x + 9) * 7.3 + y0 * 31) % 5; if (n < 2) b(x - w / 2 + (n ? w * .62 : 0), x - w / 2 + (n ? w : w * .36), y0, y1, .012, .015, cloth); };      // grille, frame, here and there a curtain
  // one hanging box: a ledge, a panel in front of it, thick square ends
  const box = (x, y, w) => { b(x - w / 2, x + w / 2, y - .05, y, 0, .5, paint2); b(x - w / 2 + .03, x + w / 2 - .03, y - .425 * fh, y - .05, .37, .45, panel); b(x - w / 2 + .03, x + w / 2 - .03, y - .40 * fh, y - .393 * fh, .45, .4525, '#b9ad97'); for (let i = 1, n = Math.round(w / .3); i < n; i++) b(x - w / 2 + i * w / n - .0016, x - w / 2 + i * w / n + .0016, y - .425 * fh, y - .056, .45, .4515, '#b9ad97'); b(x - w / 2, x + w / 2, y - .055, y + .012, .45, .5, paint); [-1, 1].forEach(s => b(x + s * (w / 2 - .035), x + s * w / 2, y - .26 * fh, y, .2, .5, paint)); };
  const cooler = (x, y) => { b(x - .1, x + .1, y, y + .115, .02, .14, '#e9e9e5'); C(g, .045, .045, .01, '#7c8284', x - .025, y + .055, .145, 24).rotation.x = Math.PI / 2; for (const r of [.018, .031, .043]) add(new THREE.TorusGeometry(r, .0016, 5, 26), '#d9dad6', g, x - .025, y + .06, .152); for (let i = 0; i < 6; i++) b(x + .035, x + .088, y + .022 + i * .014, y + .027 + i * .014, .138, .144, '#a9adac'); b(x - .085, x - .075, y - .03, y, .03, .12, '#6d7274'); b(x + .075, x + .085, y - .03, y, .03, .12, '#6d7274'); b(x + .098, x + .108, y - .12, y + .04, .02, .03, '#d8d5cc'); };
  function wing(X, n, bal, ent) { const E = X + n * bw, ops = []; const at = i => X + i * bw;
    if (bal >= 0) ops.push([at(bal) + cw, at(bal + 1) - cw, yl(1), yF - .02]); if (ent >= 0) ops.push([at(ent) + cw, at(ent + 1) - cw, 0, gh - .06]);
    const hall = ent < 0 ? [] : [-.27, .27].map(k => [at(ent) + bw / 2 + k - .17, at(ent) + bw / 2 + k + .17, .06, .60]); wall(g, X, E, 0, yr, -1.85, -1.3, hall, dash); b(X, E, 0, yr, -Dp, -1.85, dash); b(X, X + .1, 0, yr, -1.3, -.12, dash); b(E - .1, E, 0, yr, -1.3, -.12, dash); [X - .03, E].forEach(x => { b(x, x + .03, 0, yr, -Dp, .04, paint2); for (let f = 1; f <= 6; f++) b(x - .012, x + .042, yl(f) - .035, yl(f) + .035, -Dp, .04, paint); }); wall(g, X, E, 0, yr, -.13, 0, ops, dash);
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
      if (B0) { const a = x0 + cw, c = x0 + bw - cw; b(a, c, yl(1), yF, -1.29, -1.24, in2); for (let f = 1; f <= 4; f++) { const y = yl(f); b(a, c, y - .075, y, -1.25, .24, paint2); b(a, c, y - .09, y + .02, .2, .27, white); b(xc - .05, xc + .05, y, y + fh - .075, -.78, -.68, in1); b(a + .1, a + .4, y, y + .74 * fh, -1.24, -1.215, '#6b5a48'); [[.04, .30], [.36, .66]].forEach(([q, r]) => [.02, .16].forEach(k => b(a + .1 + k, a + .1 + k + .12, y + q * fh, y + r * fh, -1.215, -1.208, '#7c6a55'))); b(a + .355, a + .372, y + .30 * fh, y + .36 * fh, -1.21, -1.19, '#c5a869'); b(xc + .12, c - .06, y + .26 * fh, y + .28 * fh, -1.24, -1.19, white); [.25, .5, .75].forEach(k => b(xc + .14 + k * (c - xc - .22) - .004, xc + .14 + k * (c - xc - .22) + .004, y + .28 * fh, y + .74 * fh, -1.21, -1.2, bar1)); add(new THREE.SphereGeometry(.03, 14, 10), M('#fff6df', { emissive: '#ffe9bf', emissiveIntensity: .5 }), g, xc, y + fh - .10, -.5); if ((f + (X > 0 ? 1 : 0)) % 2) [[a + .12, .038], [a + .22, .03]].forEach(([px, r]) => { C(g, r, r * .72, r * 1.7, '#a9654a', px, y + .02, .12, 14); [[0, 0, 0], [.6, .3, 0], [-.6, .25, .2], [.1, .55, -.3]].forEach(([u, v, w]) => add(new THREE.IcosahedronGeometry(r * .95, 1), M('#4f8148', { flatShading: true }), g, px + u * r, y + .02 + r * (2.2 + v), .12 + w * r)); }); b(xc + .14, c - .08, y + .28 * fh, y + .74 * fh, -1.24, -1.21, '#59656a'); b(a, c, y + .225, y + .265, .185, .275, white); for (let k = 0; k <= 11; k++) { const x = a + .03 + k * (c - a - .06) / 11; b(x - .017, x + .017, y, y + .23, .205, .255, white); } } b(a, c, 0, .02, 0, .01, paint); }
      if (En) entrance(x0, xc); }
    // columns with small twin brackets under every row of boxes
    for (let i = 0; i <= n; i++) { const x = at(i); b(x - cw, x + cw, 0, yF + .9 * fh, 0, .15, paint); b(x - .06, x + .06, yb - .05, yb + .56 * fh, 0, .47, paint2); b(x - .05, x + .05, yb + .2, yr, 0, .05, paint); for (let r = 1; r <= 5; r++) [-1, 1].forEach(s => { const k = s < 0 ? i - 1 : i; if (k < 0 || k >= n || (k === bal && r < 5)) return; b(x + s * .012, x + s * .05, yl(r) - .24 * fh, yl(r), .13, .47, paint); }); }
    // sloping roof edge
    const x0 = X - .04, x1 = E + .04, S = M(paint, { side: THREE.DoubleSide }), h = yr + .52 * fh; poly(g, S, [quad([x0, yr, .5], [x1, yr, .5], [x1, h, .14], [x0, h, .14]), [[x0, yr, .5], [x0, h, .14], [x0, yr, -.1]], [[x0, h, .14], [x0, h, -.1], [x0, yr, -.1]], [[x1, yr, .5], [x1, h, .14], [x1, yr, -.1]], [[x1, h, .14], [x1, h, -.1], [x1, yr, -.1]]]);
    b(x0, x1, yr - .03, yr + .005, -.1, .5, paint2); b(x0, x1, yr, h, .02, .15, paint2); [x0, x1 - .14].forEach(x => b(x, x + .14, yr, h, -Dp, .1, paint2)); b(x0, x1, yr, h, -Dp, -Dp + .14, paint2); b(X, E, yr, yr + .2, -Dp + .1, -.02, '#d2cabb'); }
  // the entrance: a wide flat canopy with the name board, a shallow arch behind it, a passage through the house
  function entrance(x0, xc) { const a = x0 + cw, c = x0 + bw - cw; wall(g, a, c, 0, gh, -1.3, -1.2, [-.27, .27].map(k => [xc + k - .17, xc + k + .17, .06, .60]), '#8d8674'); [-.27, .27].forEach(k => { b(xc + k - .17, xc + k + .17, .06, .60, -1.84, -1.82, '#2b2a27'); b(xc + k - .17, xc + k + .17, .03, .06, -1.85, -1.2, '#b7ad9b'); [[-.19, -.17], [.17, .19]].forEach(([u, v]) => b(xc + k + u, xc + k + v, .06, .62, -1.2, -1.18, white)); b(xc + k - .19, xc + k + .19, .60, .62, -1.2, -1.18, white); [-1, 1].forEach(q => { b(xc + k + q * .172, xc + k + q * .190, .065, .595, -1.18, -1.02, '#6b5a48'); b(xc + k + q * .168, xc + k + q * .172, .30, .54, -1.155, -1.045, '#9fb0b0'); }); }); b(xc - .30, xc + .30, .70, .715, -.62, -.60, M('#fffaf0', { emissive: '#fff3d6', emissiveIntensity: .8 })); b(a + .015, a + .03, .24, .50, -.95, -.55, '#a08a6b'); b(a + .03, a + .034, .26, .48, -.93, -.57, '#f1eee6'); [[-.90, .42], [-.80, .36], [-.70, .43], [-.86, .31], [-.66, .32]].forEach(([z, v]) => b(a + .034, a + .036, v - .04, v + .03, z - .03, z + .03, '#c9c1b2')); b(xc - .05, xc + .05, .06, .74, -.75, -.65, in1); [[.34, .03], [.2, .06]].forEach(([z, y]) => b(a - .04, c + .04, 0, y, -1.2, z, '#c9c1b2'));
    const q = new THREE.Shape(); q.moveTo(a, .50); q.lineTo(a, gh - .05); q.lineTo(c, gh - .05); q.lineTo(c, .50); q.lineTo(c - .2, .50); q.quadraticCurveTo(xc, .70, a + .2, .50); q.closePath(); add(new THREE.ExtrudeGeometry(q, { depth: .1, bevelEnabled: false, curveSegments: 20 }), paint, g, 0, 0, .02);
    b(x0 - .14, x0 + bw + .14, .47, .56, 0, 1.12, paint); b(x0 - .16, x0 + bw + .16, .545, .575, -.0, 1.14, paint2); [x0 + .02, x0 + bw - .02].forEach(x => b(x - .07, x + .07, 0, .47, .82, .96, paint)); b(xc - .95, xc + .95, .575, .575 + 1.9 / SIGNS.buet[0], 1.05, 1.1, '#7b2632'); label(g, 'buet', 1.9, xc, .575 + .95 / SIGNS.buet[0], 1.103); }
  const X0 = -BL / 2, Xt = X0 + NB * bw, Xs = Xt + TW, Xb = Xs + SW; wing(X0, NB, BAL, -1); wing(Xb, NB + 1, NB - BAL, 0);
  // the strip of stair landings: open and dark, half a floor apart from the rooms; panes in front of the two upper ones
  b(Xs, Xb - .06, 0, yr + .3, -Dp, -1.0, in2); b(Xb - .15, Xb - .06, 0, yr + .3, -1.0, -.16, tow); for (let k = 0; k <= 7; k++) { const y = -.1 + k * fh, y0 = Math.max(0, y); b(Xs - .1, Xb - .06, y0, y + .36, -.3, -.16, tow); b(Xs - .1, Xb - .06, y + .34, y + .37, -.32, -.12, white); if (k < 7) { b(Xs - .1, Xb - .06, y + .37, y + fh, -.98, -.94, dark); if (k > 4) { b(Xs, Xb - .15, y + .37, y + fh, -.24, -.22, '#5d6d74'); for (let i = 1; i < 4; i++) b(Xs + i * .15, Xs + .012 + i * .15, y + .37, y + fh, -.22, -.21, bar1); } } } b(Xs - .1, Xb - .06, yr + .02, yr + .42, -.9, -.16, tow);
  // the tower: plain, taller, round corners, standing well forward; narrow slits on its side; a white room, rails and masts on top
  const th = yr + .98 * fh; slab(g, TW - .16, 4.3, th - .16, .52, tow, (Xt + Xs) / 2, .08, -1.05); for (let f = 0; f < 6; f++) { b(Xt - .012, Xt + .02, yl(f) + .28, yl(f) + .56, .3, .44, glass); b(Xs - .02, Xs + .012, yl(f) + .28, yl(f) + .56, .42, .56, glass); }
  b(Xt + .1, Xs - .15, th, th + .42, -2.7, -.9, white); b(Xt + .03, Xs - .08, th + .42, th + .48, -2.78, -.82, paint); [[.1, .55], [.38, .82], [.65, .62]].forEach(([k, h]) => { C(g, .012, .012, h, '#8a8f92', Xt + k * TW, th + .48, -1.8, 6); b(Xt + k * TW - .03, Xt + k * TW + .03, th + .48 + h * .55, th + .48 + h, -1.8, -1.77, '#dfe2e2'); }); [X0 + 1.6, Xb + 3.6].forEach(x => { b(x, x + 1.5, yr, yr + .52, -2.6, -1.4, '#d9d1c0'); b(x - .07, x + 1.57, yr + .52, yr + .58, -2.68, -1.32, paint); });
  // building, then the garden right in front of it, then the road; one straight way leads through the garden to the entrance
  const xe = (Xb + bw / 2) * SX, xt = Xt * SX, xs = Xs * SX, W2 = BL / 2 * SX + .22, road = '#cbbfa9'; street(buet, 3.5, .8, road); B(buet, 1.75, .03, 4.2, road, xe, -.0215, 1.3);
  tree(buet, -W2 + .75, 1.55, .74, '#3f6b3c'); tree(buet, W2 - .7, 1.6, .70, '#3f6b3c'); tree(buet, xe + 2.2, 2.25, .46, '#7ea04a'); palm(buet, xt + .55, 1.75, .78); palm(buet, W2 - 2.25, 1.95, .70); palm(buet, -W2 + 2.05, 1.95, .70);
  [[xt + 1.55, 1.35, .74], [xt - .55, 1.55, .62], [xs - .2, 2.3, .58], [-W2 + 1.35, 2.45, .54], [xe + 2.75, 1.6, .62], [W2 - 1.35, 2.45, .54]].forEach(p => areca(buet, ...p));
  for (let x = -W2 + .25; x < W2 - .1; x += .43) if (Math.abs(x - xe) > 1.05) bush(buet, x, 2.98, .165, Math.round(x * 2) % 2 ? '#4f8148' : '#649350'); for (let x = -W2 + .45; x < W2 - .3; x += .56) if (Math.abs(x - xe) > 1.15 && (x < xt - .2 || x > xs + .2)) bush(buet, x, -.02, .15, '#5d8f4b');
  [[-5.6, .75, .2], [-3.9, 1.0, .17], [-2.9, .7, .19], [-1.0, .95, .18], [3.5, .85, .18], [4.7, 1.15, .2], [5.9, .8, .17], [-4.7, 1.75, .16], [4.0, 2.2, .16]].forEach(([x, z, r]) => bush(buet, x * SX, z, r, '#5d8f4b'));
}
/* ===== 2. University of Connecticut: Francis L. Castleman Building, measured from the front photo (half of the main house = 4.85) ===== */
const uconn = island(15.4, 14.3 * SX, -4.72, 3.225, -.65, '#86ab62');
{
  const g = new THREE.Group(), K = .93; g.position.set(0, -.12 * K, -.95); g.scale.set(K * SX, K, K * .85); uconn.add(g); const b = BOXES(g);
  const brick = brickM('#7d5046'), brick2 = brickM('#6f463d'), stone = '#d6ccba', stone2 = '#c8bca7', stone3 = '#b7a98f', trim = '#ded5c4', slate = slateM('#62666e'), frame = '#cfd0c6', iron = '#1f2224', lit = blindM('#b4c2c5'), dk = glassM('#36434a'), ashlar = stoneM('#d6ccba');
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
  wall(g, -4.85, 4.85, y.floor, y.wall, -.14, 0, [...ops, [-.235, .235, y.floor, 1.47]], brick); wall(g, -4.85, 4.85, 0, y.belt, -.14, 0, [-1, 1].flatMap(s => X6.map(x => [s * x - .15, s * x + .15, .02, .40])), brick2); b(-4.85, 4.85, 0, y.wall, -D, -.16, brick2); b(-4.89, 4.89, y.belt, y.floor, -D - .03, .045, stone); cornice(-4.85, 4.85, -D, 0);
  [-1, 1].forEach(s => { X6.forEach(x => { win(s * x, y.w1, y.t1, ww, -.09); win(s * x, y.w2, y.t2, ww, -.09); lintel(s * x, y.t1, ww, 0); sill(s * x, y.w1, ww, 0); sill(s * x, y.w2, ww, 0); b(s * x - .15, s * x + .15, .02, .4, -.12, -.09, dk); [-.15, -.05, .05, .14].forEach(k => b(s * x + k, s * x + k + .012, .02, .4, -.09, -.07, frame)); b(s * x - .15, s * x + .15, .2, .213, -.09, -.07, frame); b(s * x - .19, s * x + .19, .40, .435, -.02, .03, stone); }); quoin(s * 4.85, -s, y.floor, y.wall, 0); quoin(s * 1.385, s, y.floor, y.wall, 0); });
  // slate roof: hipped, with the raised slate boxes behind, vents
  const hip = (x0, x1, z0, z1, e, h, rx, rz) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, A = [x0, e, z1], Bq = [x1, e, z1], Cq = [x1, e, z0], Dq = [x0, e, z0], R1 = [cx - rx, e + h, cz + rz], R2 = [cx + rx, e + h, cz + rz], R3 = [cx + rx, e + h, cz - rz], R4 = [cx - rx, e + h, cz - rz]; poly(g, slate, [quad(A, Bq, R2, R1), quad(Bq, Cq, R3, R2), quad(Cq, Dq, R4, R3), quad(Dq, A, R1, R4), quad(R1, R2, R3, R4)]); };
  hip(-5.04, 5.04, -D - .19, .2, y.eave, .94, 2.75, .02); b(-2.78, 2.78, y.eave + .915, y.eave + .955, -D / 2 - .03, -D / 2 + .05, '#54585f'); [-1, 1].forEach(s => { b(s * 3.2, s * 4.75, y.eave, y.eave + .62, -4.9, -3.3, slate); b(s * 3.15, s * 4.8, y.eave + .62, y.eave + .655, -4.95, -3.25, '#4c5057'); hip(Math.min(s * 3.15, s * 4.8), Math.max(s * 3.15, s * 4.8), -4.95, -3.25, y.eave + .655, .13, .5, .45); });
  [[-2.95, -.95], [-2.62, -.95], [2.7, -.75]].forEach(([x, z], i) => { C(g, .032, .032, .2, i === 1 ? '#c9ccce' : '#2e3235', x, y.eave + .42, z, 10); C(g, .05, .05, .02, '#2e3235', x, y.eave + .6, z, 10); });
  // --- stone middle part with pediment
  const pz = .24, cz = pz + .07; const pops = [[-.965 - ww / 2, -.965 + ww / 2, y.w1, y.t1], [.965 - ww / 2, .965 + ww / 2, y.w1, y.t1], [-.965 - ww / 2, -.965 + ww / 2, y.w2, y.t2], [.965 - ww / 2, .965 + ww / 2, y.w2, y.t2]];
  wall(g, -1.385, 1.385, y.belt, y.wall, 0, pz, [...pops, [-.6, .6, y.belt, y.wall]], ashlar); b(-1.385, 1.385, 0, y.belt, 0, pz, stoneM('#c8bca7')); b(-1.43, 1.43, y.belt, y.floor, 0, pz + .04, stone2); [-1, 1].forEach(s => { win(s * .965, y.w1, y.t1, ww, pz - .1); win(s * .965, y.w2, y.t2, ww, pz - .1); [y.w1, y.w2].forEach(v => sill(s * .965, v, ww, pz)); });
  // centre bay: window in a heavy frame, inscribed panel with scrolls on a ledge, arched door
  wall(g, -.64, .64, y.floor, y.wall, 0, cz, [[-.19, .19, 2.03, 2.485], [-.235, .235, y.floor, 1.47]], ashlar); win(0, 2.03, 2.485, .38, cz - .1); [[-.33, -.2], [.2, .33]].forEach(([a, c]) => b(a, c, 1.98, 2.52, cz, cz + .035, stone2)); b(-.33, .33, 2.485, 2.53, cz, cz + .04, stone2); [-1, 1].forEach(s => { b(s * .36, s * .64, 2.36, y.wall, cz, cz + .05, stone); b(s * .435, s * .585, 2.24, 2.5, cz, cz + .085, stone2); for (let i = 0; i < 3; i++) b(s * (.455 + i * .045), s * (.475 + i * .045), 2.27, 2.45, cz + .085, cz + .097, stone3); b(s * .425, s * .595, 2.5, 2.55, cz, cz + .11, trim); });
  b(-.40, .40, 1.76, 1.98, cz, cz + .06, stone2); b(-.33, .33, 1.80, 1.94, cz + .06, cz + .068, stone); label(g, 'eng', .58, 0, 1.868, cz + .071); label(g, 'cast', .98, 0, 1.698, cz + .173); [-1, 1].forEach(s => { [[.445, 1.80, .055], [.40, 1.92, .036]].forEach(([x, v, r]) => { const o = add(new THREE.CylinderGeometry(r, r, .1, 18), stone2, g, s * x, v, cz + .05); o.rotation.x = Math.PI / 2; }); }); b(-.4, .4, 1.965, 2.005, cz, cz + .085, trim); b(-.53, .53, 1.675, 1.75, 0, cz + .17, stone2); b(-.56, .56, 1.725, 1.755, 0, cz + .2, trim); dent(-.52, .52, 1.675, cz + .1);
  { const o = new THREE.Shape(); o.moveTo(-.51, 0); o.lineTo(.51, 0); o.lineTo(.51, 1.1); o.lineTo(-.51, 1.1); o.closePath(); const h = new THREE.Path(); h.moveTo(-.235, 0); h.lineTo(-.235, .655); h.absarc(0, .655, .235, Math.PI, 0, true); h.lineTo(.235, 0); h.closePath(); o.holes.push(h); add(new THREE.ExtrudeGeometry(o, { depth: .09, bevelEnabled: false, curveSegments: 40 }), stone, g, 0, y.floor, cz);
    const rg = new THREE.Shape(); rg.absarc(0, 0, .315, 0, Math.PI); rg.lineTo(-.315, -.655); rg.lineTo(-.235, -.655); rg.lineTo(-.235, 0); const inn = []; for (let i = 0; i <= 30; i++) { const a = Math.PI - Math.PI * i / 30; rg.lineTo(Math.cos(a) * .235, Math.sin(a) * .235); } rg.lineTo(.235, -.655); rg.lineTo(.315, -.655); rg.closePath(); add(new THREE.ExtrudeGeometry(rg, { depth: .03, bevelEnabled: false }), trim, g, 0, y.floor + .655, cz + .09); b(-.05, .05, 1.45, 1.575, cz + .1, cz + .15, trim);
    // a small hall behind the door; the two leaves themselves move and are made in life.js
    const L0 = .76, zc = cz - .02; b(-.235, .235, 1.17, 1.47, zc - .06, zc - .03, '#26302f'); b(-.235, .235, y.floor, L0, -.155, zc + .02, '#a99c86'); b(-.235, .235, L0, 1.47, -.16, -.15, '#4d463c'); b(-.12, .12, L0, 1.08, -.15, -.145, '#2e2b27'); [-1, 1].forEach(s => { b(s * .222, s * .235, L0, 1.17, -.15, zc, '#7f7564'); b(s * .222, s * .235, L0, 1.17, zc - .035, zc + .005, '#5d3826'); }); add(new THREE.SphereGeometry(.026, 14, 10), M('#fff6df', { emissive: '#ffe2ad', emissiveIntensity: .9 }), g, .165, 1.06, -.12);
    b(-.2, .2, L0, L0 + .006, cz + .10, cz + .26, '#5b5148'); b(-.235, .235, 1.17, 1.24, zc - .03, zc + .03, '#2f8a78');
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
    C(g, .032, .045, .1, iron, s * .66, T0, zt - .02, 10); C(g, .014, .024, .62, iron, s * .66, T0 + .08, zt - .02, 10); add(new THREE.CylinderGeometry(.052, .036, .13, 6), M('#f2ead8', { emissive: '#f0dfb8', emissiveIntensity: .25 }), g, s * .66, T0 + .77, zt - .02); C(g, .012, .062, .055, iron, s * .66, T0 + .835, zt - .02, 6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; bar(g, [s * .66 + Math.sin(a) * .037, T0 + .705, zt - .02 + Math.cos(a) * .037], [s * .66 + Math.sin(a) * .053, T0 + .835, zt - .02 + Math.cos(a) * .053], .0028, iron); } [.12, .30, .52, .66].forEach(q => C(g, .024, .024, .008, iron, s * .66, T0 + q, zt - .02, 12)); C(g, .004, .01, .05, iron, s * .66, T0 + .885, zt - .02, 6);
    for (let i = 0; i < 4; i++) b(s * 1.12, s * 1.78, 0, T1 - .058 * i, zt + .52 + i * .115, zt + .52 + (i + 1) * .115, i % 2 ? stone : stone2); [1.12, 1.78].forEach(x => { rail([s * x, T1 + .33, zt + .5], [s * x, .12 + .34, zt + .98]); post(s * x, T1, zt + .5, .33); post(s * x, .1, zt + .98, .36); }); });
  b(-1.86, 1.86, 0, T1, zt - .02, zt + .52, '#d3c8b4'); b(-1.05, 1.05, 0, T1 - .02, zt + .52, zt + .9, stone2); b(-1.0, 1.0, T1 - .02, T1 + .01, zt + .54, zt + .88, '#5b4a37'); for (let i = 0; i < 13; i++) add(new THREE.IcosahedronGeometry(.085 + (i % 3) * .012, 1), M(i % 2 ? '#4f7f4b' : '#5d8f58', { flatShading: true }), g, -.9 + i * .15, T1 + .06, zt + .71); b(-.42, .42, T1 + .12, T1 + .15, zt + .2, zt + .32, '#7a5a3c'); [-.3, .3].forEach(x => b(x - .02, x + .02, T1, T1 + .12, zt + .22, zt + .3, iron));
  // iron fence in front of the low windows
  [-1, 1].forEach(s => { rail([s * 2.0, .44, .52], [s * 4.8, .44, .52], .008); rail([s * 2.0, .2, .52], [s * 4.8, .2, .52], .005); for (let i = 0; i <= 36; i++) post(s * (2.0 + i * .0778), .1, .52, .36); });
  // steel sculpture on the lawn: a tapered post and a leaning frame
  const sc = new THREE.Group(); sc.position.set(4.35 * SX, 0, 2.9); uconn.add(sc); const steel = M('#c6ccd1', { metalness: .25, roughness: .35 }); { const o = add(new THREE.CylinderGeometry(.075, .15, 1.5, 4), steel, sc, 0, .75, 0); o.rotation.y = Math.PI / 4; b.call; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { const f = add(new THREE.BoxGeometry(.09, .05, .09), steel, sc, a * .12, .025, c * .12); }); } const T_ = [0, 1.5, 0], A_ = [-.66, 2.43, .12], Q_ = [.86, 3.05, -.1], R_ = [.53, 2.47, -.05]; [[T_, A_, .04], [A_, Q_, .05], [Q_, T_, .045], [A_, R_, .036]].forEach(([p, q, r]) => { const o = bar(sc, p, q, r, steel); });
  // paths and planting as in the photos
  const pw = '#d5c9b2'; street(uconn, 2.5, .4, paveM(pw));
  tree(uconn, -5.35, 1.95, .60, '#c4562c'); tree(uconn, 5.35, 1.95, .60, '#cf7a2f'); tree(uconn, -4.3, 2.90, .42, '#d99a3a'); tree(uconn, -2.55 * SX, 1.62, .32, '#7ea04a'); tree(uconn, 3.3 * SX, 1.62, .32, '#7ea04a');
  [[-1.95, .19], [-3.35, .22], [-3.9, .26], [-4.45, .22], [4.35, .24], [4.9, .26], [2.05, .19], [5.6, .2], [6.3, .2], [-5.6, .2], [-6.3, .2]].forEach(([x, r]) => bush(uconn, x * SX, 1.62, r * .92, '#4f7f4b'));
}


performance.mark('t built');
// no plant may touch a building: compares every plant with every building part
function checkPlants() {
  world.updateMatrixWorld(true); const bad = [];
  [buet, uconn].forEach((isl, k) => {
    const solid = []; isl.children.filter(c => c.isGroup && c.scale.x !== 1 || c.isGroup && c.children.length > 200).forEach(g => g.traverse(o => { if (o.isMesh && !(o.geometry.type === 'IcosahedronGeometry' || o.geometry.type === 'ConeGeometry')) solid.push(new THREE.Box3().setFromObject(o)); }));
    plants.filter(q => q.p === isl).forEach(q => { const c = new THREE.Vector3(q.x + isl.position.x, q.y, q.z); if (solid.some(b => b.distanceToPoint(c) < q.r)) bad.push([k + 1, q.kind, +q.x.toFixed(2), +q.z.toFixed(2)]); });
    const T = plants.filter(q => q.p === isl && (q.kind === 'tree' || q.kind === 'palm')); T.forEach((a, i) => T.slice(i + 1).forEach(b => { if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < (a.r + b.r) * .8) bad.push([k + 1, a.kind + '/' + b.kind, a.x, b.x]); }));
  }); return bad;
}
if (new URLSearchParams(location.search).has('check')) { window.__bad = checkPlants(); const n = plants.length; for (const g of [buet, uconn]) reg(g, 'WRONG', 3, 1.5, -2.5, .5); window.__selftest = checkPlants().filter(b => b[1] === 'WRONG').length + ' of 2 wrong plants found'; plants.length = n; window.__plants = n; }
// every plate turns around its own middle
[buet, uconn].forEach(isl => { const m = isl.userData.rim, c = isl.userData.mid; isl.children.forEach(o => o.position.z -= c); m[1] -= c; m[2] -= c; });
// join the still pieces of each campus into a few big ones, so that it runs smoothly
[buet, uconn].forEach(isl => {
  world.updateMatrixWorld(true); const inv = isl.matrixWorld.clone().invert(), bin = new Map(), old = [];
  const big = isl.userData.big = [], D3 = new THREE.Vector3();      // the parts that can hide a person: without the small things on the walls
  isl.traverse(o => { if (!o.isMesh || o.material.map) return; const k = o.material.uuid + o.castShadow + !!o.userData.plant; if (!bin.has(k)) bin.set(k, { m: o.material, s: o.castShadow, w: o.userData.plant, g: [] });
    const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); q.applyMatrix4(o.matrixWorld).applyMatrix4(inv); bin.get(k).g.push(q); if (!o.userData.plant) { q.computeBoundingBox(); const d = q.boundingBox.getSize(D3).toArray().sort((a, b) => a - b); if ((d[1] > .06 && d[2] > .12) || o.material === M('#1f2224') || o.material.metalness > .2) big.push(q); } old.push(o); });
  old.forEach(o => o.removeFromParent()); bin.forEach(b => { const o = new THREE.Mesh(mergeGeometries(b.g), b.m); o.castShadow = b.s; o.receiveShadow = true; o.userData.plant = b.w; isl.add(o); });
});

performance.mark('t joined');
/* ---------- quiet landscape: only the buildings keep their colours ---------- */
[...Object.values(mats), ...Object.values(BR)].forEach(m =>{ const h={}; m.color.getHSL(h); const c='#'+m.color.getHexString(); if(['#2f8a78','#5f8f98'].includes(c)) return; const green=h.h>.16&&h.h<.45&&h.s>.12, fall=['#c4562c','#cf7a2f','#d99a3a','#b9a23c','#c4512f','#d98a35','#e0a63c','#6b2b33','#7a323a','#b8552f'].includes(c), wood=['#8d7358','#7d6650','#a89b78','#6b4a35','#5b4636','#7c8f3f','#5b4a37'].includes(c); if(green||fall||wood){ const L=.80+(h.l-.4)*.22; m.color.setHSL(.115,.14,wood?.70:Math.min(.90,Math.max(.76,L))); m.needsUpdate=true; } });

['#8fae70', '#86ab62'].forEach(k => M(k).color.setHSL(.105, .08, .53)); [M('#cbbfa9'), paveM('#d5c9b2')].forEach(m => m.color.setHSL(.085, .24, .39)); ['#4f8148', '#649350', '#5d8f4b', '#4f7f4b'].forEach(k => M(k, { flatShading: true }).color.setHSL(.17, .09, .47));      // ground, paths and hedges: deeper than the white figures and trees, so that the people can be seen

/* ---------- a light wind from left to right: only the plants move, the higher the more ---------- */
const WIND = { t: { value: calm ? +(q0.get('wind') || 0) : 0 }, d: { value: new THREE.Vector2(1, 0) }, s: { value: new THREE.Vector2(.32, -.8) } }, WM = {};      // time, direction of the wind, and how far a shadow reaches for one unit of height
const SWAY = `float h = max(position.y, 0.), q = dot(position.xz, uD), a = .05 * pow(h, 1.1), w = sin(uT * 1.35 - q * .5) * .62 + sin(uT * 2.2 - q * .85 + position.z) * .26 + .3;
    transformed.xz += uD * w * a; transformed.y += sin(uT * 3.1 + position.x * 5. + position.z * 7.) * .007 * h;`;
const windy = m => WM[m.uuid] ||= Object.assign(m.clone(), { onBeforeCompile(s) { s.uniforms.uT = WIND.t; s.uniforms.uD = WIND.d; s.vertexShader = 'uniform float uT; uniform vec2 uD;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { ${SWAY} }`); } });
[buet, uconn].forEach(isl => isl.children.forEach(o => { if (o.userData.plant) o.material = windy(o.material); }));

/* ---------- the small life around the buildings (life.js) ---------- */
// each plant is drawn once more, laid flat on the ground away from the sun, by the same wind; three slightly moved layers make a soft edge, and the stencil keeps overlapping leaves from getting darker
function swayingShadow(isl, L) { const g = mergeGeometries(L), [w, z0, z1] = isl.userData.rim; return [0, 1, 2].map(i => { const a = i * 2.094 + .4, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: i + 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    uniforms: { uT: WIND.t, uD: WIND.d, uS: WIND.s, uJ: { value: new THREE.Vector2(Math.cos(a), Math.sin(a)) }, uR: { value: new THREE.Vector4(w - .08, z0 + .08, z1 - .08, RAD) } },
    vertexShader: `uniform float uT; uniform vec2 uD, uS, uJ; varying vec2 vP; void main() { vec3 transformed = position; ${SWAY} float k = max(transformed.y, 0.); vP = transformed.xz + uS * k + uJ * (.004 + .016 * k); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, .012, vP.y, 1.); }`,
    fragmentShader: `uniform vec4 uR; varying vec2 vP; void main() { vec2 e = vec2(abs(vP.x) - (uR.x - uR.w), vP.y - (uR.z - uR.w)); if (abs(vP.x) > uR.x || vP.y < uR.y || vP.y > uR.z || (e.x > 0. && e.y > 0. && length(e) > uR.w)) discard; gl_FragColor = vec4(.235, .227, .220, .138); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 2 + i; o.frustumCulled = false; o.visible = false; isl.add(o); return o; }); }
const PEOPLE = window.LIFE ? LIFE(buet, uconn) : { step() { } }, TIME = +(q0.get('t') || 31);      // TIME: the moment shown in still pictures

performance.mark('t life');
/* ---------- viewer: each campus large, in its own picture; it can be turned left, right, up and down ---------- */
const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.ShadowMaterial({ opacity: .07 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.29; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(20, 1.7, 1, 900), YC = 2.45, TURN = .72, LOW = .08, HIGH = .34, REST = .21, BX = 1.44, FOOT = -.912, GO = .56, LENS = 4.3;      // LENS: the same for both, so that the same angle also looks the same      // BX, FOOT: the picture is larger than its place on the page (more room at the sides and above), so a turned model never has to shrink or gets cut
// w, d: half size of the lawn; bw, bd, h: half size and height of the building with its trees
// when the page opens, the two stand tilted and turn once, together, until they look straight at the visitor: this shows that they are real 3D models
const SITE = { buet: { g: buet }, uconn: { g: uconn } };
// A: the angle of both.  They stand alike and turn together: whoever turns one, turns both
const YAW = 0, y0 = calm ? +(q0.get('yaw') || YAW) : -.78, p0 = calm ? +(q0.get('tilt') || REST) : .33, A = { yaw: y0, ty: y0, p: p0, tp: p0, hold: false, touched: calm && q0.has('yaw') };      // ?still&yaw=..&tilt=.. : a picture at any angle
const Q = views.map(v => { const c = SITE[v.dataset.k], cv = v.querySelector('canvas'); return Object.assign(c, { v, cv, x2: cv.getContext('2d'), yaw: A.yaw, p: REST, on: false }); });
// two pictures lie on top of each other: the building with its ground and shadows, drawn once, and the moving plants, drawn again and again (light work)
const hide = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); scene.remove(sun);
Q.forEach(c => { c.g.visible = false; c.g.position.set(0, 0, 0); c.st = []; c.pl = []; c.g.updateMatrixWorld(true); const inv = c.g.matrixWorld.clone().invert(), L = [];
  const life = c.life = c.g.userData.life || new THREE.Group(); c.g.remove(life);
  c.g.traverse(o => { if (!o.isMesh) return; if (o.userData.plant) { o.geometry.computeBoundingBox(); o.castShadow = false; return c.pl.push(o); } c.st.push(o); if (!o.material.map) L.push(o.geometry); });
  c.shade = swayingShadow(c.g, c.pl.map(o => o.geometry)); c.occ = new THREE.Mesh(mergeGeometries(c.g.userData.big), hide); c.occ.renderOrder = -1; c.occ.visible = false; c.g.add(c.occ, life); { const [w, a, b] = c.g.userData.rim; c.pl.box = { geometry: { boundingBox: new THREE.Box3(new THREE.Vector3(-w - .7, 0, a), new THREE.Vector3(w + .7, 4.3, b + .3)) }, matrixWorld: c.g.matrixWorld }; }      // stands in for the building, unseen: plants behind it stay hidden
  c.sun = sun.clone(); Object.assign(c.sun.shadow, { normalBias: sun.shadow.normalBias, autoUpdate: false }); c.sun.visible = false; scene.add(c.sun);
  const t = document.createElement('canvas'); c.cv.after(t); c.top = t; c.y2 = t.getContext('2d'); c.wt = 0; });
const clamp = (a, b, x) => Math.max(a, Math.min(b, x));
const Z = { c: null, k: 1, tk: 1, x: 0, y: 0, tx: 0, ty: 0, w: 1, h: 1 };      // the zoom: which building, how large, how far moved
let W = 0, H = 0, raf = 0, last = 0, now0 = performance.now();
function sky() {      // the clouds have their own strip: always below the menu and above the highest roof
  const e = document.querySelector('.sky'), t = document.querySelector('.trio'); if (!e || !t) return; if (innerWidth < 821) { CLOSER = 1; e.style.cssText = ''; return; }
  const v = views[0].getBoundingClientRect(), o = t.getBoundingClientRect().top; CLOSER = clamp(1, 1.08, (v.bottom - 80) / (v.width * .625)); const roof = v.bottom - v.width * .585 * CLOSER - 8, menu = document.querySelector('.bar').getBoundingClientRect().bottom - 15, top = Math.max(menu, roof - 150); e.style.bottom = 'auto'; e.style.top = top - o + 'px'; e.style.height = Math.max(34, roof - top) + 'px'; }
const surface = (w, h) => { if (w === W && h === H) return; W = w; H = h; renderer.setPixelRatio(1); renderer.setSize(W, H, false); };      // exactly as large as the picture that is drawn: nothing is wasted
function size() {      // every picture has its own size; one drawing surface, as large as the largest, serves all of them
  const R = Math.min(3, (devicePixelRatio || 1) * 2), R1 = Math.min(2.2, (devicePixelRatio || 1) * 1.3); let ok = false;      // R1: the moving sheet, drawn 25 times a second
       // drawn twice as large as shown, so that thin bars and bricks stay crisp
  Q.forEach(c => { const r = c.cv.getBoundingClientRect(), f = Z.c === c && c.W ? r.width / c.W : 1; if (f !== 1) { Z.x *= f; Z.y *= f; Z.tx *= f; Z.ty *= f; } c.W = Math.round(r.width); c.H = Math.round(r.height); if (!c.W) return; ok = true; c.cv.width = Math.round(c.W * R); c.cv.height = Math.round(c.H * R); c.top.width = Math.round(c.W * R1); c.top.height = Math.round(c.H * R1); c.dirty = true; }); if (!ok) return;
  sky(); if (Z.c) { stageSize(); keep(); } kick(); }
function drawn(c, x) {      // the still picture stays if this computer cannot really draw the 3D (the place where the building should be is empty)
  const w = x.canvas.width, h = x.canvas.height, d = x.getImageData(w * .4 | 0, h * .8 | 0, Math.max(1, w * .2 | 0), 4).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n > d.length / 16; }
function edge(c, Y, P, yl, f) {      // walks once round the edge of the plate, seen at this angle: how far right or left, how high, how near
  const [w, z0, z1] = c.g.userData.rim, cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(P), sp = Math.sin(P);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i <= 6; i++) { const t = i / 12 * Math.PI, r = b > 0 ? RAD : RB, x = a * (w - r + r * Math.cos(t)), z = (b > 0 ? z1 : z0) + b * r * (Math.sin(t) - 1), Z = -x * sy + z * cy, h = -.3 - yl; f(x * cy + z * sy, h * cp - Z * sp, Z * cp + h * sp); }
}
function fit(c) {      // the place from which the plate, seen from the front, fills exactly the width of its place on the page. The same distance is kept at every angle, so nothing ever shrinks
  const hx = Math.tan(cam.fov * Math.PI / 360) * cam.aspect / BX; let D = 0; edge(c, YAW, REST, YC, (X, u, n) => { D = Math.max(D, Math.abs(X) / hx + n); }); return D;
}
const UP = new THREE.Vector3(0, 1, 0);
// the opening: from far away and turned, the buildings come nearer and turn to the front, and stay a little nearer than their place, so that one sees the people walk.  When a building is turned by hand it steps back to its place, so that the two never touch
const OPEN = { on: !calm, t: 0, far: .62, yaw: -.78, tilt: .33, ms: 4000, e: +(q0.get('open') || 0), mix: !calm || q0.has('open') ? 1 : 0 }; let CLOSER = 1.08;
const smooth = x => { x = clamp(0, 1, x); return x * x * (3 - 2 * x); };
const sizeOf = (Y, P) => { const rest = 1 + (CLOSER - 1) * (1 - smooth(Math.abs(Y) / .42)) * (1 - smooth(Math.abs(P - REST) / .16)); return rest + (OPEN.far + (CLOSER - OPEN.far) * OPEN.e - rest) * OPEN.mix; };
const home = c => { const k = sizeOf(c.yaw, c.p); return { k, x: c.W / 2 * (1 - k), y: (1 - FOOT) / 2 * c.H * (1 - k) }; };      // the same, said as a zoom
function aim(c) {
  Q.forEach(o => { o.g.visible = o.sun.visible = o === c; }); const Y = c.yaw; cam.aspect = c.W / c.H; cam.fov = Math.atan(c.H / (2 * LENS * c.W / BX)) * 114.5916;
  const D = c.D = fit(c), y = YC - .35 * clamp(0, 1, (c.p - REST) / (HIGH - REST));      // seen from above, the model stays in the middle
  cam.position.set(0, y + Math.sin(c.p) * D, Math.cos(c.p) * D); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); { const t = Math.tan(cam.fov * Math.PI / 360); let low = 9; edge(c, Y, c.p, y, (X, u, n) => { low = Math.min(low, u / ((D - n) * t)); }); cam.projectionMatrix.elements[9] = low - FOOT; }      // the lowest edge of the plate always stays on one line above the words, at every angle
  if (Z.c !== c) { const s = sizeOf(Y, c.p); cam.projectionMatrix.premultiply(new THREE.Matrix4().set(s, 0, 0, 0, 0, s, 0, FOOT * (1 - s), 0, 0, 1, 0, 0, 0, 0, 1)); }
  if (Z.c === c) {
    if (Z.pv) { cam.updateMatrixWorld(); const v = Z.pv.clone().applyAxisAngle(UP, Y).project(cam), b = [(v.x + 1) / 2 * c.W, (1 - v.y) / 2 * c.H]; if (Z.pb) { const dx = b[0] - Z.pb[0], dy = b[1] - Z.pb[1]; Z.x -= dx * Z.k; Z.y -= dy * Z.k; if (!Z.closing) { Z.tx -= dx * Z.tk; Z.ty -= dy * Z.tk; } } Z.pb = b; }      // the place one looks at stays where it is while the building turns
    const h = c.cv.getBoundingClientRect(), sx = c.W * Z.k / Z.w, sy = c.H * Z.k / Z.h, L = h.left + Z.x, T = h.top + Z.y; cam.projectionMatrix.premultiply(new THREE.Matrix4().set(sx, 0, 0, 2 * L / Z.w + sx - 1, 0, sy, 0, 1 - 2 * T / Z.h - sy, 0, 0, 1, 0, 0, 0, 0, 1)); }      // the same view, larger and moved: at size 1 it lies exactly on the picture in the page
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); c.g.rotation.y = Y; WIND.d.value.set(Math.cos(Y), Math.sin(Y)); WIND.s.value.set(.32 * Math.cos(Y) + .8 * Math.sin(Y), .32 * Math.sin(Y) - .8 * Math.cos(Y));
  if (c.sy !== Y) { c.sy = Y; c.sun.shadow.needsUpdate = true; }
}
// kind: 0 = the still building, 1 = plants and people on top of it, 2 = everything at once (while something is being turned or zoomed: one drawing instead of two);  q: sharpness
let dry = false;      // for tests: everything moves, nothing is drawn
function paint(c, kind, q) {
  if (dry) return;
  const moving = kind === 1, F = Z.c === c ? Z : c, to = kind ? F.y2 : F.x2, cv = to.canvas, w = Math.round(cv.width * q), h = Math.round(cv.height * q); surface(cv.width, cv.height);
  c.st.forEach(o => o.visible = !moving); floor.visible = !moving; c.occ.visible = moving; c.life.visible = kind > 0 && !q0.has('empty'); c.shade.forEach(o => o.visible = kind > 0); if (kind) PEOPLE.step(c.g, calm ? TIME : performance.now() / 1000 + 40, c.yaw, WIND.t.value); c.pl.forEach(o => { o.material.colorWrite = o.material.depthWrite = kind > 0; });
  let [a, b, d, e] = [0, 0, w, h];
  if (moving) { a = b = 9; d = e = -9; const v = new THREE.Vector3(); c.g.updateMatrixWorld(true); cam.updateMatrixWorld(); [...c.pl, c.pl.box].forEach(o => { const m = o.geometry.boundingBox; for (let i = 0; i < 8; i++) { v.set(i & 1 ? m.max.x : m.min.x, i & 2 ? m.max.y : m.min.y, i & 4 ? m.max.z : m.min.z).applyMatrix4(o.matrixWorld).project(cam); a = Math.min(a, v.x); d = Math.max(d, v.x); b = Math.min(b, v.y); e = Math.max(e, v.y); } });      // only the part of the picture where plants are
    const X = t => Math.max(0, Math.min(w, Math.round((t + 1) / 2 * w))), Z = t => Math.max(0, Math.min(h, Math.round((1 - t) / 2 * h))); [a, b, d, e] = [X(a - .03), Z(e + .03), X(d + .03), Z(b - .03)]; }
  if (moving && (d <= a || e <= b)) return to.clearRect(0, 0, cv.width, cv.height); renderer.setViewport(0, H - h, w, h); renderer.setScissor(a, H - e, d - a, e - b); renderer.setScissorTest(moving); renderer.render(scene, cam); renderer.setScissorTest(false);
  to.clearRect(0, 0, cv.width, cv.height); if (d > a && e > b) to.drawImage(renderer.domElement, a, b, d - a, e - b, a / q, b / q, (d - a) / q, (e - b) / q);
}
function draw(c, now, fast) {      // while it moves: one drawing with everything, at the resolution of the screen; as soon as it rests: the building once more, extra sharp
  const F = Z.c === c ? Z : c; if (fast && Z.c) { ms += (Math.min(60, dtms) - ms) * .1; sharp = clamp(.6, 1, sharp + (ms > 30 ? -.04 : ms < 21 ? .02 : 0)); } aim(c);
  if (fast) { paint(c, 2, Z.c ? sharp : 1); if (!c.soft) { F.x2.clearRect(0, 0, F.cv.width, F.cv.height); } } else { paint(c, 0, 1); paint(c, 1, 1); }
  c.soft = fast; c.wt = now; if (!c.ready && drawn(c, fast ? c.y2 : c.x2)) { c.ready = true; c.v.classList.add('ready'); performance.mark('3d ' + c.v.dataset.k); }
}
let side = null, ms = 16, sharp = 1, dtms = 16;
function frame(now) {
  raf = 0; const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; dtms = dt * 1000; let more = false; if (!calm) WIND.t.value = now / 1000;
  const k = 1 - Math.exp(-dt * (A.hold ? 12 : A.touched ? 5 : 1.35)); A.yaw += (A.ty - A.yaw) * k; A.p += (A.tp - A.p) * k; let move = Math.abs(A.ty - A.yaw) + Math.abs(A.tp - A.p) > .0008;
  if (OPEN.on) { if (A.touched || Z.c) OPEN.on = false; else { if (!OPEN.t && Q.some(c => c.ready)) OPEN.t = now; const x = OPEN.t ? clamp(0, 1, (now - OPEN.t) / OPEN.ms) : 0; OPEN.e = (1 - Math.cos(Math.PI * Math.pow(x, .78))) / 2;      // sets off at once, arrives softly
    A.yaw = A.ty = OPEN.yaw * (1 - OPEN.e); A.p = A.tp = REST + (OPEN.tilt - REST) * (1 - OPEN.e); move = true; if (x === 1) { OPEN.on = false; OPEN.mix = 0; performance.mark('opened'); } } if (!OPEN.on && !Z.used) document.body.classList.add('invite'); }
  else if (OPEN.mix > 0 && !calm) { OPEN.mix = Math.max(0, OPEN.mix - dt * 2.5); move = true; }
  if (side !== A.yaw > 0) { side = A.yaw > 0; Q.forEach((c, i) => c.v.style.zIndex = side ? 3 - i : 1 + i); }      // the one that stands nearer lies on top
  const zoom = Z.c && zoomStep(dt); if (zoom) more = true;
  for (const c of Q) { c.yaw = A.yaw; c.p = A.p; if (Z.c && Z.c !== c) { c.dirty = true; continue; } if (Z.c) { if (move || zoom || c.dirty || c.soft) { draw(c, now, move || zoom); c.dirty = false; } else if (!calm && now - c.wt > 28) { c.wt = now; aim(c); paint(c, 1, 1); } if (!calm || c.soft) more = true; continue; } if (!c.on) { c.dirty = true; continue; }
    if (move || c.dirty || c.soft) { draw(c, now, move); c.dirty = false; } else if (!calm && now - c.wt > 40) { c.wt = now; aim(c); paint(c, 1, 1); } if (move || c.soft || !calm) more = true; }      // the wind: 25 small pictures a second
  if (more && !document.hidden) kick();
}
function kick() { if (!raf) raf = requestAnimationFrame(frame); }
/* ---------- zoom: the wheel (or two fingers) brings a building nearer, right where the mouse is; the rest of the page fades. A click on a building, or the magnifier, shows the whole building as large as the window. Drag turns it, the right button (or two fingers) moves it. Esc or the x goes back ---------- */
const stageBox = document.createElement('div'); stageBox.className = 'stage'; stageBox.innerHTML = '<canvas></canvas><canvas></canvas>'; document.body.append(stageBox); { const [a, b] = stageBox.children; Object.assign(Z, { cv: a, x2: a.getContext('2d'), y2: b.getContext('2d'), top2: b }); }
const ICON = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="${d}"/></svg>`, LENSE = 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.3 15.3 20 20M10.5 7.7v5.6M7.7 10.5h5.6';
const tools = document.createElement('div'); tools.className = 'ztools'; tools.innerHTML = [['out', 'Zoom out', 'M6 12h12'], ['in', 'Zoom in', 'M12 6v12M6 12h12'], ['close', 'Back to the page', 'M7 7l10 10M17 7 7 17']].map(([k, t, d]) => `<button type="button" data-z="${k}" aria-label="${t}" title="${t}">${ICON(d)}</button>`).join(''); document.body.append(tools);
const NEAR = 8, TURNZ = 1.15, HIGHZ = .80;      // the nearest zoom; how far one can turn and look from above while zoomed
function stageSize() {      // the moving sheet has exactly the points of the screen, the resting building half as many again: sharp at every zoom, because everything is drawn anew, never enlarged
  const r = devicePixelRatio || 1; Z.w = innerWidth; Z.h = innerHeight; [[Z.cv, r * (Z.w * Z.h * r * r > 4.2e6 ? 1.15 : 1.5)], [Z.top2, r]].forEach(([v, k]) => { v.width = Math.round(Z.w * k); v.height = Math.round(Z.h * k); }); Z.c.dirty = true; }
const homeward = () => { const o = home(Z.c); Z.tk = o.k; Z.tx = o.x; Z.ty = o.y; };
function keep() {      // the building never leaves the window
  const h = Z.c.cv.getBoundingClientRect(), v = Z.c.v.getBoundingClientRect(), k = Z.tk, a = v.left - h.left, b = v.top - h.top; if (Z.closing || k <= home(Z.c).k * 1.002) { Z.closing = true; Z.pv = Z.pb = null; A.ty = clamp(-TURN, TURN, A.ty); A.tp = clamp(LOW, HIGH, A.tp); homeward(); return; }
Z.tx = clamp(Z.w * .35 - h.left - (a + v.width) * k, Z.w * .65 - h.left - a * k, Z.tx); Z.ty = clamp(Z.h * .38 - h.top - (b + v.height) * k, Z.h * .60 - h.top - (b - v.height * .1) * k, Z.ty); }
function zoomAt(c, f, mx, my, now) {      // f times larger; the point under the mouse stays where it is
  if (!c.ready) return; if (!Z.c) { if (f <= 1) return; { const o = home(c); Object.assign(Z, { c, k: o.k, tk: o.k, x: o.x, y: o.y, tx: o.x, ty: o.y, pv: null, pb: null, closing: false }); } c.sun.shadow.mapSize.set(4096, 4096); if (c.sun.shadow.map) { c.sun.shadow.map.dispose(); c.sun.shadow.map = null; } c.sun.shadow.needsUpdate = true; stageSize(); document.body.classList.add('zoomed'); document.body.classList.remove('invite'); Z.used = true; A.touched = true; }
  const h = Z.c.cv.getBoundingClientRect(), k = clamp(.5, NEAR, Z.tk * f), g = k / Z.tk; if (f > 1) Z.closing = false; Z.tx = mx - h.left - (mx - h.left - Z.tx) * g; Z.ty = my - h.top - (my - h.top - Z.ty) * g; Z.tk = k; keep(); if (now) { Z.k = Z.tk; Z.x = Z.tx; Z.y = Z.ty; } kick(); }
// one fixed step: the whole building fills the window, ready to be turned
function openUp(c) { if (Z.c && Z.c !== c) return; const v = c.v.getBoundingClientRect(), h = c.cv.getBoundingClientRect(), K = Math.max(innerWidth < 821 ? 2.1 : 1.35, Math.min(.88 * innerWidth / v.width, (innerHeight - 190) / (v.width * .62))); zoomAt(c, K / (Z.c ? Z.tk : 1), innerWidth / 2, innerHeight / 2); if (!Z.c) return; Z.tk = K; Z.tx = innerWidth / 2 - h.left - (v.left - h.left + v.width / 2) * K; Z.ty = (innerHeight + 4) / 2 - h.top - (v.bottom - h.top - v.width * .30) * K; Z.whole = K; kick(); }
const ray = new THREE.Raycaster();
function pivot() {      // round which place shall it turn?  the whole building: round its middle; near: round what is in the middle of the window
  const c = Z.c; let p = null; Z.pv = Z.pb = null; if (Z.tk > (Z.whole || 2) * 1.25) { aim(c); c.g.updateMatrixWorld(true); cam.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(0, -.04), cam); const q = ray.intersectObject(c.occ)[0]; if (q) p = c.g.worldToLocal(q.point.clone()); } Z.pv = p || new THREE.Vector3(0, 1.6, 0); }
function zoomStep(dt) {
  if (Z.closing) homeward();
  const q = 1 - Math.exp(-dt * (Z.hold ? 30 : 9)), d = Math.abs(Z.tk - Z.k) / Z.k + (Math.abs(Z.tx - Z.x) + Math.abs(Z.ty - Z.y)) / 900; if (d < .0012) { Z.k = Z.tk; Z.x = Z.tx; Z.y = Z.ty; } else { Z.k += (Z.tk - Z.k) * q; Z.x += (Z.tx - Z.x) * q; Z.y += (Z.ty - Z.y) * q; }
  const o = clamp(0, 1, (Z.k / home(Z.c).k - 1) / .40); document.body.style.setProperty('--rest', (1 - o).toFixed(3)); stageBox.classList.add('on'); Z.c.v.classList.add('away'); tools.classList.toggle('on', o > .3 && !Z.closing);
  if (Z.closing && Z.k === Z.tk && Math.abs(A.ty - A.yaw) + Math.abs(A.tp - A.p) < .001) { const c = Z.c; Z.c = null; stageBox.classList.remove('on'); tools.classList.remove('on'); c.v.classList.remove('away'); document.body.style.removeProperty('--rest'); document.body.classList.remove('zoomed'); Q.forEach(q => q.dirty = true); c.sun.shadow.mapSize.set(2048, 2048); if (c.sun.shadow.map) { c.sun.shadow.map.dispose(); c.sun.shadow.map = null; } c.sun.shadow.needsUpdate = true; return true; }
  return d >= .0012; }
const back = () => { if (Z.c) { Z.closing = true; keep(); kick(); } };
function wheel(c, o) { const f = Math.exp(-o.deltaY * (o.deltaMode === 1 ? 33 : o.deltaMode === 2 ? 400 : 1) * (o.ctrlKey ? .009 : .0019)); if (!Z.c && f <= 1) return; o.preventDefault(); zoomAt(c, f, o.clientX, o.clientY); }
tools.addEventListener('click', o => { const b = o.target.closest('button'); if (!b || !Z.c) return; b.dataset.z === 'close' ? back() : zoomAt(Z.c, b.dataset.z === 'in' ? 1.6 : 1 / 1.6, Z.w / 2, Z.h / 2); }); addEventListener('keydown', o => { if (!Z.c) return; if (o.key === 'Escape') back(); if (o.key === '+' || o.key === '=') zoomAt(Z.c, 1.35, Z.w / 2, Z.h / 2); if (o.key === '-') zoomAt(Z.c, 1 / 1.35, Z.w / 2, Z.h / 2); });
stageBox.addEventListener('wheel', o => { if (Z.c) wheel(Z.c, o); }, { passive: false }); stageBox.addEventListener('contextmenu', o => o.preventDefault());
{ let s = null, two = null; const P = new Map(), held = b => { A.hold = Z.hold = b; Q.forEach(o => o.v.classList.toggle('held', b)); stageBox.classList.toggle('held', b); }, start = (o, c, pan) => { s = { t: performance.now(), far: 0, x: o.clientX, y: o.clientY, ty: A.ty, tp: A.tp, zx: Z.tx, zy: Z.ty, zoomed: !!Z.c, pan, c }; if (Z.c && !pan) pivot(); };      // left button or one finger: turn; right button or two fingers: move
  const span = () => { const [a, b] = [...P.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2]; };
  [...Q.map(c => [c.v, c]), [stageBox, null]].forEach(([e, own]) => {
    e.addEventListener('pointerdown', o => { if (o.target.closest('button') || o.button === 1 || (o.button === 2 && !Z.c)) return; const c = own || Z.c; if (!c) return; P.set(o.pointerId, { x: o.clientX, y: o.clientY }); e.setPointerCapture(o.pointerId); A.touched = true; held(true); if (P.size === 2) two = [...span(), c]; else start(o, c, o.button === 2); });
    e.addEventListener('pointermove', o => { if (!P.has(o.pointerId)) return; P.set(o.pointerId, { x: o.clientX, y: o.clientY });
      if (P.size === 2 && two) { const [d, x, y] = span(); zoomAt(two[3], d / two[0], x, y); if (Z.c) { Z.tx += x - two[1]; Z.ty += y - two[2]; keep(); } two = [d, x, y, two[3]]; return; } if (!s || P.size > 1) return; const dx = o.clientX - s.x, dy = o.clientY - s.y; s.far = Math.max(s.far, Math.hypot(dx, dy)); if (s.far < 4) return;
      if (s.pan) { Z.tx = s.zx + dx; Z.ty = s.zy + dy; keep(); } else { const near = !!Z.c, w = Math.max(...Q.map(q => q.W)) * (near ? Math.pow(Z.k, .6) : 1), T = near ? TURNZ : TURN; A.ty = clamp(-T, T, s.ty + dx / w * 2.7); A.tp = clamp(LOW, near ? HIGHZ : HIGH, s.tp + dy / w * 2.4); } kick(); });
    ['pointerup', 'pointercancel'].forEach(n => e.addEventListener(n, o => { if (n === 'pointerup' && s && own && !Z.c && P.size === 1 && s.far < 4 && performance.now() - s.t < 500) openUp(own); P.delete(o.pointerId); if (P.size < 2) two = null; if (P.size === 1) { const [q] = P.values(); start({ clientX: q.x, clientY: q.y }, own || Z.c); } if (!P.size) { s = null; held(false); } })); }); }
Q.forEach(c => { c.v.addEventListener('wheel', o => wheel(c, o), { passive: false }); 
  const b = document.createElement('button'); b.type = 'button'; b.className = 'zbtn'; b.title = 'Zoom in'; b.setAttribute('aria-label', 'Zoom in'); b.innerHTML = ICON(LENSE); b.addEventListener('click', () => openUp(c)); b.addEventListener('dblclick', o => o.stopPropagation()); c.v.append(b);
  new IntersectionObserver(i => { c.on = i[i.length - 1].isIntersecting; if (c.on) { c.dirty = true; kick(); } }, { rootMargin: '80px' }).observe(c.v);
});
// ?still&zoom=uconn,5,.5,.8 : a near picture (times larger, place in the picture from left and top)
if (calm && q0.has('zoom')) { const [k, f, x, y] = q0.get('zoom').split(','), t = setInterval(() => { const c = SITE[k]; if (!c.ready || document.readyState !== 'complete' || document.fonts.status !== 'loaded') return; clearInterval(t); const r = c.v.getBoundingClientRect(), px = r.left + r.width * x, py = r.top + r.height * y; zoomAt(c, +f, px, py, true); Z.tx += Z.w / 2 - px; Z.ty += Z.h / 2 - py; keep(); Z.x = Z.tx; Z.y = Z.ty; kick(); }, 60); }
{ const o = new ResizeObserver(size); views.forEach(v => o.observe(v)); } { const o = new ResizeObserver(sky); ['.trio', '.journey main', '.bar'].forEach(k => { const e = document.querySelector(k); if (e) o.observe(e); }); if (document.fonts) document.fonts.ready.then(sky); addEventListener('load', sky); addEventListener('resize', () => { if (Z.c) { stageSize(); keep(); kick(); } }); }      // the clouds find their place again when late fonts move the page
 document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); }); size(); performance.mark('t drawing');
PICS.push(() => { Q.forEach(c => c.dirty = true); kick(); });      // draw again when the names have loaded
// test helper: how far a model reaches outside its picture at an angle (0 = everything visible)
// test helper: milliseconds for one picture, with the graphics chip made to finish (median of n)
const bench = (k, moving, n = 15) => { const c = SITE[k], gl = renderer.getContext(), px = new Uint8Array(4), L = []; for (let i = 0; i < n; i++) { const a = performance.now(); aim(c); paint(c, +moving, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); L.push(performance.now() - a); } L.sort((a, b) => a - b); return +L[n >> 1].toFixed(1); };
window.__journey = { set dry(v) { dry = v; }, OPEN, sizeOf, bench, openUp, cam, tick(n = 60, step = 16.7) { if (raf) cancelAnimationFrame(raf); for (let i = 0; i < n; i++) { const t = last + step; raf = 0; frame(t); if (raf) cancelAnimationFrame(raf); } last = performance.now(); raf = 0; kick(); }, Z, zoomAt, back, PEOPLE, TURN, LOW, HIGH, SITE, A, YAW, GO, outside(k, a, p) { const c = SITE[k], v = new THREE.Vector3(), o = [c.yaw, c.p]; c.yaw = a; c.p = p; draw(c, now0); scene.updateMatrixWorld(true); let m = -1; c.g.children.forEach(q => { if (!q.isMesh) return; const g = q.geometry.attributes.position; for (let i = 0; i < g.count; i += 4) { v.fromBufferAttribute(g, i); if (v.y < -.3) v.y = -.3; v.applyMatrix4(q.matrixWorld).project(cam); m = Math.max(m, Math.abs(v.x) - 1, Math.abs(v.y) - 1); } }); [c.yaw, c.p] = o; c.dirty = true; kick(); return +m.toFixed(3); } };
})();
