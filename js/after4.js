'use strict';
// ======================================================================
//  Aftermath, part four: what's left inside the buildings.
//   - Every shop, lobby, flat and hotel room can still be walked into, but it has been wrecked and emptied: no staff,
//     no goods, nothing to buy or search; ceilings down, furniture thrown about, rubble and litter on the floor.
//   - RUIN: while a dead shop is being built, its loose goods are left out, and everything it's made of is tagged so the
//     whole shop can come down later.
//   - Hotels and apartment blocks: room doors are shoved open like the others, and behind some of them is an infected.
//   - DOOM: the building you're in can come down. You get ten seconds; if you're still inside, you wake at the checkpoint.
//  Anything random here uses its own generator, so the rest of a block is built exactly as it was before.
// ======================================================================
const RUIN = { rects: [], off: false, inside: false, rooms: [], razed: new Set(), goods: null };
const deadNow = () => typeof AFTER !== 'undefined' && !!AFTER.dead;
const LOOSE_PROPS = new Set(['register', 'laptop', 'snackshelf', 'suitcase', 'coffeecart', 'cashbox', 'payphone', 'cleaner', 'plant3']);
const WALL_PROPS = new Set(['clock', 'mirror', 'frame', 'frameF', 'frameS', 'pullstation', 'pendant', 'chandelier', 'fan', 'cam', 'pillows', 'ext']);
const TIP_PROPS = new Set(['cafechair', 'cafetable', 'armchair2', 'lounge', 'sidetable', 'nightstand', 'ctable', 'deskchair', 'chair', 'officechair', 'stool']);
/* filth: a darker, rougher copy of a surface, floors most of all; made once per surface */
const _filth = new Map(); function filthy(m, floor) { if (!m || !m.isMeshStandardMaterial || m.transparent || (m.userData && m.userData.pane) || m === MAT.light || m === MAT.lamp || m === MAT.glow || m.emissiveIntensity > 1) return m; const k = m.uuid + (floor ? 'f' : 'w'); let c = _filth.get(k); if (c) return c; c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (m.defines) c.defines = Object.assign({}, m.defines); c.color.multiply(new THREE.Color(.5, .45, .39)).multiplyScalar(floor ? .42 : .95); c.roughness = Math.min(1, (m.roughness || .5) + .4); c.metalness = (m.metalness || 0) * .5; if (floor && !c.map && MAT.concrete.map) { c.map = MAT.concrete.map; c.color.multiplyScalar(.6); } /* a plain polished floor would just glare in the torch: give it grit */ _filth.set(k, c); return c; }
const bulbOn = (x, z) => bbHash(Math.round(x * 2), Math.round(z * 2), 31) < .3; /* the same answer for a lamp and for its light */
const inRect = (q, x, z, m) => x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m;
function ruinRect(x, z, m) { for (const q of RUIN.rects) if (inRect(q, x, z, m)) return q; return null; }

// ---------------------------------------------------------------- building a dead shop: goods left out, the rest tagged
{ const _ms = makeShop; makeShop = function (type, x0, z0, x1, z1, face, rec, opts) {
    if (!deadNow() || !BUILD_DIST) return _ms.apply(this, arguments); const q = { x0, z0, x1, z1, tag: { ranges: [] }, uid: BUILD_DIST }; RUIN.rects.push(q); const s = _ms.apply(this, arguments); q.shop = s; s.ruin = q; s.tag = q.tag; return s; };
  const small = (x, y, z, d, mat) => y > .02 && y < 2.8 && (d < .78 || (typeof PRODUCT_MATS !== 'undefined' && PRODUCT_MATS.includes(mat))) && !!ruinRect(x, z, -.35);
  const tagged = (x, y, z, f) => { if (BATCH_TAG || !RUIN.rects.length || y < -.05) return f(); const q = ruinRect(x, z, .7) || (y > 2 && RUIN.rects.find(k => x > k.x0 - .7 && x < k.x1 + .7 && z > k.z0 - 3.4 && z < k.z0)); if (!q) return f(); BATCH_TAG = q.tag; try { return f(); } finally { BATCH_TAG = null; } };
  const _sb = sbox; sbox = function (cx, y0, cz, w, h, d, mat, isSolid, uvs, ry) {
    if (RUIN.off || (!RUIN.rects.length && !RUIN.inside)) return _sb(cx, y0, cz, w, h, d, mat, isSolid, uvs, ry);
    if (mat === MAT.light && (RUIN.inside || ruinRect(cx, cz, 0)) && !bulbOn(cx, cz)) mat = MAT.frame; /* most of the lights are dead */
    const floor = y0 < .06 && h < .2 && w * d > 4; if (RUIN.inside) mat = filthy(mat, floor); else if (floor && ruinRect(cx, cz, 0)) mat = filthy(mat, true);
    if (RUIN.rects.length) { if (RUIN.drop) return null; if (!isSolid && small(cx, y0, cz, Math.max(w, h, d), mat)) return null; return tagged(cx, y0, cz, () => _sb(cx, y0, cz, w, h, d, mat, isSolid, uvs, ry)); } return _sb(cx, y0, cz, w, h, d, mat, isSolid, uvs, ry); };
  const _sg = sgeo; sgeo = function (geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
    if (RUIN.off || !RUIN.rects.length) return _sg(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz); if (RUIN.drop) return;
    if (ruinRect(x, z, -.35) && y < 2.8) { if (typeof _behTex !== 'undefined' && Object.values(_behTex).includes(mat)) return; if (!geo.boundingSphere) geo.computeBoundingSphere(); if (geo.boundingSphere.radius * (sx || 1) < .3) return; }
    return tagged(x, y, z, () => _sg(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz)); };
  /* the grocery fittings (fridges, snack aisles) are stock too: run, so the block's random numbers stay in step, but nothing is kept */
  const _fg = furnishGroceryShop; furnishGroceryShop = function () { if (!deadNow()) return _fg.apply(this, arguments); const n = BOXES.length, p = {}; for (const k in PROP_PLACE) p[k] = PROP_PLACE[k].length; RUIN.drop = true; try { _fg.apply(this, arguments); } finally { RUIN.drop = false; } for (let i = n; i < BOXES.length; i++) BOXES[i].off = true; for (const k in PROP_PLACE) PROP_PLACE[k].length = p[k] || 0; };
  const _ct = corridorTraffic; corridorTraffic = function (dt) { if (!deadNow()) _ct(dt); };
  const _lc = liftCall; liftCall = function (E) { if (deadNow()) { AU.tone(300, .05, 'square', .04); toast('No power. Take the stairs.', 2); return; } _lc(E); }; }

// ---------------------------------------------------------------- the last step of building a unit, before its geometry is joined up
{ const _eb = endBuild; endBuild = function (id, rec) {
    const rects = RUIN.rects.filter(q => q.uid === id), ins = RUIN.inside && id === 'interior'; RUIN.rects = [];
    if (deadNow() && (rects.length || ins)) { RUIN.off = true; const R0 = Math.random; try {
        for (const q of rects) { Math.random = seeded(Math.abs(Math.round(q.x0 * 31 + q.z0 * 17)) + 5); ruinFittings(rec, (x, z) => inRect(q, x, z, .4)); BATCH_TAG = q.tag; try { ruinScatter(q.x0 + .5, q.z0 + .5, q.x1 - .5, q.z1 - .5, H - .15, q.shop); } finally { BATCH_TAG = null; } ruinPanes(rec, q); if (q.shop.svc === 'gunstore') for (const o of rec.group.children.slice()) if (o.isGroup && Math.abs(o.position.y - 2.2) < .01 && inRect(q, o.position.x, o.position.z, 0)) rec.group.remove(o); /* the gun wall is bare */ }
        if (ins) { Math.random = seeded(DISTRICTS.interior.seed + 9); ruinFittings(rec, () => true, true); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const b of BOXES) if (b.dist === 'interior') { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); } if (x1 > x0) ruinScatter(x0, z0, x1, z1, INTERIOR.floor ? 3 : 0, null); }
      } finally { Math.random = R0; RUIN.off = false; } }
    const r = _eb(id, rec); if (deadNow()) cutTrees(id, rects); for (const q of rects) if (AFTER.rubble.has(shopKey(q.shop))) razeShop(q.shop); return r; }; }
/* street trees by a shop are cut back, or their branches hang through the broken front; tree and shop are often in different blocks, and either can be built first */
function cutTrees(id, rects) { const reg = WORLD.propReg.treeM; if (!reg) return; const all = SHOPLIST.filter(s => s.ruin).map(s => s.ruin); for (const [uid, L] of reg) { const R = uid === id ? all : rects; if (R.length) for (const e of L) if (e[4] > .7 && R.some(q => inRect(q, e[0], e[2], 5))) { e[4] = .7; WORLD.propDirty.add('treeM'); } } }
/* nobody to talk to, nothing to buy or search; the lights mostly out; furniture shoved about and knocked over */
function ruinFittings(rec, at, inside) {
  for (let i = INTERACTS.length - 1; i >= rec.inter; i--) { const it = INTERACTS[i]; if (!at(it.x, it.z)) continue; if (inside && /stairs|lift/i.test(it.label || '')) continue; INTERACTS.splice(i, 1); }
  for (let i = LIGHTPTS.length - 1; i >= rec.lights; i--) { const L = LIGHTPTS[i]; if (at(L[0], L[1]) && !bulbOn(L[0], L[1])) LIGHTPTS.splice(i, 1); }
  for (const k in PROP_PLACE) { const P_ = ASSETS.props[k]; PROP_PLACE[k] = PROP_PLACE[k].filter(e => { if (!at(e[0], e[2])) return true; if (LOOSE_PROPS.has(k)) return false; if (WALL_PROPS.has(k)) return Math.random() < .55; if (e[1] > .3) return Math.random() < .3;
      if (P_ && TIP_PROPS.has(k) && Math.random() < .62) { const s = Array.isArray(e[4]) ? e[4][2] : e[4], back = Math.random() < .5 ? 1 : -1; e[3] = Math.round(e[3] / (Math.PI / 2)) * Math.PI / 2 + rand(-.12, .12); const sd = Math.abs(Math.sin(e[3])) > .5; e[1] += (sd ? P_.size.x : P_.size.z) * s / 2; e[2] -= back * P_.size.y * s / 2; e[5] = back * (Math.PI / 2 - .03); } else e[3] += rand(-.22, .22); return true; }); }
}
function ruinPanes(rec, q) { for (let i = rec.panes; i < PANES.length; i++) { const p = PANES[i], m = p.mesh; if (!m || !inRect(q, m.position.x, m.position.z, .5) || Math.random() > .7) continue; p.broken = true; if (m.parent) m.parent.remove(m); if (p.box) p.box.off = true; for (let k = 0; k < 7; k++) sgeo(RGEO.plane, MAT.glass, m.position.x + rand(-1.6, 1.6), .03, m.position.z + rand(-.7, .9), -Math.PI / 2, 0, rand(0, 6), rand(.06, .24), rand(.05, .2), 1); } }

// ---------------------------------------------------------------- rubble, fallen ceiling, boards, paper
const RGEO = { get box() { return this._b || (this._b = new THREE.BoxGeometry(1, 1, 1)); }, get rock() { return this._r || (this._r = new THREE.DodecahedronGeometry(.5, 0)); }, get plane() { return this._p || (this._p = new THREE.PlaneGeometry(1, 1)); }, get pipe() { return this._c || (this._c = new THREE.CylinderGeometry(.5, .5, 1, 8)); } };
const _ruinMat = {}; function ruinMat(k) { return _ruinMat[k] || (_ruinMat[k] = k === 'paper' ? lam(0xd9d5c6, { roughness: .95, side: THREE.DoubleSide }) : k === 'tile' ? lam(0xc9c7be, { roughness: .95 }) : k === 'plaster' ? lam(0xa39f94, { roughness: 1 }) : lam(0x5b4630, { roughness: .9 })); }
function ruinScatter(x0, z0, x1, z1, ceil, shop) {
  const r = rand, bx = (x, y, z, w, h, d, m, rx, ry, rz) => sgeo(RGEO.box, m, x, y, z, rx, ry, rz, w, h, d), conc = MAT.concrete, area = (x1 - x0) * (z1 - z0), low = QUALITY.tier === 'low', n = Math.round(Math.min(shop ? 260 : 340, area / (shop ? 2.5 : 2.7)) * (low ? .7 : 1));
  const free = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && !pointSolid(x, .3, z) && !pointSolid(x, 1, z), byDoor = (x, z, m) => DOORS.some(d => Math.abs(d.x - x) < m && Math.abs(d.z - z) < m) || (shop && Math.abs(x - shop.cx) < m && z < z0 + m);
  /* shops: two or three empty shelf units thrown on their sides; you walk round them */
  if (shop) for (let i = 0, k = 0; i < 40 && k < Math.min(9, 2 + area / 130); i++) { const x = r(x0 + 1.8, x1 - 1.8), z = r(z0 + 3, z1 - 2), al = Math.random() < .5, hw = al ? 1.1 : .5, hd = al ? .5 : 1.1; if (byDoor(x, z, 2.6)) continue; let ok = true; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (!free(x + a * (hw + .75), z + b * (hd + .75))) ok = false; if (!ok) continue; k++;
      const st = MAT.steel, ry = al ? 0 : Math.PI / 2, q = (lx, y, lz, w, h, d, m, rx) => bx(x + (al ? lx : lz), y, z + (al ? lz : lx), w, h, d, m, rx || 0, ry, 0); for (const e of [-.95, -.32, .32, .95]) q(e, .24, 0, .03, .46, .95, MAT.offwhite || st); q(0, .03, 0, 1.95, .04, .95, MAT.offwhite || st); for (const e of [-.45, .45]) q(0, .46, e, 2, .04, .04, st); solid(x - hw, 0, z - hd, x + hw, .5, z + hd, { cover: true }); }
  for (let i = 0; i < n; i++) { const x = r(x0, x1), z = r(z0, z1); if (!free(x, z)) continue; const door = byDoor(x, z, 1.2), u = Math.random();
    if (door || u < .2) { for (let k = 0; k < 5; k++) { const px = x + r(-.7, .7), pz = z + r(-.7, .7); if (free(px, pz)) sgeo(RGEO.plane, ruinMat('paper'), px, .022 + k * .002, pz, -Math.PI / 2, 0, r(0, 6), .21, .3, 1); } }
    else if (u < .48) { const big = r(.7, 1.15); for (let k = 0; k < 8; k++) { const a = r(0, TAU), d = Math.sqrt(Math.random()) * .6 * big, s = r(.1, .36) * big * (1.2 - d); sgeo(k % 3 ? RGEO.rock : RGEO.box, k % 4 ? conc : ruinMat('plaster'), x + Math.cos(a) * d, s * .3, z + Math.sin(a) * d, r(0, 3), r(0, 3), r(0, 3), s * 1.2, s * .8, s); } }
    else if (u < .62) { const w = r(.8, 1.5), d = r(.6, 1); bx(x, .17, z, w, r(.07, .12), d, conc, r(.1, .24), r(0, 6), r(-.08, .08)); for (let k = 0; k < 3; k++) sgeo(RGEO.pipe, MAT.rust || MAT.dark, x + r(-.4, .4), .26, z + r(-.4, .4), r(.9, 1.4), r(0, 6), 0, .014, r(.4, .8), .014); }
    else if (u < .8) { for (let k = 0; k < 2; k++) bx(x + r(-.5, .5), .03 + k * .04, z + r(-.5, .5), .6, .018, .6, ruinMat('tile'), r(-.06, .06), r(0, 6), r(-.06, .06));
      if (ceil) { bx(x, ceil - .01, z, 1.2, .012, .6, MAT.black || MAT.dark, 0, 0, 0); const L = r(.35, .9); bx(x + .2, ceil - L / 2, z, .012, L, .012, MAT.black || MAT.dark, 0, 0, r(-.12, .12)); bx(x - .5, ceil - .17, z + .1, .02, .34, .58, ruinMat('tile'), 0, 0, .35); } }
    else if (u < .92) { for (let k = 0; k < 3; k++) bx(x + r(-.3, .3), .03 + k * .045, z + r(-.3, .3), r(.9, 1.7), .03, .13, ruinMat('wood'), r(-.03, .03), r(0, 6), r(-.03, .03)); }
    else { const L = r(.9, 1.9); sgeo(RGEO.pipe, MAT.galv || MAT.steel, x, .09, z, Math.PI / 2, 0, r(0, 6), .15, L, .15); }
    if (i % 4 === 0) { const s = r(1.5, 3); if (free(x + s / 2, z) && free(x - s / 2, z) && free(x, z + s / 2) && free(x, z - s / 2)) sgeo(RGEO.plane, sootMat(), x, .016, z, -Math.PI / 2, 0, r(0, 6), s, s, 1); } }
}

// ---------------------------------------------------------------- hotels, flats and offices
{ const room = fn => function (rx0, rx1, wallZ, backZ, side, st, key) { const r = fn.apply(this, arguments); if (RUIN.inside) RUIN.rooms.push({ rx0, rx1, wallZ, backZ, side, st, key }); return r; }; furnishRoom = room(furnishRoom); furnishFlat = room(furnishFlat);
  const _bi = buildInterior; buildInterior = function (f) { if (!deadNow()) return _bi(f); infClear(); RUIN.rooms = []; RUIN.inside = true; try { _bi(f); } finally { RUIN.inside = false; } const rec = DIST.built.interior; if (!rec) return;
    for (const a of rec.actors) { removeActor(a); if (a.m.g.parent) a.m.g.parent.remove(a.m.g); } rec.actors.length = 0; for (const d of rec.doorList) if (d.room || d.locked) makeDeadDoor(d); roomInfected(); };
  const _ki = killInfected; killInfected = function (q, quiet) { if (q.roomSt) q.roomSt.zed = false; _ki(q, quiet); }; }
function infClear() { for (const q of AFTER.inf) { if (AFTER.grabbed === q) endGrab(q); scene.remove(q.g); } AFTER.inf.length = 0; }
/* three rooms in ten have somebody left in them; once dealt with, a room stays empty */
function roomInfected() {
  if (!ASSETS.inf || (INTERIOR.tower.kind !== 'hotel' && INTERIOR.tower.kind !== 'apartments')) return; let n = 0; const cap = Math.min(5, infectedCap());
  for (const R of RUIN.rooms) { if (R.st.zed == null) R.st.zed = Math.random() < .3; if (!R.st.zed || n >= cap) continue;
    for (let i = 0; i < 40; i++) { const x = rand(R.rx0 + .7, R.rx1 - .7), z = R.wallZ + R.side * rand(2.2, Math.abs(R.backZ - R.wallZ) - .7); if ([[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]].some(([a, b]) => pointSolid(x + a, .3, z + b) || pointSolid(x + a, 1.2, z + b))) continue; const q = spawnInfected(pick(['normal', 'normal', 'weak', 'shambler', 'runner']), x, z, 0); if (q) { q.roomSt = R.st; q.home = [x, z]; n++; } break; } }
}
/* you hear them through the door */
function roomGroans(dt) { RUIN.gT = (RUIN.gT || 0) - dt; if (RUIN.gT > 0 || !INTERIOR.on) return; RUIN.gT = rand(3.5, 8); let b = null, bd = 10; for (const q of AFTER.inf) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (q.alive && q.roomSt && d < bd) { bd = d; b = q; } } if (b) AU.at(b.x, 1.4, b.z, () => { const f = rand(75, 120); AU.tone(f, .7, 'sawtooth', .09); AU.tone(f * .7, .9, 'sawtooth', .07, .35); if (Math.random() < .4) AU.tone(60, .14, 'square', .2, .9); }); }

// ---------------------------------------------------------------- a whole shop coming down
const shopKey = s => 's' + rubbleKey(s.cx, s.cz);
function razeShop(s) {
  const rec = DIST.built[s.dist], q = s.ruin, k = shopKey(s); AFTER.rubble.add(k); if (!rec || !q || s.razed) return; s.razed = true; hideTagged(q.tag);
  for (const b of BOXES) if (b.dist === s.dist && b.x0 > s.x0 - .8 && b.x1 < s.x1 + .8 && b.z0 > s.z0 - 3.4 && b.z1 < s.z1 + .8) b.off = true;
  const hit = (x, z) => x > s.x0 - .8 && x < s.x1 + .8 && z > s.z0 - 3.4 && z < s.z1 + .8, drop = (A, f) => { for (let i = A.length - 1; i >= 0; i--) if (f(A[i])) A.splice(i, 1); };
  for (const o of rec.group.children.slice()) if ((o.position.x || o.position.z) && !o.isInstancedMesh && hit(o.position.x, o.position.z)) rec.group.remove(o); /* signs, doors, panes */
  for (const d of DOORS) if (hit(d.x, d.z)) { for (const p of d.panels || []) for (const m of [p.piv, p.m]) if (m && m.parent) m.parent.remove(m); if (d.box) d.box.off = true; } drop(DOORS, d => hit(d.x, d.z)); drop(PANES, p => p.mesh && hit(p.mesh.position.x, p.mesh.position.z)); drop(INTERACTS, i => i !== dropVial.it && hit(i.x, i.z)); drop(LIGHTPTS, l => hit(l[0], l[1])); drop(SHOPLIST, o => o === s);
  for (const p in WORLD.propReg) { const L = WORLD.propReg[p].get(s.dist); if (L && L.some(e => hit(e[0], e[2]))) { WORLD.propReg[p].set(s.dist, L.filter(e => !hit(e[0], e[2]))); WORLD.propDirty.add(p); } }
  if (!RUIN.razed.has(k)) { RUIN.razed.add(k); rubbleAt([s.x0, s.z0, s.x1, s.z1], 14, s.dist); }
}
{ const _cb = collapseBuilding; collapseBuilding = function (r) { const was = r.down; _cb(r); if (was || !r.down) return; const f = r.fp; for (let i = INTERACTS.length - 1; i >= 0; i--) { const it = INTERACTS[i]; if (it !== dropVial.it && it.x > f[0] - 1.6 && it.x < f[2] + 1.6 && it.z > f[1] - 1.6 && it.z < f[3] + 1.6) INTERACTS.splice(i, 1); } }; } /* no way into a heap of rubble */

// ---------------------------------------------------------------- the building you're standing in
const DOOM = { on: null, secs: 10 };
function myBuilding() { /* the shop or building you're inside, if it's one that can fall */
  const safe = (x, z) => AFTER_SAFE(x, z) || Math.hypot(x - AFTER_CP.x, z - AFTER_CP.z) < 75;
  if (INTERIOR.on) { const T = INTERIOR.tower; if (!T || T.kind === 'ward' || safe(T.door[0], T.door[1])) return null; let b = null, bd = 9; for (const r of AFTER.reg) { if (r.down || !DIST.built[r.uid]) continue; const d = Math.hypot(Math.max(r.fp[0] - T.door[0], 0, T.door[0] - r.fp[2]), Math.max(r.fp[1] - T.door[1], 0, T.door[1] - r.fp[3])); if (d < bd) { bd = d; b = r; } } if (!b) return null; const o = T.out || T.door, c = [b.x, b.z], L = Math.hypot(o[0] - c[0], o[1] - c[1]) || 1; return { T, r: b, out: [o[0] + (o[0] - c[0]) / L * 2, o[1] + (o[1] - c[1]) / L * 2] }; }
  const s = P.inCar || (P.y || 0) > 2.5 ? null : SHOPLIST.find(q => q.ruin && !q.razed && DIST.built[q.dist] && inRect(q, P.x, P.z, 0)); return s && !safe(s.cx, s.cz) ? { s, out: [s.cx, s.z0 - 5] } : null;
}
const stillIn = D => D.T ? INTERIOR.on && INTERIOR.tower === D.T : !INTERIOR.on && inRect(D.s, P.x, P.z, .2);
function doomStart() { const D = myBuilding(); if (!D || DOOM.on) return false; DOOM.on = Object.assign(D, { t: 0, next: 0 }); toast('The building is coming down! GET OUT!', 4); AU.tone(38, 3, 'sawtooth', .35); AU.tone(300, .8, 'sawtooth', .07); shakeFor(2, .6); return true; }
function doomFall(D) { if (D.s) { dustBurst(D.s.cx, D.s.cz, 14); dustBurst(D.s.cx, D.s.cz, 14); razeShop(D.s); } else if (D.r && !D.r.down) { D.r.facing = Math.random() < .5; AFTER.rubble.add(rubbleKey(D.r.x, D.r.z)); collapseBuilding(D.r); } }
function doomTick(dt) {
  const D = DOOM.on; if (!D) return; if (!P.alive || G.ended) { DOOM.on = null; return; } D.t += dt; const k = D.t / DOOM.secs, inside = stillIn(D);
  if (inside) { if (D.t > D.next) { D.next = D.t + lerp(1.3, .45, k); shakeFor(.7, .35 + k * .9); AU.tone(rand(38, 70), .7, 'sawtooth', .14 + k * .16); if (Math.random() < .6) AU.tone(rand(240, 480), .5, 'sawtooth', .04); }
    if (Math.random() < dt * (6 + k * 16)) { const a = rand(0, TAU), q = rand(.6, 3.5), x = P.x + Math.cos(a) * q, z = P.z + Math.sin(a) * q; emit('dust', x, 2.7, z, 5, 0, -1.6, 0, .4); if (Math.random() < .5) debris('chip', x, 2.6, z, 3, .07, 1, 0, -1, 0, [0x8d8a82, 0x77746c]); } }
  if (D.t < DOOM.secs) return; DOOM.on = null;
  if (inside) { AU.tone(34, 2.6, 'sawtooth', .5); AU.tone(90, .5, 'square', .4); shakeFor(2, 1.6); P.kick = (P.kick || 0) + .3; AFTER.dropAt = { x: D.out[0], y: 0, z: D.out[1] }; P.hp = 0; killPlayer('The building came down on top of you.'); $('fade').style.opacity = 1; later(3.4, () => doomFall(D)); }
  else { toast('It came down right behind you.', 3); doomFall(D); }
}
/* every 30 seconds, one chance in ten that something falls; if you're inside a building, half the time it's that one */
function fallRoll() { if (Math.random() >= .1) return; if (myBuilding() && Math.random() < .5 && doomStart()) return; if (!INTERIOR.on) fallNow(); }
{ const _at = aftermathTick; aftermathTick = function (dt) { _at(dt); if (AFTER.dead) { doomTick(dt); roomGroans(dt); } };
  const _rr = respawnReset; respawnReset = function () { DOOM.on = null; return _rr(); }; }
/* no rain under a shop's roof */
function underShopRoof() { const c = camera.position; if (c.y > H || INTERIOR.on) return false; return SHOPLIST.some(s => c.x > s.x0 && c.x < s.x1 && c.z > s.z0 && c.z < s.z1 && DIST.built[s.dist]); }
{ const _rt = rainTick; rainTick = function (dt) { _rt(dt); if (SKY.rainObj && SKY.rainObj.visible && underShopRoof()) SKY.rainObj.visible = false; }; }
