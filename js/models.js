'use strict';
// ======================================================================
//  Procedural model kit: humans, firearms, first-person arms, vehicles.
//  Everything is built from primitives, merged per material with vertex
//  colours so a whole body part is a single draw call.
// ======================================================================
const KM = {}; // kit materials
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
function initKitMats() {
  const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
  KM.base = S({ roughness: .86, metalness: 0 });
  KM.cloth2 = S({ roughness: .9, metalness: 0, side: THREE.DoubleSide });
  KM.skin = S({ roughness: .52, metalness: 0 });
  KM.metal = S({ roughness: .36, metalness: .82 });
  KM.poly = S({ roughness: .58, metalness: .08 });
  KM.paint = S({ roughness: .26, metalness: .45 });
  KM.glass = S({ roughness: .05, metalness: .7, transparent: true, opacity: .82 });
  KM.lens = S({ roughness: .02, metalness: .9, transparent: true, opacity: .55 });
  KM.tint = S({ roughness: .06, metalness: .75 });
  KM.emit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
}

const _km = new THREE.Matrix4(), _kq = new THREE.Quaternion(), _ke = new THREE.Euler(), _kp = new THREE.Vector3(), _ks = new THREE.Vector3();
const _n3 = new THREE.Matrix3(), _kc = new THREE.Color(), _kv = new THREE.Vector3();
const UPV = new THREE.Vector3(0, 1, 0), DOWNV = new THREE.Vector3(0, -1, 0);

class Kit {
  constructor() { this.L = {}; }
  add(ch, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz) {
    _ke.set(rx, ry, rz); _kq.setFromEuler(_ke); _kp.set(x, y, z); _ks.set(sx, sy == null ? sx : sy, sz == null ? (sy == null ? sx : sx) : sz);
    return this.addM(ch, geo, col, new THREE.Matrix4().compose(_kp, _kq, _ks));
  }
  addM(ch, geo, col, m) { (this.L[ch] || (this.L[ch] = [])).push([geo, col, m]); return this; }
  // tapered cylinder between two points
  seg(ch, col, a, b, r1, r2, n = 10) {
    const d = _kv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); d.normalize();
    _kq.setFromUnitVectors(UPV, d); _kp.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _ks.set(1, L, 1);
    return this.addM(ch, gTaper(r1, r2, n), col, new THREE.Matrix4().compose(_kp, _kq, _ks));
  }
  geos() { const o = {}; for (const ch in this.L) o[ch] = mergeKit(this.L[ch]); return o; }
  collapse(into = 'base', keep = ['lens', 'glass', 'cloth2', 'emit']) { for (const ch of Object.keys(this.L)) if (ch !== into && !keep.includes(ch)) { (this.L[into] || (this.L[into] = [])).push(...this.L[ch]); delete this.L[ch]; } return this; }
  build(parent, shadow) {
    const out = [];
    for (const ch in this.L) { const m = new THREE.Mesh(mergeKit(this.L[ch]), KM[ch]); m.castShadow = !!shadow; parent.add(m); out.push(m); }
    return out;
  }
}
function mergeKit(list) {
  let nv = 0, ni = 0;
  for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const [g, col, m] of list) {
    const pa = g.attributes.position, na = g.attributes.normal; _n3.getNormalMatrix(m);
    _kc.copy(typeof col === 'number' ? lin(col) : col);
    for (let i = 0; i < pa.count; i++) {
      _kv.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(m); P[(vo + i) * 3] = _kv.x; P[(vo + i) * 3 + 1] = _kv.y; P[(vo + i) * 3 + 2] = _kv.z;
      _kv.set(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(_n3).normalize(); N[(vo + i) * 3] = _kv.x; N[(vo + i) * 3 + 1] = _kv.y; N[(vo + i) * 3 + 2] = _kv.z;
      C[(vo + i) * 3] = _kc.r; C[(vo + i) * 3 + 1] = _kc.g; C[(vo + i) * 3 + 2] = _kc.b;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[io++] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) I[io++] = i + vo;
    vo += pa.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}

// ---------- cached primitive geometry ----------
const GC = {};
const gBox = () => GC.box || (GC.box = new THREE.BoxGeometry(1, 1, 1));
const gSph = (n = 14) => GC['s' + n] || (GC['s' + n] = new THREE.SphereGeometry(1, n, Math.max(6, Math.round(n * .7))));
const gCyl = (n = 14) => GC['c' + n] || (GC['c' + n] = new THREE.CylinderGeometry(1, 1, 1, n));
const gTaper = (r1, r2, n = 10) => { const k = 'tp' + r1 + '_' + r2 + '_' + n; return GC[k] || (GC[k] = new THREE.CylinderGeometry(r2, r1, 1, n)); };
const gCap = (th, n = 14) => { const k = 'cap' + th + n; return GC[k] || (GC[k] = new THREE.SphereGeometry(1, n, Math.round(n * .6), 0, TAU, 0, th)); };
function rbox(w, h, d, r) {
  r = Math.min(r == null ? .004 : r, w / 2.2, h / 2.2, d / 2.2);
  const k = 'rb' + [w, h, d, r].map(v => v.toFixed(4)).join(','); if (GC[k]) return GC[k];
  let g;
  if (r < .0006) g = new THREE.BoxGeometry(w, h, d);
  else {
    const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, Hh = h - 2 * r, rr = Math.min(r, W / 2.01, Hh / 2.01);
    s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr); s.lineTo(x + W, y + Hh - rr); s.quadraticCurveTo(x + W, y + Hh, x + W - rr, y + Hh);
    s.lineTo(x + rr, y + Hh); s.quadraticCurveTo(x, y + Hh, x, y + Hh - rr); s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.0002, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * .999, bevelSegments: 2, curveSegments: 2 });
    g.translate(0, 0, -(d - 2 * r) / 2);
  }
  return GC[k] = g;
}
// tapered capsule hanging down from the origin
function limbGeo(r1, r2, len, n = 12) {
  const k = 'lb' + [r1, r2, len, n].join(','); if (GC[k]) return GC[k];
  const pts = [];
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r2 * Math.cos(a)), -len + r2 * Math.sin(a))); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), r1 * Math.sin(a))); }
  return GC[k] = new THREE.LatheGeometry(pts, n);
}
function lathe(prof, n = 18, p0 = 0, pl = TAU) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), n, p0, pl); }
// profile [[z,y]...] extruded along x; forward = -z (weapons)
function profGeo(pts, depth, bevel = .0015) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y));
  const b = Math.min(bevel, depth * .3);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.0002, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 4 });
  g.rotateY(Math.PI / 2); g.translate(-(depth - 2 * b) / 2, 0, 0); return g;
}
// profile [[z,y]...] extruded along x; forward = +z (vehicles)
function profGeoF(pts, depth, bevel = .02) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
  const b = Math.min(bevel, depth * .3);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  g.rotateY(-Math.PI / 2); g.translate((depth - 2 * b) / 2, 0, 0); return g;
}
// ring-shaped profile (trigger guards, thumbholes)
function ringGeo(z0, y0, z1, y1, t, depth) {
  const s = new THREE.Shape(); const rr = (sh, a, b, c, d, r) => { sh.moveTo(-a + r, b); sh.lineTo(-c - r, b); sh.quadraticCurveTo(-c, b, -c, b + r); sh.lineTo(-c, d - r); sh.quadraticCurveTo(-c, d, -c - r, d); sh.lineTo(-a + r, d); sh.quadraticCurveTo(-a, d, -a, d - r); sh.lineTo(-a, b + r); sh.quadraticCurveTo(-a, b, -a + r, b); };
  // in shape space x = -z; z0 < z1 means -z0 > -z1
  const A = Math.max(z0, z1), Cc = Math.min(z0, z1);
  rr(s, A, y0, Cc, y1, Math.min(.012, (y1 - y0) / 2.5));
  const h = new THREE.Path(); rr(h, A - t, y0 + t, Cc + t, y1 - t, Math.min(.008, (y1 - y0 - 2 * t) / 2.5)); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 3 }); g.rotateY(Math.PI / 2); g.translate(-depth / 2, 0, 0); return g;
}
// curved box-magazine profile
function magPts(zt0, zt1, yTop, len, curve) {
  const back = [], front = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, y = yTop - len * t, c = curve * t * t; back.push([zt1 - c, y]); front.push([zt0 - c * 1.08, y]); }
  return back.concat(front.reverse());
}

// ======================================================================
//  HUMANS
// ======================================================================
const SKINS = [0xf1c9a5, 0xe0ac86, 0xc68a62, 0x9c6644, 0x7a4c31, 0x5a3825];
const HAIRS = [0x1c140e, 0x2e2118, 0x4a3322, 0x6b4a2b, 0x9a8a78, 0xb08a55, 0x111111, 0xc9c3b8];
const EYES = [0x3b2414, 0x2a1a0e, 0x2f4f6e, 0x4a6b3a];
const LOOKS = {
  guard: { kind: 'uniform', shirt: 0x26344f, pants: 0x1b1f27, shoes: 0x111111, hat: 'cap', hatCol: 0x1a2236, belt: true, badge: true, gun: 'pistol', holster: true, patch: 0xc9a227 },
  police: { kind: 'uniform', shirt: 0x1a2230, pants: 0x1a2230, shoes: 0x0d0d0d, hat: 'cap', hatCol: 0x141a26, vest: 0x222a38, gun: 'rifle', label: 'POLICE', belt: true, holster: false, sidearm: 'hip', badge: true, bodycam: true, patch: 0x2f5fb0 },
  swat: { kind: 'tactical', shirt: 0x2b2f35, pants: 0x2b2f35, shoes: 0x1a1a1a, hat: 'helmet', hatCol: 0x1c1f22, vest: 0x1e2226, gun: 'rifle', label: 'SWAT', gloves: 0x151515, goggles: true, belt: true, headset: true, sidearm: 'thigh' },
  robber: { kind: 'tactical', shirt: 0x161718, pants: 0x262626, shoes: 0x14120f, mask: true, vest: 0x3d392e, gun: 'akm', gloves: 0x101010, belt: true },
  sci: { kind: 'coat', shirt: 0x7fa6c9, coat: 0xf3f3f0, pants: 0x34404f, shoes: 0x2b2520, badgeCard: true },
  suit: { kind: 'hazmat', shirt: 0x2f6fc4, pants: 0x2f6fc4, coat: 0x2f6fc4, gloves: 0xe8c542, shoes: 0x1a1a1a },
  manager: { kind: 'suit', shirt: 0xe8e8e6, jacket: 0x2e3440, pants: 0x2a2f38, shoes: 0x1a1512, tie: 0x7a1f24, badgeCard: true },
  director: { kind: 'suit', shirt: 0xf2f2f0, jacket: 0x1d2024, pants: 0x1d2024, shoes: 0x120e0b, tie: 0x22406a },
  armorer: { kind: 'uniform', shirt: 0x4b5a3a, pants: 0x3a3f30, shoes: 0x2a2219, hat: 'cap', hatCol: 0x3a4430, vest: 0x6a6249, belt: true, gun: 'pistol', holster: true },
  civilian: { kind: 'blouse', shirt: 0x5a6a7a, pants: 0x2a2f38, shoes: 0x222222 },
  reception: { kind: 'blouse', shirt: 0x6a3d5a, pants: 0x23262d, shoes: 0x14100e, badgeCard: true },
  guardRifle: { kind: 'uniform', shirt: 0x26344f, pants: 0x1b1f27, shoes: 0x111111, hat: 'helmet', hatCol: 0x1d2433, vest: 0x2a3246, belt: true, gun: 'rifle', label: 'SECURITY', gloves: 0x1a1a1a, headset: true, sidearm: 'thigh', badge: true },
};
const labelTex = {};
function labelMat(t) { return labelTex[t] || (labelTex[t] = new THREE.MeshStandardMaterial({ map: signTex(t, '#1a1e24', '#f0f0f0', 256, 80), roughness: .9 })); }
const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

function makeHuman(look, o) {
  o = o || {};
  const fem = o.fem != null ? o.fem : Math.random() < .4;
  const skin = o.skin != null ? o.skin : pick(SKINS), hairC = o.hair != null ? o.hair : pick(HAIRS);
  const style = o.style || (fem ? pick(['long', 'bun', 'bob', 'pony']) : pick(['short', 'short', 'side', 'buzz', 'bald']));
  const beard = o.beard != null ? o.beard : (!fem && Math.random() < .25);
  const glasses = o.glasses != null ? o.glasses : Math.random() < .2;
  const hs = o.height || (fem ? rand(.95, 1.0) : rand(.99, 1.05));
  const L = look, kind = L.kind;
  const hz = kind === 'hazmat';
  const top = L.jacket || L.coat || L.shirt;
  const sleeve = kind === 'coat' ? L.coat : kind === 'suit' ? L.jacket : L.shirt;
  const hand = L.gloves || skin;
  const bulk = hz ? 1.18 : (kind === 'tactical' ? 1.05 : 1);

  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.scale.setScalar(hs);
  const inner = grp(g, 0, 0, 0);
  const hips = grp(inner, 0, .95, 0);
  const spine = grp(hips, 0, .08, 0);
  const head = grp(spine, 0, .6, 0);
  const KS = {}; const kit = (n) => KS[n] || (KS[n] = new Kit());

  // ---------- pelvis & legs ----------
  const kp = kit('hips');
  kp.add('base', lathe([[0, -.14], [.1, -.13], [.148 * bulk, -.07], [.155 * bulk, .02], [.15 * bulk, .09]], 16), L.pants, 0, 0, 0, 0, 0, 0, 1, 1, .7);
  if (L.belt || kind === 'uniform' || kind === 'suit' || kind === 'coat') {
    kp.add('poly', gCyl(18), 0x16171a, 0, .065, 0, 0, 0, 0, .158 * bulk, L.belt ? .05 : .035, .112 * bulk);
    kp.add('metal', gBox(), 0xb9b4a4, 0, .065, .112 * bulk, 0, 0, 0, .04, .03, .01);
  }
  if (L.belt) { // duty / battle belt with pouches
    for (const [x, z, w] of [[-.12, .06, .05], [-.15, -.03, .045], [.08, -.1, .05], [-.06, -.11, .06]]) kp.add('poly', rbox(w, .065, .04, .006), 0x1c1d20, x * bulk, .04, z * bulk, 0, Math.atan2(x, z), 0);
    if (L.holster) kp.add('poly', rbox(.045, .15, .06, .008), 0x121314, -.165, -.03, .03, 0, 0, -.08);
    kp.add('poly', rbox(.03, .07, .03, .005), 0x18191b, .14, .03, -.08); // cuffs / radio
  }
  if (kind === 'tactical') for (const s of [-1, 1]) kp.add('base', rbox(.05, .09, .1, .01), L.pants, s * .17, -.24, .0); // cargo pockets come from thigh below
  const legs = [];
  for (const s of [-1, 1]) {
    const th = grp(hips, s * .092, -.02, 0), sh = grp(th, 0, -.44, 0);
    const kt = kit('th' + s), ks = kit('sh' + s);
    kt.add('base', limbGeo(.082 * bulk, .058 * bulk, .44), L.pants);
    if (kind === 'tactical') kt.add('base', rbox(.04, .12, .11, .012), L.pants, s * .07, -.22, .01);
    if (kind === 'tactical' && L.vest) kt.add('poly', rbox(.03, .09, .07, .008), 0x232323, s * .065, -.1, 0); // drop pouch / holster
    ks.add('base', limbGeo(.058 * bulk, .043 * bulk, .4), L.pants);
    if (kind === 'tactical') ks.add('poly', rbox(.1, .1, .07, .02), 0x1a1a1a, 0, -.02, .045); // knee pad
    // shoe
    const shoeC = L.shoes || 0x151515;
    if (kind === 'tactical' || kind === 'uniform' || hz) { ks.add('base', limbGeo(.052, .05, .14), shoeC, 0, -.26, 0); }
    ks.add('base', rbox(.098, .08, .25, .03), shoeC, 0, -.42, .045);
    ks.add('base', rbox(.104, .022, .262, .01), 0x0d0d0d, 0, -.455, .045);
    if (kind === 'suit' || kind === 'blouse') ks.add('paint', rbox(.09, .03, .1, .015), shoeC, 0, -.385, .1);
    legs.push(th, sh);
  }

  // ---------- torso ----------
  const kt = kit('torso');
  const tw = bulk * (fem ? .94 : 1);
  const torsoP = fem ? [[.145, -.02], [.138, .1], [.148, .22], [.168, .33], [.172, .42], [.13, .5], [.06, .53]] : [[.15, -.02], [.155, .1], [.17, .24], [.19, .36], [.19, .45], [.135, .51], [.06, .54]];
  kt.add('base', lathe(torsoP.map(([r, y]) => [r * tw, y]), 18), kind === 'suit' ? L.shirt : top, 0, 0, 0, 0, 0, 0, 1, 1, .62);
  if (fem && !hz) for (const s of [-1, 1]) kt.add('base', gSph(12), kind === 'suit' ? L.jacket : top, s * .062, .3, .068, 0, 0, 0, .062, .058, .05);
  // neck & collar
  kt.add('skin', gCyl(12), hz ? L.shirt : (L.mask ? 0x141414 : skin), 0, .57, .0, 0, 0, 0, .047, .1, .05);
  if (kind === 'uniform' || kind === 'coat') kt.add('base', lathe([[.07, 0], [.068, .035], [.075, .045]], 14), L.shirt, 0, .52, 0, 0, 0, 0, 1, 1, .9);

  if (kind === 'uniform') {
    for (const s of [-1, 1]) {
      kt.add('base', rbox(.075, .07, .02, .008), L.shirt, s * .075, .36, .105); // chest pockets
      kt.add('base', rbox(.08, .018, .024, .006), L.shirt, s * .075, .395, .107);
      kt.add('base', rbox(.06, .012, .11, .004), L.shirt, s * .175, .5, 0, 0, 0, s * -.25); // epaulettes
    }
    if (L.badge) { kt.add('metal', gCyl(6), 0xd4af37, .075, .43, .118, Math.PI / 2, 0, 0, .022, .006, .022); kt.add('metal', rbox(.06, .014, .004, .002), 0xd8d8d8, -.075, .41, .117); }
    kt.add('poly', rbox(.035, .055, .022, .006), 0x111111, -.12, .45, .085); // shoulder radio mic
    if (L.bodycam) { kt.add('poly', rbox(.055, .075, .03, .008), 0x111111, 0, .37, L.vest ? .145 : .12); kt.add('lens', gCyl(10), 0x223344, 0, .38, L.vest ? .162 : .137, Math.PI / 2, 0, 0, .012, .006, .012); }
    if (L.sidearm === 'hip') kt.add('base', rbox(.035, .07, .03, .006), 0xd8c22a, .15, -.05, .09); // taser
    kt.seg('poly', 0x111111, [-.12, .42, .08], [-.14, .2, .06], .004, .004, 4);
  }
  if (kind === 'blouse') { kt.add('base', lathe([[.082, 0], [.09, .05]], 14), L.shirt, 0, .5, 0, 0, 0, 0, 1, 1, .8); kt.add('metal', gSph(6), 0xe9e0c8, 0, .47, .09, 0, 0, 0, .007); }
  if (kind === 'suit') {
    // jacket: closed lathe over shirt with a V opening rendered by the shirt panel + lapels
    kt.add('base', lathe([[.162 * tw, -.12], [.165 * tw, .1], [.178 * tw, .24], [.196 * tw, .36], [.197 * tw, .45], [.14, .51], [.07, .535]], 18, .42, TAU - .84), L.jacket, 0, 0, 0, 0, 0, 0, 1.02, 1, .66);
    kt.add('base', lathe([[.17 * tw, -.13], [.17 * tw, .08], [.168 * tw, .16]], 18, .12, TAU - .24), L.jacket, 0, 0, 0, 0, 0, 0, 1.02, 1, .68);
    for (const s of [-1, 1]) kt.add('base', rbox(.05, .2, .012, .004), L.jacket, s * .052, .38, .112, -.08, 0, s * .32);
    if (L.tie) { kt.add('base', rbox(.028, .2, .008, .003), L.tie, 0, .33, .108); kt.add('base', rbox(.034, .03, .01, .004), L.tie, 0, .44, .108); }
    for (const y of [.1, .16]) kt.add('poly', gCyl(8), 0x111111, 0, y, .112, Math.PI / 2, 0, 0, .007, .004, .007);
    kt.add('base', rbox(.06, .012, .006, .002), 0xf2f2f2, -.085, .38, .118); // pocket square
  }
  if (kind === 'coat') {
    const kc = kit('coat');
    kc.add('cloth2', lathe([[.205, -.5], [.198, -.3], [.183, -.08], [.178, .1], [.188 * tw, .24], [.203 * tw, .36], [.2 * tw, .45], [.142, .51], [.075, .54]], 20, .3, TAU - .6), L.coat, 0, 0, 0, 0, 0, 0, 1.03, 1, .68);
    for (const s of [-1, 1]) kc.add('base', rbox(.05, .22, .012, .004), L.coat, s * .062, .38, .118, -.06, 0, s * .28);
    kc.add('base', rbox(.07, .07, .008, .003), L.coat, -.09, .34, .125); kc.add('poly', gCyl(6), 0x1d4fa0, -.075, .38, .127, 0, 0, 0, .004, .05, .004);
    kc.add('base', rbox(.08, .09, .008, .003), L.coat, -.13, -.12, .125); kc.add('base', rbox(.08, .09, .008, .003), L.coat, .13, -.12, .125);
  }
  if (L.badgeCard) { kt.add('base', rbox(.04, .058, .003, .003), 0xf5f5f5, .085, .3, .128); kt.add('base', rbox(.04, .014, .004, .001), 0x2a6cb0, .085, .322, .129); kt.seg('base', 0x2a4f8f, [.085, .33, .127], [.05, .52, .08], .003, .003, 4); }
  if (L.vest) {
    const kv = kit('vest'), v = L.vest;
    kv.add('base', rbox(.31 * tw, .3, .05, .02), v, 0, .29, .1); kv.add('base', rbox(.32 * tw, .32, .05, .02), v, 0, .3, -.1);
    kv.add('base', lathe([[.185 * tw, 0], [.19 * tw, .14]], 18), v, 0, .08, 0, 0, 0, 0, 1, 1, .66);
    for (const s of [-1, 1]) kv.add('base', rbox(.07, .03, .22, .01), v, s * .11, .48, 0);
    if (kind === 'tactical' || L.label === 'POLICE' || L.label === 'SECURITY') for (let i = -1; i <= 1; i++) { kv.add('base', rbox(.07, .1, .04, .01), v, i * .078, .19, .143); kv.add('poly', rbox(.06, .02, .03, .005), 0x1a1a1a, i * .078, .25, .143); }
    if (L.mask) { kv.add('poly', rbox(.06, .08, .03, .008), 0x232323, .1, .38, .14); kv.add('poly', rbox(.04, .12, .03, .006), 0x1e1e1e, -.1, .35, .14); }
  }
  if (kind === 'tactical' && !L.vest) kt.add('base', lathe([[.16, -.02], [.17, .4]], 16), L.shirt, 0, 0, 0, 0, 0, 0, 1, 1, .66);
  if (L.mask) kt.add('base', new THREE.TorusGeometry(.075, .028, 8, 16), L.shirt, 0, .52, -.02, Math.PI / 2, 0, 0, 1, 1, .9); // bunched hood
  if (hz) { kt.add('base', rbox(.22, .3, .12, .04), 0x26508f, 0, .3, -.16); kt.add('base', new THREE.TorusGeometry(.1, .018, 6, 14, Math.PI * 1.2), 0xe8c542, .12, .05, -.18, 0, Math.PI / 2, 0); }

  // ---------- head ----------
  const kh = kit('head');
  const eyeC = o.eyes != null ? o.eyes : pick(EYES);
  let headMesh = null;
  if (!hz) {
    headMesh = new THREE.Mesh(headGeometry(fem), new THREE.MeshStandardMaterial({ map: faceTexture({ skin, eye: eyeC, hair: hairC, fem, beard: beard || (!fem && Math.random() < .5), bald: style === 'bald' || style === 'buzz', mask: !!L.mask, age: o.age || (hairC === 0x9a8a78 || hairC === 0xc9c3b8 ? 1 : 0) }), roughness: L.mask ? .95 : .58 }));
    headMesh.position.y = .075; headMesh.castShadow = true;
    for (const s of [-1, 1]) { kh.add('skin', gSph(8), L.mask ? 0x141414 : skin, s * .09, .078, .0, 0, s * .3, 0, .013, .029, .021); if (!L.mask) kh.add('skin', gSph(6), lin(skin).multiplyScalar(.8), s * .095, .078, .004, 0, 0, 0, .006, .018, .012); }
    if (!L.mask) { // nose (bridge + tip + wings)
      kh.add('skin', gSph(10), skin, 0, .07, .094, -.32, 0, 0, .0125, .03, .019);
      kh.add('skin', gSph(8), skin, 0, .056, .102, 0, 0, 0, .0115, .0105, .0105);
      for (const s of [-1, 1]) kh.add('skin', gSph(6), skin, s * .0095, .053, .097, 0, 0, 0, .0065, .0055, .006);
    }
  } else {
    kh.add('skin', gSph(14), skin, 0, .075, 0, 0, 0, 0, .085, .108, .095);
    for (const s of [-1, 1]) kh.add('skin', gSph(6), 0x1a1a1a, s * .03, .09, .088, 0, 0, 0, .009);
  }
  if (!L.mask && !hz) {
    // hair
    if (style !== 'bald') {
      const cap = style === 'buzz' ? [.094, .114, .104] : [.098, .119, .108];
      kh.add('base', gCap(Math.PI * .52, 16), hairC, 0, .088, -.006, -.32, 0, 0, cap[0], cap[1], cap[2]);
      if (style !== 'buzz') for (const s of [-1, 1]) kh.add('base', rbox(.016, .06, .06, .006), hairC, s * .088, .105, -.03);
      if (style === 'side') kh.add('base', gSph(10), hairC, -.03, .175, .04, 0, 0, 0, .07, .035, .06);
      if (style === 'long' || style === 'bob') { kh.add('base', rbox(.19, style === 'long' ? .23 : .13, .07, .03), hairC, 0, style === 'long' ? -.01 : .04, -.075); for (const s of [-1, 1]) kh.add('base', rbox(.03, style === 'long' ? .18 : .11, .08, .012), hairC, s * .09, style === 'long' ? .02 : .05, -.02); }
      if (style === 'bun') kh.add('base', gSph(10), hairC, 0, .16, -.1, 0, 0, 0, .045);
      if (style === 'pony') { kh.add('base', gSph(8), hairC, 0, .12, -.11, 0, 0, 0, .03); kh.add('base', limbGeo(.025, .015, .16, 8), hairC, 0, .12, -.12, -.3, 0, 0); }
    } else kh.add('base', gCap(Math.PI * .3, 12), hairC, 0, .07, -.03, -1.4, 0, 0, .093, .1, .1);
    if (beard) kh.add('base', new THREE.SphereGeometry(1, 12, 8, 0, TAU, Math.PI * .52, Math.PI * .45), hairC, 0, .045, .02, .12, 0, 0, .079, .078, .085);
    if (glasses || L.glasses) { for (const s of [-1, 1]) { kh.add('poly', new THREE.TorusGeometry(.017, .0022, 4, 14), 0x1d1d1d, s * .033, .089, .106, 0, 0, 0, 1, .8, 1); kh.add('lens', new THREE.CircleGeometry(.016, 12), 0xb8c8d0, s * .033, .089, .105, 0, 0, 0, 1, .8, 1); } kh.add('poly', gBox(), 0x1d1d1d, 0, .092, .107, 0, 0, 0, .02, .003, .003); for (const s of [-1, 1]) kh.add('poly', gBox(), 0x1d1d1d, s * .084, .09, .055, 0, s * .12, 0, .003, .003, .1); }
  }
  if (L.hat === 'cap') {
    kh.add('base', gCap(Math.PI * .5, 16), L.hatCol, 0, .125, -.005, 0, 0, 0, .104, .075, .112);
    kh.add('base', rbox(.15, .008, .085, .004), L.hatCol, 0, .128, .115, .14, 0, 0);
    kh.add('metal', gCyl(6), 0xd4af37, 0, .165, .1, Math.PI / 2 - .4, 0, 0, .014, .004, .014);
  }
  if (L.headset) for (const s of [-1, 1]) { kh.add('poly', gCyl(14), 0x2a2d30, s * .118, .08, 0, 0, 0, Math.PI / 2, .045, .035, .045); kh.add('poly', gCyl(6), 0x1a1a1a, s * .12, .08, .045, Math.PI / 2, 0, 0, .006, .05, .006); }
  if (L.hat === 'helmet') {
    kh.add('poly', gCap(Math.PI * .56, 18), L.hatCol, 0, .1, -.005, -.1, 0, 0, .128, .125, .135);
    kh.add('poly', rbox(.03, .02, .04, .006), 0x111111, 0, .19, .11); // NVG mount
    for (const s of [-1, 1]) kh.add('poly', rbox(.012, .025, .09, .004), 0x151515, s * .126, .12, 0); // rails
    if (L.goggles) { kh.add('lens', rbox(.15, .045, .03, .015), 0x223344, 0, .105, .1); kh.add('poly', rbox(.2, .016, .2, .006), 0x111111, 0, .1, -.01); }
    if (!L.goggles) kh.add('poly', gBox(), 0x141414, 0, .04, .07, 0, 0, 0, .14, .008, .008); // chin strap
  }
  if (hz) {
    kh.add('base', gSph(18), L.coat, 0, .08, -.005, 0, 0, 0, .165, .175, .165);
    kh.add('lens', new THREE.SphereGeometry(1, 16, 10, Math.PI * .12, Math.PI * .76, Math.PI * .22, Math.PI * .4), 0x9fc6e0, 0, .085, .012, 0, 0, 0, .162, .168, .162);
    kh.add('skin', gSph(10), skin, 0, .07, .0, 0, 0, 0, .085, .105, .095);
    for (const s of [-1, 1]) kh.add('skin', gSph(6), 0x1a1a1a, s * .03, .09, .085, 0, 0, 0, .009);
  }

  // ---------- arms ----------
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = grp(spine, s * .2 * tw, .465, 0), el = grp(sh, 0, -.28, 0), hd = grp(el, 0, -.25, 0);
    const ku = kit('ua' + s), kf = kit('fa' + s), kd = kit('hd' + s);
    ku.add('base', gSph(12), sleeve, 0, -.005, 0, 0, 0, 0, .062 * bulk, .062 * bulk, .062 * bulk);
    ku.add('base', limbGeo(.052 * bulk, .044 * bulk, .28), sleeve);
    if (kind === 'uniform' && L.patch) ku.add('base', rbox(.006, .05, .04, .003), L.patch, s * .052, -.07, 0);
    if (kind === 'tactical' || L.label) ku.add('base', rbox(.008, .045, .055, .004), 0x3a3f2f, s * .05 * bulk, -.08, 0);
    kf.add('base', limbGeo(.044 * bulk, .036 * bulk, .24), sleeve);
    if (kind === 'coat' || kind === 'suit') kf.add('base', limbGeo(.046, .043, .05), kind === 'coat' ? L.coat : L.jacket, 0, -.19, 0);
    if (kind === 'suit') kf.add('base', limbGeo(.037, .036, .03), L.shirt, 0, -.235, 0);
    const hch = L.gloves ? 'base' : 'skin';
    kd.add(hch, rbox(.072, .08, .028, .012), hand, 0, -.042, .004);
    for (let f = 0; f < 4; f++) { const fx = (f - 1.5) * .0175, fl = [.062, .072, .068, .055][s < 0 ? f : 3 - f]; kd.add(hch, limbGeo(.0085, .0075, fl, 6), hand, fx, -.08, .006, .28 + f * .02, 0, 0); }
    kd.add(hch, limbGeo(.011, .0085, .055, 6), hand, -s * .034, -.02, .018, .45, 0, -s * .55);
    if (s > 0 && !L.gloves && !hz && Math.random() < .5) kd.add('poly', gCyl(10), 0x1a1a1a, 0, .005, 0, 0, 0, 0, .04, .018, .034);
    arms.push(sh, el, hd);
  }

  // build meshes into their groups
  const parentOf = { hips, torso: spine, coat: spine, vest: spine, head };
  for (const n in KS) {
    let p = parentOf[n];
    if (!p) { const s = n.endsWith('-1') ? -1 : 1; const i = s < 0 ? 0 : 1; const base = n.slice(0, 2); p = base === 'th' ? legs[i * 2] : base === 'sh' ? legs[i * 2 + 1] : base === 'ua' ? arms[i * 3] : base === 'fa' ? arms[i * 3 + 1] : arms[i * 3 + 2]; }
    KS[n].collapse().build(p, true);
  }
  if (headMesh) head.add(headMesh);
  if (L.sidearm) { const sg = gunModel('g17', true).group; if (L.sidearm === 'thigh') { sg.position.set(-.075, -.16, .03); sg.rotation.set(-Math.PI / 2, Math.PI, 0); legs[0].add(sg); } else { sg.position.set(-.17, -.06, .035); sg.rotation.set(-Math.PI / 2, Math.PI, 0); hips.add(sg); } }
  if (L.label) for (const [z, ry, sc] of [[-.128, Math.PI, 1], [.128, 0, .62]]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(.24, .07), labelMat(L.label)); pl.position.set(0, ry ? .33 : .37, z); pl.rotation.y = ry; pl.scale.setScalar(sc); spine.add(pl); }

  // weapon
  let gun = null, gunInfo = null;
  if (L.gun) {
    const id = L.gun === 'rifle' ? (look === LOOKS.police ? 'm4' : 'hk416') : L.gun === 'akm' ? 'akm' : 'g17';
    gunInfo = gunModel(id, true); gun = gunInfo.group; gun.rotation.order = 'YXZ'; gun.traverse(m => { if (m.isMesh) m.castShadow = true; });
    spine.add(gun);
  }
  const m = { g, inner, hips, body: spine, spine, head, legR: legs[0], kneeR: legs[1], legL: legs[2], kneeL: legs[3],
    armR: arms[0], elbowR: arms[1], handR: arms[2], armL: arms[3], elbowL: arms[4], handL: arms[5], gun, gunInfo, holster: !!L.holster, hs, fem };
  return m;
}

// ---------- sculpted head + painted face ----------
const HEADGEO = {};
function headGeometry(fem) {
  if (HEADGEO[fem]) return HEADGEO[fem];
  const g = new THREE.SphereGeometry(1, 36, 26), p = g.attributes.position, v = new THREE.Vector3();
  const sm = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let { x, y, z } = v;
    const jaw = sm(-.05, -.95, y); x *= 1 - (fem ? .36 : .28) * jaw; z *= 1 - .1 * jaw * (z < 0 ? 1.6 : 0);
    if (z < 0) { z *= 1.1; y += .04 * (1 - Math.abs(y)); }
    if (z > .55) z = .55 + (z - .55) * .62; // flatter face plane
    if (y < -.45 && z > 0) z += .07 * sm(-.45, -.85, y) * z; // chin projects
    z += .035 * Math.exp(-((y - .27) ** 2) / .006) * Math.max(0, z) * (fem ? .6 : 1); // brow ridge
    for (const s of [-1, 1]) z -= .045 * Math.exp(-(((x - s * .36) ** 2) + ((y - .12) ** 2)) / .018) * Math.max(0, z); // eye sockets
    x *= 1 + .05 * Math.exp(-((y + .05) ** 2) / .03) * Math.max(0, z) * (1 - Math.abs(x) * .3); // cheekbones
    z += .05 * Math.exp(-(x * x) / .008) * Math.exp(-((y + .02) ** 2) / .06) * Math.max(0, z); // nasal ridge
    p.setXYZ(i, x * .092, y * .122, z * .104);
  }
  g.computeVertexNormals(); return HEADGEO[fem] = g;
}
function faceTexture(o) {
  return ctex(512, 256, (x, w, h) => {
    const sk = '#' + new THREE.Color(o.skin).getHexString(), C = new THREE.Color(o.skin);
    const shade = (k, a) => { const c = C.clone().multiplyScalar(k); return `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})`; };
    x.fillStyle = sk; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.025)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    if (o.mask) { // knit balaclava with an eye slot
      x.fillStyle = '#131313'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; x.fillRect(Math.random() * w, Math.random() * h, 1, 2); }
      x.fillStyle = sk; x.beginPath(); x.ellipse(128, 118, 46, 14, 0, 0, TAU); x.fill(); x.fillStyle = shade(.7, .5); x.fillRect(82, 104, 92, 4);
    } else {
      const g1 = x.createRadialGradient(128, 140, 30, 128, 140, 140); g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(1, shade(.62, .55)); x.fillStyle = g1; x.fillRect(0, 0, w, h);
      x.fillStyle = shade(.55, .35); x.fillRect(0, 205, w, 51); const g2 = x.createLinearGradient(0, 180, 0, 210); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, shade(.6, .45)); x.fillStyle = g2; x.fillRect(0, 180, w, 30);
      if (!o.bald) { x.fillStyle = '#' + new THREE.Color(o.hair).getHexString(); x.fillRect(0, 0, w, 74); const g3 = x.createLinearGradient(0, 74, 0, 88); g3.addColorStop(0, x.fillStyle); g3.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g3; x.fillRect(0, 74, w, 14); }
      for (const ex of [97, 159]) { const gs = x.createRadialGradient(ex, 117, 4, ex, 117, 26); gs.addColorStop(0, shade(.6, .35)); gs.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gs; x.fillRect(ex - 30, 95, 60, 40); }
      x.fillStyle = shade(.72, .5); x.fillRect(120, 112, 3, 26); x.fillRect(133, 112, 3, 26);
      for (const nx of [121, 135]) { x.fillStyle = shade(.35, .9); x.beginPath(); x.ellipse(nx, 145, 3.5, 2, 0, 0, TAU); x.fill(); }
      x.fillStyle = shade(.78, .6); x.beginPath(); x.ellipse(128, 154, 3, 5, 0, 0, TAU); x.fill(); // philtrum
      if (o.fem) for (const cx of [100, 156]) { const gb = x.createRadialGradient(cx, 146, 2, cx, 146, 18); gb.addColorStop(0, 'rgba(200,80,80,.22)'); gb.addColorStop(1, 'rgba(200,80,80,0)'); x.fillStyle = gb; x.fillRect(cx - 20, 126, 40, 40); }
      if (o.beard) { for (let i = 0; i < 2600; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()), px = 128 + Math.cos(a) * 62 * r, py = 175 + Math.sin(a) * 30 * r; if (py < 150 || (Math.abs(px - 128) < 20 && py < 170)) continue; x.fillStyle = 'rgba(30,22,16,.35)'; x.fillRect(px, py, 1.4, 1.4); } }
      // lips
      const lc = o.fem ? '#a0474c' : C.clone().lerp(new THREE.Color(0x8a3f3a), .45).getStyle();
      x.fillStyle = lc; x.beginPath(); x.moveTo(111, 163); x.quadraticCurveTo(120, 157, 128, 160); x.quadraticCurveTo(136, 157, 145, 163); x.quadraticCurveTo(128, 165, 111, 163); x.fill();
      x.beginPath(); x.moveTo(112, 163); x.quadraticCurveTo(128, 174, 144, 163); x.quadraticCurveTo(128, 166, 112, 163); x.fill();
      x.strokeStyle = shade(.35, .8); x.lineWidth = 1.4; x.beginPath(); x.moveTo(111, 163); x.quadraticCurveTo(128, 166, 145, 163); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(122, 167, 12, 1.5);
      if (o.age) { x.strokeStyle = shade(.6, .5); x.lineWidth = 1; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(100, 88 + i * 5); x.quadraticCurveTo(128, 84 + i * 5, 156, 88 + i * 5); x.stroke(); } for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 10, 148); x.quadraticCurveTo(128 + s * 22, 158, 128 + s * 20, 170); x.stroke(); } }
    }
    // eyes, lids, lashes, brows
    for (const [ex, sd] of [[97, -1], [159, 1]]) {
      x.fillStyle = '#efeae2'; x.beginPath(); x.ellipse(ex, 118, 12, 5.6, 0, 0, TAU); x.fill();
      x.fillStyle = '#' + new THREE.Color(o.eye).getHexString(); x.beginPath(); x.arc(ex, 118, 5, 0, TAU); x.fill();
      x.fillStyle = '#050505'; x.beginPath(); x.arc(ex, 118, 2.3, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(ex + 1, 115, 1.6, 1.6);
      if (!o.mask) { x.fillStyle = shade(.7, .9); x.beginPath(); x.ellipse(ex, 114, 13, 4, 0, Math.PI, TAU); x.fill(); }
      x.strokeStyle = '#1a120c'; x.lineWidth = o.fem ? 2.6 : 1.8; x.beginPath(); x.ellipse(ex, 118, 12.5, 5.8, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      if (o.fem) for (let k = 0; k < 5; k++) { const a = Math.PI * (1.15 + k * .17); x.beginPath(); x.moveTo(ex + Math.cos(a) * 12, 118 + Math.sin(a) * 5.8); x.lineTo(ex + Math.cos(a) * 15, 118 + Math.sin(a) * 8.5 - 1); x.stroke(); }
      x.strokeStyle = shade(.6, .5); x.lineWidth = 1; x.beginPath(); x.ellipse(ex, 119, 11, 5.5, 0, .15 * Math.PI, .85 * Math.PI); x.stroke();
      if (!o.mask) { x.strokeStyle = '#' + new THREE.Color(o.hair).getHexString(); x.lineWidth = o.fem ? 3.2 : 4.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(ex - sd * 14, 107); x.quadraticCurveTo(ex + sd * 2, 100, ex + sd * 15, 104); x.stroke(); }
    }
  });
}

// two-bone arm IK in spine space
const _ia = new THREE.Vector3(), _ib = new THREE.Vector3(), _ic = new THREE.Vector3(), _id = new THREE.Vector3(), _iq = new THREE.Quaternion();
function armIK(sh, el, tx, ty, tz, px, py, pz) {
  const l1 = .28, l2 = .3;
  _ia.set(tx - sh.position.x, ty - sh.position.y, tz - sh.position.z);
  let L = _ia.length(); const dn = _ia.multiplyScalar(1 / (L || 1)); L = clamp(L, .08, l1 + l2 - .002);
  const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _ib.set(px, py, pz); _ib.addScaledVector(dn, -_ib.dot(dn)); if (_ib.lengthSq() < 1e-6) _ib.set(0, -1, 0); _ib.normalize();
  _ic.copy(dn).multiplyScalar(ca).addScaledVector(_ib, sa).normalize(); // elbow direction
  sh.quaternion.setFromUnitVectors(DOWNV, _ic);
  _id.copy(dn).multiplyScalar(L).addScaledVector(_ic, -l1).normalize(); // forearm direction (spine space)
  _iq.copy(sh.quaternion).invert(); _id.applyQuaternion(_iq);
  el.quaternion.setFromUnitVectors(DOWNV, _id);
}

// ======================================================================
//  FIREARMS  (forward = -z, origin = firing-hand grip, metres)
// ======================================================================
const GUNCACHE = {};
function gunModel(id, npc) {
  const key = id + (npc ? ':n' : ''); let c = GUNCACHE[key];
  if (!c) { const K = new Kit(); const info = buildGunKit(id, K); if (npc) K.collapse('poly', ['emit']); c = GUNCACHE[key] = { geos: K.geos(), info }; }
  if (!npc && typeof realGunGroup === 'function') { const R = realGunGroup(id, c.info, c.geos); if (R) return Object.assign({}, c.info, R.info, { group: R.group, sight: R.sight, real: true }); } // the real model in your hands
  const group = new THREE.Group();
  for (const ch in c.geos) { const m = new THREE.Mesh(c.geos[ch], KM[ch]); group.add(m); }
  return Object.assign({ group }, c.info);
}
function buildGunKit(id, K) {
  const W = WMAP[id] || {};
  const BK = 0x1b1c1e, DK = 0x0e0f10, PK = 0x232426, ST = 0x2c2e31;
  const B = (ch, col, w, h, l, x, y, z, rx = 0, r = .003, ry = 0, rz = 0) => K.add(ch, rbox(w, h, l, r), col, x, y, z, rx, ry, rz);
  const Cz = (ch, col, r, len, x, y, z, n = 14) => K.add(ch, gCyl(n), col, x, y, z, Math.PI / 2, 0, 0, r, len, r);
  const Pr = (ch, col, pts, depth, x = 0, bev = .0015) => K.add(ch, profGeo(pts, depth, bev), col, x, 0, 0);
  const rail = (z0, z1, y, w, col = DK) => { B('metal', col, w, .006, z1 - z0, 0, y, (z0 + z1) / 2, 0, .001); for (let z = z0 + .004; z < z1; z += .01) B('metal', col, w + .004, .005, .005, 0, y + .005, z, 0, .0008); };
  const reddot = (z, y) => { // Aimpoint-style tube sight
    B('metal', DK, .022, .018, .03, 0, y + .006, z, 0, .003); Cz('metal', 0x18191a, .019, .11, 0, y + .035, z, 18);
    Cz('lens', 0x3a5f7a, .016, .003, 0, y + .035, z - .054, 16); Cz('lens', 0x3a5f7a, .016, .003, 0, y + .035, z + .054, 16);
    K.add('base', new THREE.TorusGeometry(.0185, .003, 6, 16), 0x111111, 0, y + .035, z - .056);
    K.add('emit', gSph(6), 0xff2a1a, 0, y + .035, z - .04, 0, 0, 0, .0016);
    B('metal', DK, .008, .012, .014, .02, y + .035, z, 0, .002);
    return y + .035;
  };
  const holo = (z, y) => { // EOTech-style holographic sight
    B('metal', DK, .036, .012, .1, 0, y + .006, z, 0, .003); B('metal', 0x1d1e20, .036, .03, .03, 0, y + .027, z + .035, 0, .004);
    for (const s of [-1, 1]) B('metal', 0x1d1e20, .006, .05, .06, s * .017, y + .036, z - .01, 0, .002);
    B('metal', 0x1d1e20, .04, .006, .06, 0, y + .062, z - .01, 0, .002);
    B('lens', 0x6a8aa0, .026, .036, .002, 0, y + .038, z - .03, 0, .0005);
    K.add('emit', new THREE.TorusGeometry(.006, .0006, 4, 16), 0xff3020, 0, y + .038, z - .028); K.add('emit', gSph(4), 0xff3020, 0, y + .038, z - .028, 0, 0, 0, .0007);
    return y + .038;
  };
  const stanag = (zf, zb, yTop, col = 0x2a2a2a) => { Pr('poly', col, magPts(zf, zb, yTop, .19, .05), .024, 0, .002); for (let i = 1; i < 5; i++) B('poly', 0x1d1d1d, .025, .003, .062, 0, yTop - i * .035, (zf + zb) / 2 - .006 * i * i * .4, 0, .0005); };
  const pgrip = (col, z0 = 0, y0 = 0, s = 1) => Pr('poly', col, [[-.016, .01], [.022, .01], [.04, -.02], [.06, -.105], [.03, -.112], [.006, -.07], [-.01, -.03]].map(([z, y]) => [z0 + z * s, y0 + y * s]), .028, 0, .003);
  const tguard = (z0, z1, y0, col = PK) => { K.add('poly', ringGeo(z0, y0 - .03, z1, y0, .005, .009), col); B('metal', DK, .006, .022, .006, 0, y0 - .014, (z0 + z1) / 2 + .004, .25, .002); };
  let info = { kind: 'rifle', muzzle: [0, 0, -.5], grip: [0, -.045, .02], fore: [0, -.02, -.25], sight: .07 };

  if (W.type === 'Pistol') {
    const s = id === 'deagle' ? 1.28 : 1, L = (id === 'm9' ? .217 : id === 'fn57' ? .208 : .186) * (id === 'deagle' ? 1.38 : 1);
    const slideC = id === 'deagle' ? 0x8c8e91 : id === 'fn57' ? 0x161616 : W.col, frameC = id === 'fn57' ? 0x55513f : id === 'deagle' ? 0x8c8e91 : PK;
    const sch = id === 'deagle' ? 'metal' : 'metal';
    const z1 = .03 * s, z0 = z1 - L;
    if (id === 'm9') { // open-top slide with exposed barrel
      B(sch, slideC, .028, .028, L * .55, 0, .041, z1 - L * .275, 0, .003); B(sch, slideC, .028, .02, L * .45, 0, .036, z0 + L * .225, 0, .003);
      for (const sx of [-1, 1]) B(sch, slideC, .006, .012, L * .45, sx * .011, .051, z0 + L * .225, 0, .002);
      Cz('metal', 0x8a8c8f, .007, L * .48, 0, .048, z0 + L * .24); B('metal', DK, .008, .018, .01, 0, .058, z1 + .004, -.4); // hammer
    } else if (id === 'deagle') {
      B(sch, slideC, .036, .04, L, 0, .052, z1 - L / 2, 0, .004);
      K.add(sch, profGeo([[z0, .072], [z1 - .02, .072], [z1 - .02, .082], [z0 + .01, .082]], .018, .002), slideC);
      for (const sx of [-1, 1]) B(sch, 0x6d6f72, .002, .012, L * .5, sx * .0185, .065, z0 + L * .3, 0, .001);
    } else {
      B(sch, slideC, .026 * s, .033 * s, L, 0, .043 * s, z1 - L / 2, 0, .003);
      if (id === 'p320') B(sch, slideC, .02, .008, L * .9, 0, .062, z1 - L * .46, 0, .003);
    }
    for (let i = 0; i < 7; i++) B('metal', DK, .0275 * s + .001, .024 * s, .0022, 0, .044 * s, z1 - .006 - i * .0055 * s, 0, .0004);
    B('metal', 0x060606, .012, .005, .045 * s, .006, .061 * s, z1 - L * .36, 0, .001); // ejection port
    B('metal', DK, .004, .008, .006, 0, .064 * s, z0 + .01); B('metal', DK, .02, .008, .007, 0, .064 * s, z1 - .008);
    K.add('emit', gSph(4), 0xfff2a0, 0, .067 * s, z0 + .007, 0, 0, 0, .0016); for (const sx of [-1, 1]) K.add('emit', gSph(4), 0xfff2a0, sx * .006, .066 * s, z1 - .012, 0, 0, 0, .0013);
    B('poly', frameC, .024 * s, .02 * s, L * .74, 0, .017 * s, z0 + L * .37 + .01, 0, .003); // dust cover
    if (id !== 'm9' && id !== 'deagle') for (let i = 0; i < 3; i++) B('poly', DK, .026 * s, .003, .004, 0, .008 * s, z0 + .02 + i * .01);
    Cz('metal', 0x070707, .0055 * s, .004, 0, .044 * s, z0 - .001, 10);
    Pr('poly', frameC, [[-.012, .012], [.03, .014], [.048, -.004], [.058, -.1], [.016, -.106], [.002, -.03]].map(([z, y]) => [z * s, y * s]), .029 * s, 0, .003);
    for (let i = 0; i < 6; i++) B('poly', frameC === PK ? 0x1a1b1d : 0x3e3b2e, .0305 * s, .004, .03 * s, 0, (-.02 - i * .013) * s, (.03 + i * .0027) * s, -.25, .001);
    B('poly', DK, .031 * s, .011 * s, .046 * s, 0, -.103 * s, .037 * s, -.17, .002);
    tguard(-.048 * s, .0, .005 * s, frameC);
    info = { kind: 'pistol', muzzle: [0, .044 * s, z0 - .005], grip: [0, -.04 * s, .026 * s], fore: [-.008, -.05 * s, .02 * s], sight: .066 * s };
  } else if (W.type === 'Shotgun') {
    const wood = id === 'r870' ? 0x6a4526 : BK, metal = id === 'r870' ? 0x1e1f21 : 0x1a1b1c;
    B('metal', metal, .042, .062, .2, 0, .018, -.06, 0, .004); // receiver
    B('metal', 0x060606, .02, .03, .07, .012, .025, -.06, 0, .002);
    Cz('metal', metal, .0118, .47, 0, .033, -.39); Cz('metal', 0x050505, .009, .004, 0, .033, -.626);
    Cz('metal', metal, .0128, .38, 0, .005, -.34); Cz('metal', metal, .0145, .02, 0, .005, -.53);
    K.add('metal', gSph(6), 0xd8d0b0, 0, .047, -.61, 0, 0, 0, .003);
    if (id === 'r870') { // corn-cob pump + wooden stock
      for (let i = 0; i < 9; i++) Cz('base', i % 2 ? 0x5a3a20 : wood, .021, .018, 0, .005, -.24 - i * .018, 14);
      Pr('base', wood, [[.04, .04], [.1, .035], [.36, -.02], [.37, -.075], [.33, -.08], [.12, -.03], [.06, -.045], [.04, -.02]], .036, 0, .004);
      B('poly', 0x111111, .038, .068, .018, 0, -.04, .372, -.25, .004);
      info = { kind: 'shotgun', muzzle: [0, .033, -.63], grip: [0, -.035, .065], fore: [0, -.012, -.32], sight: .05 };
    } else { // Benelli M4: pistol grip, telescoping stock, ghost ring
      B('poly', BK, .05, .045, .2, 0, .005, -.32, 0, .008);
      for (let i = 0; i < 6; i++) B('poly', DK, .052, .004, .012, 0, -.012, -.25 - i * .025);
      pgrip(BK, .045, -.01); Cz('metal', 0x1a1a1a, .014, .14, 0, .012, .12);
      Pr('poly', BK, [[.1, .03], [.32, .03], [.34, .02], [.34, -.075], [.31, -.075], [.2, -.012], [.1, -.012]], .036, 0, .004);
      rail(-.13, .01, .052, .018); B('metal', DK, .022, .018, .012, 0, .064, .01, 0, .002); B('metal', DK, .006, .014, .006, 0, .053, -.6);
      info = { kind: 'shotgun', muzzle: [0, .033, -.63], grip: [0, -.045, .065], fore: [0, -.015, -.32], sight: .068 };
    }
    tguard(.0, .045, -.012, metal);
  } else if (id === 'mp5') {
    B('metal', BK, .04, .055, .3, 0, .022, -.08, 0, .006); Cz('metal', BK, .013, .22, 0, .05, -.11); // receiver + cocking tube
    B('metal', BK, .034, .045, .09, 0, .022, -.26, 0, .008);
    Cz('metal', 0x161616, .008, .05, 0, .03, -.33); for (let i = 0; i < 3; i++) Cz('metal', 0x1d1d1d, .0095, .004, 0, .03, -.312 - i * .008);
    K.add('poly', profGeo([[-.12, .005], [-.27, .005], [-.275, -.04], [-.125, -.04]], .046, .008), PK); // tropical handguard
    for (let i = 0; i < 5; i++) B('poly', DK, .047, .004, .01, 0, -.03, -.14 - i * .028);
    B('metal', DK, .006, .02, .016, 0, .072, -.27); K.add('metal', new THREE.TorusGeometry(.012, .0025, 4, 12), DK, 0, .072, -.27); // hooded front sight
    Cz('metal', DK, .013, .014, 0, .072, .045, 10); B('metal', DK, .02, .014, .03, 0, .062, .045);
    Pr('poly', 0x1d1d1d, magPts(-.12, -.088, -.01, .21, .07), .02, 0, .002);
    pgrip(PK, .0, .0); tguard(-.028, .02, -.004);
    for (const sx of [-1, 1]) Cz('metal', 0x2c2c2c, .005, .26, sx * .016, .036, .17, 8); B('poly', PK, .05, .07, .025, 0, .01, .3, 0, .008); // A3 retractable stock
    info = { kind: 'smg', muzzle: [0, .03, -.36], grip: [0, -.045, .02], fore: [0, -.03, -.2], sight: .074 };
  } else if (id === 'vector') {
    Pr('poly', BK, [[-.27, .06], [.06, .06], [.08, .03], [.08, -.01], [.02, -.02], [-.06, -.1], [-.17, -.1], [-.24, -.02], [-.27, .0]], .05, 0, .006);
    B('poly', 0x2a2a2a, .052, .02, .16, 0, -.035, -.115, -.62, .004);
    rail(-.25, .06, .066, .02); reddot(-.04, .066);
    Cz('metal', DK, .009, .06, 0, .03, -.3); Pr('poly', DK, magPts(-.065, -.035, -.02, .17, .0), .024, 0, .002);
    pgrip(BK, .02, -.012); tguard(-.01, .035, -.015);
    Pr('poly', BK, [[.08, .05], [.24, .05], [.26, .035], [.26, -.06], [.24, -.06], [.22, -.015], [.08, .0]], .03, 0, .004);
    info = { kind: 'smg', muzzle: [0, .03, -.33], grip: [0, -.055, .04], fore: [0, -.055, -.1], sight: .101 };
  } else if (id === 'apc9') {
    B('metal', BK, .04, .065, .3, 0, .025, -.08, 0, .005); rail(-.22, .06, .061, .02); holo(-.02, .061);
    B('poly', BK, .044, .04, .12, 0, .02, -.27, 0, .006); for (let i = 0; i < 4; i++) B('poly', DK, .046, .012, .018, 0, .018, -.235 - i * .028);
    Cz('metal', DK, .009, .05, 0, .035, -.35); Pr('poly', 0x1d1d1d, magPts(-.085, -.055, -.008, .19, .01), .022, 0, .002);
    pgrip(BK, .03, -.008); tguard(.0, .045, -.008);
    for (const sx of [-1, 1]) B('poly', BK, .01, .03, .2, sx * .018, .02, .17, 0, .004); B('poly', BK, .05, .085, .025, 0, .0, .28, 0, .006);
    info = { kind: 'smg', muzzle: [0, .035, -.37], grip: [0, -.05, .05], fore: [0, -.02, -.26], sight: .099 };
  } else if (id === 'p90') {
    const c = W.col;
    Pr('poly', c, [[-.25, .02], [-.2, .055], [.2, .06], [.25, .045], [.26, -.02], [.24, -.1], [.18, -.1], [.15, -.04], [.04, -.04], [-.02, -.09], [-.08, -.09], [-.12, -.03], [-.2, -.02], [-.25, -.01]], .056, 0, .012);
    K.add('lens', rbox(.05, .03, .36, .01), 0x5a5a3a, 0, .072, .01);
    B('poly', 0x1a1a1a, .03, .03, .1, 0, .1, -.03, 0, .006); B('lens', 0x6a8aa0, .022, .018, .003, 0, .102, -.08, 0, .001);
    K.add('emit', gSph(4), 0xff3020, 0, .1, -.075, 0, 0, 0, .0012);
    Cz('metal', DK, .009, .06, 0, .01, -.28); K.add('poly', ringGeo(-.12, -.085, -.02, -.035, .012, .058), c);
    info = { kind: 'smg', muzzle: [0, .01, -.31], grip: [0, -.045, .06], fore: [0, -.06, -.07], sight: .1 };
  } else if (id === 'akm') { // stamped receiver, wood furniture, slant brake
    const wood = 0x7a4a24, wood2 = 0x5e3a1c, met = 0x232426;
    B('metal', met, .04, .05, .26, 0, .015, -.04, 0, .004); K.add('metal', profGeo([[-.12, .04], [.09, .04], [.09, .055], [-.1, .058]], .036, .006), met);
    for (let i = 0; i < 6; i++) B('metal', 0x1a1b1c, .037, .003, .006, 0, .058, -.08 + i * .028);
    B('metal', met, .016, .014, .07, .022, .04, -.06, 0, .002); // selector
    K.add('base', profGeo([[-.15, .03], [-.36, .03], [-.36, -.03], [-.15, -.035]], .046, .01), wood);
    for (let i = 0; i < 2; i++) B('base', wood2, .048, .004, .14, 0, -.015 + i * .02, -.255);
    Cz('metal', met, .013, .2, 0, .052, -.25); K.add('base', profGeo([[-.16, .042], [-.3, .042], [-.3, .065], [-.16, .065]], .034, .01), wood);
    Cz('metal', met, .009, .2, 0, .022, -.43); B('metal', met, .025, .03, .025, 0, .035, -.4, 0, .003);
    B('metal', met, .006, .03, .008, 0, .065, -.48); K.add('metal', profGeo([[-.53, .035], [-.58, .035], [-.58, .002], [-.53, .016]], .024, .002), met);
    B('metal', met, .03, .014, .05, 0, .058, -.16, 0, .002); B('metal', DK, .02, .006, .01, 0, .068, -.15);
    K.add('poly', profGeo(magPts(-.13, -.07, -.01, .21, .1), .026, .002), 0x3a2216);
    for (let i = 1; i < 6; i++) B('poly', 0x2a170e, .027, .003, .06, 0, -.01 - i * .033, -.1 - .1 * Math.pow(i / 6, 2));
    pgrip(0x3d2416, .0, -.005); tguard(-.045, .02, -.01, met);
    Pr('base', wood, [[.09, .04], [.14, .035], [.4, -.02], [.4, -.1], [.36, -.1], [.18, -.04], [.09, -.02]], .036, 0, .005);
    B('poly', 0x2a2420, .038, .085, .012, 0, -.058, .402, -.2, .004);
    info = { kind: 'rifle', muzzle: [0, .022, -.58], grip: [0, -.045, .02], fore: [0, -.03, -.27], sight: .072 };
  } else { // AR-platform & SCAR
    const scar = id === 'scarh', fde = id === 'hk416' || scar, furn = fde ? W.col : 0x1f2022, rec = scar ? 0x6b5a3e : 0x232426;
    if (scar) {
      B('metal', rec, .045, .06, .44, 0, .035, -.14, 0, .006); rail(-.36, .07, .068, .022, 0x1d1d1d);
      for (const sx of [-1, 1]) rail(-.33, -.18, .03, .004, 0x1d1d1d);
      B('poly', 0x1d1d1d, .042, .045, .14, 0, -.005, -.02, 0, .005);
      Pr('poly', 0x1d1d1d, magPts(-.1, -.035, -.025, .15, .02), .026, 0, .002);
      Cz('metal', DK, .009, .14, 0, .03, -.42); K.add('metal', gCyl(8), DK, 0, .03, -.5, Math.PI / 2, 0, 0, .012, .04, .012);
      pgrip(0x1d1d1d, .025, -.01); tguard(-.012, .04, -.012, 0x1d1d1d);
      Pr('poly', furn, [[.09, .06], [.3, .055], [.32, .035], [.33, -.06], [.29, -.06], [.27, -.015], [.15, .0], [.09, .01]], .04, 0, .005);
      B('poly', 0x1a1a1a, .044, .1, .016, 0, -.003, .33, 0, .004);
      info = { kind: 'rifle', muzzle: [0, .03, -.52], grip: [0, -.05, .045], fore: [0, -.01, -.27], sight: holo(-.03, .068) };
    } else {
      B('metal', rec, .03, .042, .2, 0, .034, .0, 0, .004); rail(-.08, .1, .056, .022);
      B('metal', rec, .028, .045, .15, 0, -.007, .0, 0, .004); B('metal', rec, .032, .035, .07, 0, -.02, -.06, 0, .004); // lower + magwell
      B('metal', rec, .008, .012, .05, .019, .03, -.02, 0, .002); Cz('metal', rec, .006, .012, .018, .038, .04, 8); // dust cover, forward assist
      B('metal', DK, .022, .01, .03, 0, .048, .11, 0, .002); // charging handle
      if (id === 'm4') { for (let i = 0; i < 10; i++) Cz('poly', i % 2 ? 0x161616 : 0x202020, .024, .017, 0, .034, -.11 - i * .017, 14); B('metal', rec, .014, .05, .018, 0, .06, -.29); B('metal', DK, .004, .02, .004, 0, .085, -.29); }
      else { B('metal', furn, .046, .046, .25, 0, .034, -.21, 0, .006); for (const r of [[0, .06], [0, .008]]) rail(-.33, -.09, r[1], .02); for (const sx of [-1, 1]) B('metal', DK, .006, .02, .24, sx * .025, .034, -.21, 0, .002); B('poly', DK, .028, .06, .03, 0, -.02, -.25, 0, .006); }
      Cz('metal', DK, .0085, .22, 0, .034, -.38); K.add('metal', gCyl(8), DK, 0, .034, -.5, Math.PI / 2, 0, 0, .011, .05, .011);
      stanag(-.092, -.035, -.025); pgrip(id === 'hk416' ? 0x1a1a1a : BK, .02, -.022); tguard(-.02, .036, -.024, rec);
      Cz('metal', 0x1d1d1d, .015, .2, 0, .028, .2); // buffer tube
      Pr('poly', furn, [[.22, .055], [.37, .05], [.38, .03], [.38, -.06], [.35, -.06], [.31, -.015], [.25, .0], [.22, .01]], .042, 0, .005);
      B('poly', 0x111111, .044, .11, .014, 0, -.003, .385, 0, .004);
      const sy = id === 'm4' ? reddot(.03, .056) : holo(.03, .056);
      info = { kind: 'rifle', muzzle: [0, .034, -.53], grip: [0, -.05, .045], fore: [0, -.002, -.22], sight: sy };
    }
  }
  return info;
}

// ---------- first-person arms (gloves + sleeves) for a gun ----------
function buildFPArms(info, sleeveC) {
  let K = new Kit(); const glove = 0x1c1c1e, gpad = 0x3a3b3d, cuff = 0x15161a;
  const [gx, gy, gz] = info.grip, [fx, fy, fz] = info.fore;
  const pistol = info.kind === 'pistol';
  // right hand: wraps the grip; grip leans back ~0.28 rad
  const lean = -.28;
  const RH = new THREE.Matrix4().compose(new THREE.Vector3(gx, gy, gz), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, 0)), new THREE.Vector3(1, 1, 1));
  const at = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
  const addL = (m, ch, geo, col, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz) => { _ke.set(rx, ry, rz); _kq.setFromEuler(_ke); _kp.set(x, y, z); _ks.set(sx, sy == null ? sx : sy, sz == null ? sx : sz); K.addM(ch, geo, col, m.clone().multiply(new THREE.Matrix4().compose(_kp, _kq, _ks))); };
  addL(RH, 'base', rbox(.026, .09, .07, .012), glove, .026, -.004, .012);
  addL(RH, 'base', rbox(.022, .03, .06, .008), gpad, .036, .02, .008);
  if (!GC.fR) { GC.fR = new THREE.TorusGeometry(1, .42, 6, 10, Math.PI * 1.05); GC.fR.rotateX(-Math.PI / 2); GC.fL = new THREE.TorusGeometry(1, .42, 6, 10, Math.PI * 1.05); GC.fL.rotateX(Math.PI / 2); GC.fL.rotateY(Math.PI); }
  const fing = [.02, .0, -.02, -.039];
  fing.forEach((y, i) => addL(RH, 'base', GC.fR, glove, .0, y - .012, .006, 0, 0, 0, i === 3 ? .02 : .022, i === 3 ? .021 : .023, .03));
  addL(RH, 'base', limbGeo(.011, .01, .055, 6), glove, -.02, .028, .01, -1.3, 0, .2); // thumb
  const rw = at(RH, .02, .045, .045), re = new THREE.Vector3(gx + .1, gy - .18, gz + .34);
  K.seg('base', glove, [rw.x, rw.y, rw.z], [rw.x + (re.x - rw.x) * .12, rw.y + (re.y - rw.y) * .12, rw.z + (re.z - rw.z) * .12], .03, .032, 10);
  K.seg('base', cuff, [rw.x + (re.x - rw.x) * .12, rw.y + (re.y - rw.y) * .12, rw.z + (re.z - rw.z) * .12], [rw.x + (re.x - rw.x) * .2, rw.y + (re.y - rw.y) * .2, rw.z + (re.z - rw.z) * .2], .036, .038, 10);
  K.seg('base', sleeveC, [rw.x + (re.x - rw.x) * .2, rw.y + (re.y - rw.y) * .2, rw.z + (re.z - rw.z) * .2], [re.x, re.y, re.z], .04, .05, 12);
  K.seg('base', sleeveC, [re.x, re.y, re.z], [re.x + .08, re.y - .1, re.z + .3], .052, .06, 12);
  // left hand: on its own, so it can let go and change the magazine
  const RK = K; K = new Kit(); RK.left = K;
  if (pistol) {
    const LH = new THREE.Matrix4().compose(new THREE.Vector3(gx - .004, gy - .006, gz - .004), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, 0, 0)), new THREE.Vector3(1, 1, 1));
    addL(LH, 'base', rbox(.026, .085, .07, .012), glove, -.03, -.01, .014);
    fing.forEach((y, i) => addL(LH, 'base', GC.fL, glove, .0, y - .016, .002, 0, 0, 0, .026, .023, .034));
    addL(LH, 'base', limbGeo(.011, .01, .05, 6), glove, -.022, .03, -.02, -1.45, 0, -.1);
    const lw = at(LH, -.03, .03, .05), le = new THREE.Vector3(gx - .16, gy - .17, gz + .3);
    K.seg('base', glove, [lw.x, lw.y, lw.z], [lerp(lw.x, le.x, .12), lerp(lw.y, le.y, .12), lerp(lw.z, le.z, .12)], .03, .032, 10);
    K.seg('base', cuff, [lerp(lw.x, le.x, .12), lerp(lw.y, le.y, .12), lerp(lw.z, le.z, .12)], [lerp(lw.x, le.x, .2), lerp(lw.y, le.y, .2), lerp(lw.z, le.z, .2)], .036, .038, 10);
    K.seg('base', sleeveC, [lerp(lw.x, le.x, .2), lerp(lw.y, le.y, .2), lerp(lw.z, le.z, .2)], [le.x, le.y, le.z], .04, .05, 12);
    K.seg('base', sleeveC, [le.x, le.y, le.z], [le.x - .1, le.y - .1, le.z + .3], .052, .06, 12);
  } else {
    // support hand under the handguard, fingers curling up the right side
    addL(new THREE.Matrix4(), 'base', rbox(.06, .022, .085, .01), glove, fx - .004, fy - .03, fz);
    for (let i = 0; i < 4; i++) addL(new THREE.Matrix4(), 'base', new THREE.TorusGeometry(.028, .0095, 6, 10, Math.PI * .75), glove, fx, fy - .004, fz - .03 + i * .019, 0, 0, -Math.PI * .55, 1, 1, 1);
    addL(new THREE.Matrix4(), 'base', limbGeo(.011, .01, .055, 6), glove, fx - .03, fy - .01, fz + .03, -1.75, 0, -.15);
    const lw = new THREE.Vector3(fx - .02, fy - .04, fz + .05), le = new THREE.Vector3(fx - .16, fy - .2, fz + .26);
    K.seg('base', glove, [lw.x, lw.y, lw.z], [lerp(lw.x, le.x, .12), lerp(lw.y, le.y, .12), lerp(lw.z, le.z, .12)], .03, .032, 10);
    K.seg('base', cuff, [lerp(lw.x, le.x, .12), lerp(lw.y, le.y, .12), lerp(lw.z, le.z, .12)], [lerp(lw.x, le.x, .2), lerp(lw.y, le.y, .2), lerp(lw.z, le.z, .2)], .036, .038, 10);
    K.seg('base', sleeveC, [lerp(lw.x, le.x, .2), lerp(lw.y, le.y, .2), lerp(lw.z, le.z, .2)], [le.x, le.y, le.z], .04, .05, 12);
    K.seg('base', sleeveC, [le.x, le.y, le.z], [le.x - .12, le.y - .1, le.z + .3], .052, .06, 12);
    // watch on the support wrist
    K.seg('poly', 0x111111, [lerp(lw.x, le.x, .14), lerp(lw.y, le.y, .14), lerp(lw.z, le.z, .14)], [lerp(lw.x, le.x, .17), lerp(lw.y, le.y, .17), lerp(lw.z, le.z, .17)], .037, .037, 12);
  }
  return RK;
}

// ---------- keycard hand ----------
function buildCardHand(cardTex) {
  const g = new THREE.Group(); const K = new Kit(), glove = 0x1c1c1e;
  K.add('base', rbox(.075, .03, .09, .012), glove, 0, 0, 0);
  for (let i = 0; i < 4; i++) K.add('base', limbGeo(.0095, .009, .05, 6), glove, -.028 + i * .019, .0, -.045, -1.2, 0, 0);
  K.add('base', limbGeo(.011, .01, .05, 6), glove, .04, .012, -.02, -1.3, 0, -.6);
  K.seg('base', glove, [0, 0, .04], [-.01, -.02, .09], .032, .034, 10);
  K.seg('base', 0x15161a, [-.01, -.02, .09], [-.015, -.03, .12], .037, .038, 10);
  K.seg('base', 0x1f2a44, [-.015, -.03, .12], [-.06, -.12, .42], .042, .055, 12);
  K.build(g);
  const card = new THREE.Mesh(new THREE.BoxGeometry(.054, .0015, .0856), [0, 0, new THREE.MeshStandardMaterial({ map: cardTex, roughness: .35 }), 0, 0, 0].map(m => m || new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: .4 })));
  card.position.set(.012, .022, -.07); card.rotation.set(.05, .1, 0); g.add(card);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.012, .001, .12), new THREE.MeshStandardMaterial({ color: 0x9a1f24, roughness: .8 })); strap.position.set(.01, .015, .03); strap.rotation.set(-.4, 0, 0); g.add(strap);
  return g;
}
function cardTexture(name, level) {
  return ctex(256, 400, (x, w, h) => {
    x.fillStyle = '#f6f6f4'; x.fillRect(0, 0, w, h);
    const lc = ['#7d868d', '#3e6fa3', '#3f8a5a', '#d9a521', '#a82f2f'][Math.min(4, level)];
    x.fillStyle = '#13202b'; x.fillRect(0, 0, w, 70); x.fillStyle = '#f1efe6'; x.font = '700 30px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText('HELIX', w / 2, 32); x.font = '500 15px Barlow, Arial'; x.fillText('BIOCONTAINMENT INSTITUTE', w / 2, 56);
    x.fillStyle = '#b9c3ca'; x.fillRect(68, 88, 120, 140); x.fillStyle = '#6c7a84'; x.beginPath(); x.arc(128, 140, 32, 0, TAU); x.fill(); x.beginPath(); x.ellipse(128, 228, 52, 46, 0, Math.PI, TAU); x.fill();
    x.fillStyle = '#16202a'; x.font = '700 26px "Barlow Condensed", Arial'; x.fillText(String(name).toUpperCase().slice(0, 18), w / 2, 262); x.font = '500 17px Barlow, Arial'; x.fillText('SECURITY', w / 2, 286);
    x.fillStyle = lc; x.fillRect(0, 300, w, 46); x.fillStyle = '#fff'; x.font = '700 24px "Barlow Condensed", Arial'; x.fillText('CLEARANCE LEVEL ' + level, w / 2, 331);
    x.fillStyle = '#111'; for (let i = 0; i < 46; i++) { const bw = 1 + (i * 7 % 3); x.fillRect(30 + i * 4.3, 356, bw, 30); }
  });
}

// ======================================================================
//  VEHICLES (forward = +z)
// ======================================================================
const VSPEC = {
  sedan: { w: 1.8, l: 4.6, wr: .33, wb: 1.38, prof: [[-2.3, .28], [2.25, .28], [2.32, .5], [2.25, .68], [1.95, .78], [.95, .86], [-1.35, .9], [-2.1, .88], [-2.32, .7]], cab: [[.95, .86], [.25, 1.38], [-.95, 1.4], [-1.45, .9]] },
  police: { w: 1.86, l: 4.9, wr: .34, wb: 1.5, prof: [[-2.45, .28], [2.4, .28], [2.47, .5], [2.42, .7], [2.1, .8], [1.0, .88], [-1.45, .92], [-2.25, .9], [-2.47, .72]], cab: [[1.0, .88], [.3, 1.4], [-1.0, 1.42], [-1.55, .92]] },
  interceptor: { w: 1.98, l: 5.0, wr: .38, wb: 1.5, prof: [[-2.5, .34], [2.45, .34], [2.52, .6], [2.45, .88], [2.0, 1.0], [1.15, 1.06], [-2.4, 1.1], [-2.52, .85]], cab: [[1.15, 1.06], [.45, 1.72], [-2.3, 1.75], [-2.4, 1.1]] },
  suv: { w: 2.02, l: 5.1, wr: .4, wb: 1.55, prof: [[-2.55, .36], [2.5, .36], [2.57, .65], [2.5, .95], [2.05, 1.06], [1.2, 1.1], [-2.45, 1.14], [-2.57, .9]], cab: [[1.2, 1.1], [.55, 1.82], [-2.38, 1.86], [-2.45, 1.14]] },
  swat: { w: 2.35, l: 6.0, wr: .52, wb: 1.8, prof: [[-2.95, .5], [2.9, .5], [3.0, .85], [2.95, 1.4], [2.35, 1.5], [1.7, 1.55], [-2.95, 1.6], [-3.0, 1.0]], cab: [[1.7, 1.55], [1.35, 2.4], [-2.9, 2.48], [-2.95, 1.6]] },
  van: { w: 2.0, l: 5.4, wr: .38, wb: 1.7, prof: [[-2.7, .34], [2.65, .34], [2.72, .62], [2.62, .95], [2.2, 1.1], [-2.7, 1.1]], cab: [[2.2, 1.1], [1.5, 2.05], [-2.66, 2.1], [-2.7, 1.1]] },
};
function archProfile(pts, wb, wr) { // cut wheel arches into the bottom edge
  const out = []; const [a, b] = [pts[0], pts[1]]; out.push(a);
  for (const cz of [-wb, wb]) { const r = wr + .07; out.push([cz - r, a[1]]); for (let i = 1; i < 10; i++) { const t = Math.PI - i / 10 * Math.PI; out.push([cz + Math.cos(t) * r, a[1] - .06 + Math.sin(t) * (r - .02)]); } out.push([cz + r, a[1]]); }
  out.push(b); return out.concat(pts.slice(2));
}
const VGEO = {};
function vehicleParts(type, paint) {
  const S = VSPEC[type]; const k = type; if (VGEO[k]) return VGEO[k];
  const K = new Kit(), w = S.w, L = S.l, wb = S.wb;
  const P = 0xffffff; // paint channel is tinted per car via material colour
  const prof = archProfile(S.prof, wb, S.wr);
  K.add('paint', profGeoF(prof, w, .05), P);
  K.add('tint', profGeoF(S.cab, w - .12, .03), 0x1a2228);
  const roofY = Math.max(...S.cab.map(p => p[1])), cz = S.cab.map(p => p[0]);
  K.add('paint', profGeoF([[S.cab[1][0] - .05, roofY - .03], [S.cab[2][0] + .02, roofY], [S.cab[2][0] + .02, roofY + .05], [S.cab[1][0] - .1, roofY + .02]], w - .1, .02), P);
  // pillars
  const bz = (S.cab[1][0] + S.cab[2][0]) / 2 - .1, belt = S.cab[0][1];
  for (const s of [-1, 1]) {
    K.add('paint', gBox(), P, s * (w / 2 - .07), (belt + roofY) / 2, bz, 0, 0, 0, .04, roofY - belt, .12);
    K.seg('paint', P, [s * (w / 2 - .08), belt, S.cab[0][0] - .02], [s * (w / 2 - .1), roofY, S.cab[1][0] - .04], .035, .035, 6);
    K.add('poly', rbox(.04, .1, .16, .02), 0x111111, s * (w / 2 + .03), belt + .06, S.cab[0][0] - .1); // mirrors
    for (const dz of [S.cab[0][0] - .3, bz - .15]) K.add('metal', rbox(.02, .025, .12, .01), 0xb8bcc0, s * (w / 2 + .005), belt - .08, dz - .2); // handles
    K.add('poly', gBox(), 0x0c0c0c, s * (w / 2 + .002), (S.prof[0][1] + belt) / 2, bz, 0, 0, 0, .004, (belt - S.prof[0][1]) * .8, .01); // door seam
  }
  const fz = L / 2, ry = S.prof[2][1] + .1;
  // lights, grille, bumpers, plates
  for (const s of [-1, 1]) {
    K.add('emit', rbox(.36, .11, .05, .02), 0xfff6dc, s * (w / 2 - .3), ry + .05, fz + .005);
    K.add('emit', rbox(.32, .1, .05, .02), 0xb0110d, s * (w / 2 - .26), ry + .1, -fz - .005);
  }
  K.add('poly', rbox(w * .48, .14, .05, .02), 0x0f1012, 0, ry, fz + .01);
  for (const s of [-1, 1]) K.add('poly', rbox(w * .98, .16, .14, .05), 0x16171a, 0, S.prof[0][1] + .08, s * (fz - .02));
  K.add('base', rbox(.36, .12, .02, .005), 0xf2f2ea, 0, S.prof[0][1] + .12, -fz - .06); K.add('base', rbox(.36, .12, .02, .005), 0xf2f2ea, 0, S.prof[0][1] + .1, fz + .06);
  K.add('poly', gBox(), 0x0b0b0b, 0, S.prof[0][1] - .04, 0, 0, 0, 0, w - .2, .1, L - .6); // underbody
  return VGEO[k] = { geos: K.geos(), S, wb };
}
function wheelGeos() {
  if (VGEO.wheel) return VGEO.wheel;
  const K = new Kit(); K.add('base', gCyl(18), 0x151515, 0, 0, 0, 0, 0, Math.PI / 2, 1, .62, 1);
  K.add('metal', gCyl(14), 0x9aa0a6, .31, 0, 0, 0, 0, Math.PI / 2, .64, .02, .64); K.add('metal', gCyl(8), 0x5c6167, .325, 0, 0, 0, 0, Math.PI / 2, .2, .02, .2);
  for (let i = 0; i < 5; i++) K.add('metal', gBox(), 0x8a9096, .32, 0, 0, i / 5 * TAU, 0, 0, .02, .55, .12);
  return VGEO.wheel = K.geos();
}
