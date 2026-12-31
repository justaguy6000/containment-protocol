'use strict';
// ======================================================================
//  Billboards: highway "bulletins" on a steel column beside the expressway,
//  single-pole boards over downtown car parks and plazas, rooftop boards on
//  truss frames above the shops, and lit poster kiosks on the pavement.
//  The structures are modelled to real sizes (a bulletin is 48 x 14 ft) and
//  batched: one steel, one dark and one ad material for all of them. Every ad
//  is a cell of one picture (assets/billboards/ads.jpg, made by
//  tools/billboards), lit by its lamps at night.
//  Placement uses its own hash, and building runs inside bbQuiet(): a unit's
//  layout comes from a seeded Math.random, which three.js also calls for every
//  geometry it makes (uuids), so an unshielded board would move everything
//  built after it.
// ======================================================================
const BBOARD = { mats: null, count: 0, list: [], W: 14.6, H: 4.17 };
/* the sheet: 10 wide ads (1024x292, two columns), then 5 tall ones (392x584, from y 1462); a hair inside the edge so neighbours don't bleed */
BBOARD.cell = i => { const [x, y, w, h] = i < 10 ? [(i % 2) * 1024, Math.floor(i / 2) * 292, 1024, 292] : [(i - 10) * 392, 1462, 392, 584], m = 2; return [(x + m) / 2048, 1 - (y + h - m) / 2048, (x + w - m) / 2048, 1 - (y + m) / 2048]; };
const bbHash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + (k || 0) * 37.719) * 43758.5453; return s - Math.floor(s); };
const BB_RANDOM = Math.random; /* the browser's own, taken before any unit swaps in its seeded one */
function bbQuiet(fn) { const seeded_ = Math.random; Math.random = BB_RANDOM; try { return fn(); } finally { Math.random = seeded_; } }
function bbMats() {
  if (BBOARD.mats) return BBOARD.mats;
  const tex = new THREE.TextureLoader().load('assets/billboards/ads.jpg'); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
  const mk = o => new THREE.MeshStandardMaterial(o);
  return BBOARD.mats = {
    steel: mk({ color: lin(0x8b9196), metalness: .55, roughness: .55, envMapIntensity: .6 }),
    dark: mk({ color: lin(0x3a3f43), metalness: .45, roughness: .6, envMapIntensity: .5 }),
    ad: mk({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: .72, envMapIntensity: .35 }),
    lens: mk({ color: lin(0xd8dde0), emissive: lin(0xffe9c4), emissiveIntensity: 0, roughness: .3 }) };
}
/* builds in a local frame (x along the board, y up, z out of its face), placed at (ox, oy, oz) and turned by ry */
function bbFrame(ox, oy, oz, ry) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (x, z) => [ox + x * c + z * s, oz - x * s + z * c];
  return {
    at,
    box(x, y0, z, w, h, d, mat, rx) { const [wx, wz] = at(x, z), g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); sgeo(g, mat, wx, oy + y0 + h / 2, wz, 0, ry, 0); g.dispose(); },
    /* a round or square bar between two local points */
    bar(a, b, r, mat, seg) { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), g = new THREE.CylinderGeometry(r, r, L, seg || 5, 1, true); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.divideScalar(L)))); /* r128 has no geometry.applyQuaternion */ const [wx, wz] = at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2); sgeo(g, mat, wx, oy + (a[1] + b[1]) / 2, wz, 0, ry, 0); g.dispose(); },
    cyl(x, y0, z, r0, r1, h, mat, seg) { const g = new THREE.CylinderGeometry(r1, r0, h, seg || 16, 1), [wx, wz] = at(x, z); sgeo(g, mat, wx, oy + y0 + h / 2, wz, 0, ry, 0); g.dispose(); },
    ad(i, x, y, z, w, h, back) { const g = new THREE.PlaneGeometry(w, h), [u0, v0, u1, v1] = BBOARD.cell(i), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, lerp(u0, u1, uv.getX(k)), lerp(v0, v1, uv.getY(k))); if (back) g.rotateY(Math.PI); const [wx, wz] = at(x, z); sgeo(g, bbMats().ad, wx, oy + y, wz, 0, ry, 0); g.dispose(); },
    /* colliders along the board, in short pieces so a turned board doesn't become one big square */
    solid(x0, x1, y0, y1, hd) { const n = Math.max(1, Math.ceil((x1 - x0) / 2.5)); for (let i = 0; i < n; i++) { const a = at(lerp(x0, x1, i / n), 0), b = at(lerp(x0, x1, (i + 1) / n), 0), e = hd * .7; solid(Math.min(a[0], b[0]) - e, oy + y0, Math.min(a[1], b[1]) - e, Math.max(a[0], b[0]) + e, oy + y1, Math.max(a[1], b[1]) + e); } } };
}
/* one advertising face: panel, frame, ad, maker's plate, catwalk with a cable rail, and lamps on arms. z is the panel's front; dir is +1 or -1 */
function bbFace(F, ad, yb, z, dir, W, H, lights) {
  const M = bbMats(), k = z, out = d => k + dir * d, back = dir < 0;
  F.box(0, yb, k - dir * .06, W, H, .12, M.dark); F.ad(ad, 0, yb + H / 2, out(.012), W - .3, H - .3, back);
  for (const y of [yb - .02, yb + H - .15]) F.box(0, y, out(.03), W + .1, .17, .12, M.steel); for (const s of [-1, 1]) F.box(s * (W / 2 - .03), yb, out(.03), .17, H, .12, M.steel);
  if (!lights) return;
  F.box(0, yb - .62, out(-.02), W * .16, .4, .06, M.steel); /* the owner's plate under the board */
  const cy = yb - .42, n = Math.max(3, Math.round(W / 2.4));
  F.box(0, cy, out(.62), W, .05, .75, M.dark); F.box(0, cy - .04, out(1), W, .13, .05, M.steel); /* catwalk and its toe board */
  for (let i = 0; i <= n; i++) { const x = -W / 2 + .15 + (W - .3) * i / n; F.bar([x, cy - .45, out(-.05)], [x, cy - .02, out(.95)], .035, M.steel, 4); F.bar([x, cy, out(1)], [x, cy + .95, out(1)], .022, M.steel, 4); }
  for (const y of [.5, .95]) F.bar([-W / 2 + .1, cy + y, out(1)], [W / 2 - .1, cy + y, out(1)], .012, M.steel, 3);
  const m = Math.max(2, Math.round(W / 3.6));
  for (let i = 0; i < m; i++) { const x = -W / 2 + W * (i + .5) / m; F.bar([x, cy, out(.95)], [x, cy + .1, out(1.95)], .035, M.steel, 5); F.box(x, cy + .05, out(2), .62, .16, .3, M.dark, dir * -.5); F.box(x, cy + .19, out(1.96), .52, .02, .22, M.lens, dir * -.5); }
}
/* uprights and diagonals behind a single-sided board, or between two */
function bbTruss(F, yb, H, W, z0, z1) {
  const M = bbMats(), n = Math.max(3, Math.round(W / 2.4));
  for (let i = 0; i <= n; i++) { const x = -W / 2 + .4 + (W - .8) * i / n; for (const z of [z0, z1]) { F.box(x, yb - .3, z, .1, H + .35, .16, M.steel); } F.bar([x, yb + .1, z0], [x, yb + H - .2, z1], .035, M.steel, 4); F.bar([x, yb + H * .5, z0], [x, yb + H * .5, z1], .03, M.steel, 4); }
  for (const y of [.35, H * .5, H - .35]) for (const z of [z0, z1]) F.box(0, yb + y, z, W - .3, .1, .08, M.steel);
}
/* a single-pole bulletin. yb: height of the ad's lower edge; ads: [front, back]; w: width */
function bulletin(x, z, ry, yb, ads, w) {
  const W = w || BBOARD.W, H = W * BBOARD.H / BBOARD.W, F = bbFrame(x, 0, z, ry), M = bbMats(), r = W > 12 ? .56 : .42, top = yb + H * .5, D = r + .32;
  F.cyl(0, 0, 0, r + .75, r + .7, .35, MAT.concrete, 14); F.cyl(0, .35, 0, r + .28, r + .28, .08, M.steel, 14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; F.cyl(Math.cos(a) * (r + .17), .4, Math.sin(a) * (r + .17), .045, .045, .16, M.dark, 6); } /* footing, base plate, bolts */
  F.cyl(0, .4, 0, r, r * .92, top - .4, M.steel, 18); F.cyl(0, yb * .55, 0, r + .06, r + .06, .14, M.steel, 18);
  F.bar([-W * .46, yb - .28, 0], [W * .46, yb - .28, 0], .27, M.steel, 10); F.bar([-W * .46, yb + H * .5, 0], [W * .46, yb + H * .5, 0], .2, M.steel, 10); /* the cross tubes carrying the frames */
  bbTruss(F, yb, H, W, -D, D); bbFace(F, ads[0], yb, D + .2, 1, W, H, true); bbFace(F, ads[1], yb, -D - .2, -1, W, H, true);
  { const lx = r + .1, y0 = 3.2, y1 = yb - .4; for (const s of [-.2, .2]) F.bar([lx + .14, y0, s], [lx + .14, y1, s], .022, M.steel, 4); for (let y = y0 + .2; y < y1; y += .36) F.bar([lx + .14, y, -.2], [lx + .14, y, .2], .014, M.steel, 3); } /* the ladder starts out of reach */
  solid(x - r, 0, z - r, x + r, yb, z + r); F.solid(-W / 2, W / 2, yb - .5, yb + H, D + .3);
  bbNote(x, z, yb, 'pole', W); return true;
}
/* a one-sided board on an A-frame, standing on a roof at height y; its face looks along ry */
function roofBoard(x, y, z, ry, ad, w) {
  const W = w, H = W * BBOARD.H / BBOARD.W, F = bbFrame(x, y, z, ry), M = bbMats(), yb = 1.25, n = Math.max(3, Math.round(W / 2.2));
  for (let i = 0; i <= n; i++) { const px = -W / 2 + .35 + (W - .7) * i / n; F.box(px, -.6, -.2, .14, yb + H + .6, .16, M.steel); F.bar([px, yb + H * .85, -.25], [px, 0, -H * .62], .05, M.steel, 5); F.bar([px, yb + H * .3, -.25], [px, .05, -H * .62], .035, M.steel, 4); F.box(px, 0, -H * .3, .12, .12, H * .68, M.dark); if (i < n) { const q = -W / 2 + .35 + (W - .7) * (i + 1) / n; F.bar([px, .1, -.2], [q, yb, -.2], .025, M.steel, 4); F.bar([q, .1, -.2], [px, yb, -.2], .025, M.steel, 4); } }
  for (const yy of [yb + .3, yb + H * .5, yb + H - .3]) F.box(0, yy, -.14, W - .2, .1, .08, M.steel);
  bbFace(F, ad, yb, .02, 1, W, H, true); F.solid(-W / 2, W / 2, 0, yb + H, .3); bbNote(x, z, y + yb, 'roof', W); return true;
}
/* a pavement poster kiosk: a steel case with a lit poster on both sides */
function posterKiosk(x, z, ry, a, b) {
  const F = bbFrame(x, 0, z, ry), M = bbMats(), w = 1.3, h = 1.94;
  F.box(0, 0, 0, w * .82, .07, .5, M.steel); F.box(0, .07, 0, w * .7, .5, .16, M.dark); F.box(0, .55, 0, w + .14, h + .2, .2, M.dark);
  for (const s of [-1, 1]) { F.ad(s > 0 ? a : b, 0, .65 + h / 2, s * .106, w, h, s < 0); for (const e of [-1, 1]) F.box(e * (w / 2 + .035), .57, s * .11, .07, h + .16, .03, M.steel); for (const y of [.57, .66 + h]) F.box(0, y, s * .11, w + .14, .075, .03, M.steel); }
  F.box(0, .75 + h, 0, w + .22, .07, .32, M.steel); F.solid(-w / 2, w / 2, 0, h + .8, .2); bbNote(x, z, .65, 'kiosk', w); return true;
}
/* built boards by position, for the tests; a unit that streams back in replaces its own entry */
function bbNote(x, z, y, kind, w) { BBOARD.list = BBOARD.list.filter(b => Math.abs(b.x - x) > .1 || Math.abs(b.z - z) > .1); BBOARD.list.push({ x, z, y, kind, w }); BBOARD.count = BBOARD.list.length; }
const bbWide = (x, z, k) => Math.floor(bbHash(x, z, k) * 10), bbTall = (x, z, k) => 10 + Math.floor(bbHash(x, z, k) * 5);
function bbPair(x, z) { const a = bbWide(x, z, 1); return [a, (a + 1 + Math.floor(bbHash(x, z, 2) * 9)) % 10]; }

// ---------- where they stand ----------
/* car parks and plazas downtown: a tall single-pole board on the corner, turned to face the junction */
function cornerBoard(bx, bz, yb) { const s = bbHash(bx, bz, 3) < .5 ? 1 : -1, x = bx + s * 30.5, z = bz - 31.5; return bbQuiet(() => bulletin(x, z, -s * .55, yb, bbPair(x, z), 11.5)); }
/* above a shop: only some of them, on the flat roof just behind the front (the shops' street side is -z) */
function shopRoofBoard(cx, roofY, z0, w, d) { if (w < 9 || d < 9 || bbHash(cx, z0, 4) > .34) return false; return bbQuiet(() => roofBoard(cx, roofY, z0 + 2.2, Math.PI, (((Math.round(cx / 22) * 3 + Math.round(z0 / 45) * 7) % 10) + 10) % 10, Math.min(w - 2, 11))); }
/* two kiosks per downtown block, between the lamps and the trees */
function blockKiosks(bx, bz) { bbQuiet(() => { for (const s of [-1, 1]) { const x = bx - 3 * s, z = bz + s * 35.2; if (bbHash(x, z, 6) < .7) { const a = bbTall(x, z, 7); posterKiosk(x, z, Math.PI / 2, a, 10 + (a - 9 + Math.floor(bbHash(x, z, 8) * 4)) % 5); } } }); }
/* the expressway: along its open (east) side, clear of the ramps, the slip roads and the airport road; and one pair by the airport road.
   [x, z, front ad (looks toward +z), back ad]; square to the road, so both directions can read them */
const HWY_BOARDS = [[1028.5, -300, 0, 9], [1028.5, -205, 2, 7], [1028.5, -105, 5, 0], [1028.5, 0, 8, 4], [1028.5, 105, 1, 6], [1028.5, 215, 4, 3], [1028.5, 330, 7, 1], [1028.5, 625, 0, 4], [1028.5, 720, 6, 5], [1028.5, 815, 3, 2]];
function highwayBoards() { for (const [x, z, a, b] of HWY_BOARDS) bulletin(x, z, 0, 14.5, [a, b]); bulletin(1052, 428, Math.PI / 2 - .12, 7.5, [9, 4], 11.5); }

/* the lamps: on from dusk, off in the dead city (no power) */
function billboardTick() { const M = BBOARD.mats; if (!M || typeof dayK !== 'function') return; const n = SKY.after ? 0 : clamp((1 - dayK() - .15) / .5, 0, 1); M.ad.emissiveIntensity = .62 * n; M.lens.emissiveIntensity = 3 * n; }
