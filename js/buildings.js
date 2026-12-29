'use strict';
// ======================================================================
//  Every building in the city can be entered.
//  - Each building gets a real street entrance on the face that looks onto a road: a door built
//    from real scanned wood/paint/aluminium materials, frame, canopy, lamps, step, buzzer, number and name.
//  - Walking in swings the door open, then the inside is generated behind a short loading screen,
//    the same way the downtown towers work: apartment blocks (multi-room flats: kitchen, living
//    room, bedroom, bathroom), office buildings (open-plan floors, meeting room, locked manager's
//    office), and the hotel.
//  - Interiors are furnished with real models (Poly Haven, CC0). Things no free library has —
//    toilets, sinks, bathtubs, fridges, kitchen units, door leaves — are modelled here and finished
//    with real photographed materials (wood, marble, tile, porcelain, brushed steel).
//  - Locked doors can be picked (a first-person lock-picking animation) or kicked in (a kick
//    animation; it can take a few kicks, and the frame splinters when it goes).
// ======================================================================
const BLDG = { pending: [], anims: [] };
const APT_NAMES = ['The Marlowe', 'Linden Court', 'Hawthorne House', 'Parkview Apartments', 'The Ashford', 'Calder Flats', 'Wren House', 'Briar Court', 'Elm Row Apartments', 'Sutton Lofts', 'The Halcyon', 'Mercer House', 'Fairmont Court', 'Holloway Apartments', 'The Beckett', 'Orchard House'];
const OFFICE_NAMES = ['Corbin & Hale LLP', 'Northgate Insurance', 'Vantage Analytics', 'Halvorsen Engineering', 'Bluewater Capital', 'Kestrel Media Group', 'Ardent Health Partners', 'Silverline Logistics', 'Pemberton Architects', 'Lumen Software', 'Greyfield Accounting', 'Atlas Freight Brokers', 'Harrow & Finch Consulting', 'Meridian Title Co.'];
const STREET_NAMES = ['Kessler Ave', 'Harbor Rd', 'Oak Ave', 'Tulane Ave', 'Union Valley Rd', 'Fifth St', 'Main St', 'Jefferson Ave', 'Market St', 'Civic Plaza', 'Water St', 'Grand Ave'];

// called at the end of building(): remember it so the unit can give it an entrance
function registerBuilding(x0, z0, x1, z1, h, mat, glass) {
  if (!BUILD_DIST || !String(BUILD_DIST).includes('|')) return;
  BLDG.pending.push({ x0, z0, x1, z1, h, mat, glass });
}
// metres of sidewalk between a building face and the nearest road in front of it
function roadGap(px, pz, nx, nz) {
  let best = 999;
  if (nz) for (const r of ALL_Z) { const d = (r - pz) * nz; if (d > 0) best = Math.min(best, d - 8); }
  else for (const r of ALL_X) { const d = (r - px) * nx; if (d > 0) best = Math.min(best, d - 8); }
  return best;
}
/* a building with no door gets plywood hoarding on its street side: posts, panels, warning signs */
let _hoardMat = null, _netMat = null, _coneMat = null, _coneGeo = null;
function hoardFront(b) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
  const faces = [{ nx: 0, nz: -1, px: cx, pz: b.z0, len: w }, { nx: 0, nz: 1, px: cx, pz: b.z1, len: w }, { nx: -1, nz: 0, px: b.x0, pz: cz, len: d }, { nx: 1, nz: 0, px: b.x1, pz: cz, len: d }];
  let street = faces.map(f => Object.assign(f, { gap: roadGap(f.px, f.pz, f.nx, f.nz) })).filter(f => f.gap >= -1 && f.gap < 40 && f.len >= 3);
  if (!street.length) { /* nowhere near a road (out past the city limit): fence the side you'd see it from, the one facing the city */ const tc = faces.filter(f => f.len >= 3).sort((p, q) => ((275 - q.px) * q.nx + (275 - q.pz) * q.nz) / Math.hypot(275 - q.px, 275 - q.pz) - ((275 - p.px) * p.nx + (275 - p.pz) * p.nz) / Math.hypot(275 - p.px, 275 - p.pz))[0]; if (!tc) return; tc.gap = 1.5; street = [tc]; }
  for (const best of street) { const bs = best.gap; /* every side that faces a street */
  _hoardMat = _hoardMat || new THREE.MeshStandardMaterial({ map: ctex(256, 128, (x, w_, h) => { x.fillStyle = '#b89a6a'; x.fillRect(0, 0, w_, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(90,60,30,${Math.random() * .25})`; x.fillRect(Math.random() * w_, 0, 2, h); } x.fillStyle = 'rgba(60,40,20,.5)'; for (let i = 1; i < 4; i++) x.fillRect(i * w_ / 4, 0, 3, h); }), roughness: .9 });
  const off = Math.min(1.4, Math.max(.6, bs * .4)), L = best.len + 1, ry = Math.atan2(best.nx, best.nz), x = best.px + best.nx * off, z = best.pz + best.nz * off, H2 = 2.4;
  sgeo(new THREE.BoxGeometry(L, H2, .05), _hoardMat, x, H2 / 2, z, 0, ry, 0);
  const ax = Math.abs(best.nx) > .5; solid(x - (ax ? .05 : L / 2), 0, z - (ax ? L / 2 : .05), x + (ax ? .05 : L / 2), H2, z + (ax ? L / 2 : .05));
  for (let t = -L / 2; t <= L / 2 + .01; t += 2.4) sgeo(new THREE.BoxGeometry(.08, H2 + .1, .08), MAT.dsteel || MAT.dark, x + (ax ? 0 : t), (H2 + .1) / 2, z + (ax ? t : 0), 0, 0, 0);
  const sx = x + best.nx * .04, sz = z + best.nz * .04;
  sign('CLOSED — UNDER RENOVATION', sx, 1.65, sz, ry, Math.min(3.6, L * .5), .42, '#f2c230', '#141414');
  if (L > 6) { const o = L * .3; sign('DANGER · CONSTRUCTION SITE · KEEP OUT', sx + (ax ? 0 : o), 1.05, sz + (ax ? o : 0), ry, 2.6, .34, '#c0392b', '#ffffff'); }
  sgeo(new THREE.BoxGeometry(L, .1, .06), MAT.hazard || MAT.yellow, x + best.nx * .03, .35, z + best.nz * .03, 0, ry, 0); /* hazard tape */
  /* scaffolding up the front with green safety netting: you can tell it's a building site from down the street */
  const Hs = Math.min(b.h || 12, 15), W2 = (t, o) => [best.px + best.nx * o + (ax ? 0 : t), best.pz + best.nz * o + (ax ? t : 0)], pole = MAT.galv || MAT.steel || MAT.dsteel;
  for (let t = -best.len / 2 + .4; t <= best.len / 2 - .3; t += 2.5) for (const o of [.25, 1.15]) { const [px, pz] = W2(t, o); sgeo(new THREE.BoxGeometry(.06, Hs, .06), pole, px, Hs / 2, pz, 0, 0, 0); }
  for (let y = 2; y <= Hs; y += 2) { for (const o of [.25, 1.15]) { const [px, pz] = W2(0, o); sgeo(new THREE.BoxGeometry(ax ? .05 : best.len - .4, .05, ax ? best.len - .4 : .05), pole, px, y, pz, 0, 0, 0); }
    if (y % 4 === 0) { const [px, pz] = W2(0, .7); sgeo(new THREE.BoxGeometry(ax ? .95 : best.len - .4, .05, ax ? best.len - .4 : .95), MAT.wood || MAT.crate, px, y - .03, pz, 0, 0, 0); } } /* plank decks */
  _netMat = _netMat || new THREE.MeshStandardMaterial({ color: 0x2f6e3c, roughness: .9, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false });
  if (Hs > 3) { const [px, pz] = W2(0, 1.25); sgeo(new THREE.PlaneGeometry(best.len - .2, Hs - 2.4), _netMat, px, 2.4 + (Hs - 2.4) / 2, pz, 0, ry, 0); }
  /* cones along the hoarding and a sign board on legs */
  _coneMat = _coneMat || new THREE.MeshStandardMaterial({ color: 0xff6a10, roughness: .6 });
  for (let i = 0; i < Math.min(5, Math.floor(L / 4)); i++) { const t = -L / 2 + 2 + i * 4, [px, pz] = W2(t, off + .55); sgeo(_coneGeo || (_coneGeo = new THREE.ConeGeometry(.17, .7, 10)), _coneMat, px, .35, pz, 0, 0, 0); sgeo(new THREE.CylinderGeometry(.11, .135, .09, 10), MAT.white, px, .42, pz, 0, 0, 0); }
  if (L > 5) { const [px, pz] = W2(Math.min(L / 2 - 1.5, 3), off + 1.1); sign('SIDEWALK CLOSED · USE OTHER SIDE', px, 1.0, pz, ry, 1.6, .5, '#ff6a10', '#141414'); for (const e of [-.7, .7]) sgeo(new THREE.BoxGeometry(.05, 1.25, .05), pole, px + (ax ? 0 : e), .62, pz + (ax ? e : 0), 0, 0, 0); }
  }
}
function placeEntrances(uid) {
  const list = BLDG.pending.splice(0);
  for (const b of list) {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
    if (TOWERS.some(t => Math.abs(t[0] - cx) < 1 && Math.abs(t[1] - cz) < 1)) continue; // the six named towers have their own lobbies
    if (w < 7 || d < 7) { hoardFront(b); continue; }
    const faces = [{ nx: 0, nz: -1, px: cx, pz: b.z0, len: w }, { nx: 0, nz: 1, px: cx, pz: b.z1, len: w }, { nx: -1, nz: 0, px: b.x0, pz: cz, len: d }, { nx: 1, nz: 0, px: b.x1, pz: cz, len: d }];
    let best = null, bs = 1e9; const open = [];
    for (const f of faces) {
      const ox = f.px + f.nx * 2.2, oz = f.pz + f.nz * 2.2;
      if (pointSolid(ox, 1, oz) || pointSolid(ox, .3, oz)) continue;
      const gap = roadGap(f.px, f.pz, f.nx, f.nz); if (gap < -1) continue; f.gap = gap; open.push(f);
      if (gap < bs) { bs = gap; best = f; }
    }
    if (!best || bs > 70) { hoardFront(b); continue; } /* no way in: fenced off as a renovation site */
    makeEntrance(b, best, uid);
    for (const f of open) if (f !== best && f.gap < 14 && f.len >= 9) makeEntrance(b, f, uid, true); /* every side on a street gets a door, so no side looks sealed */
  }
}
// ---------- door leaves: merged geometry, real materials ----------
let DMAT = null;
function doorMats() {
  if (DMAT) return DMAT;
  const wood = lam(0xffffff, { roughness: .5 }); photoMat(wood, 'kitchen_wood', 1, { ns: .5 }); if (!wood.map) wood.color.setHex(0x7a5a3a);
  const paint = c => { const m = lam(c, { roughness: .42 }); const T = ASSETS.tex.kitchen_wood; if (T && T.nor) { m.normalMap = T.nor; m.normalScale = new THREE.Vector2(.15, .15); } return m; };
  DMAT = { wood, white: paint(0xf2f0ea), navy: paint(0x1f3550), oxblood: paint(0x5a1f22), forest: paint(0x23412f), charcoal: paint(0x2b2f33), cream: paint(0xe6dcc6),
    alu: lam(0xb8bdc2, { metalness: .85, roughness: .32 }), dark: lam(0x2a2c2e, { metalness: .6, roughness: .4 }), brass: lam(0xb08d3c, { metalness: 1, roughness: .28 }), steel: lam(0xc9ccce, { metalness: .9, roughness: .26 }),
    trim: paint(0xf4f2ec), stone: MAT.precast, glass: MAT.glass };
  return DMAT;
}
// merge [geometry, matrix] pairs into one non-indexed geometry (position, normal, uv)
function mergeGeos(list) {
  let n = 0; const gs = list.map(([g, m]) => { const q = (g.index ? g.toNonIndexed() : g.clone()); q.applyMatrix4(m); fixWinding(q, m); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const q of gs) { const c = q.attributes.position.count; P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3);
    const uv = q.attributes.uv; if (uv) { if (uv.normalized || !(uv.array instanceof Float32Array)) { const A = uv.array, k = !uv.normalized ? 1 : A instanceof Uint16Array ? 65535 : A instanceof Uint8Array ? 255 : A instanceof Int16Array ? 32767 : A instanceof Int8Array ? 127 : 1; for (let i = 0; i < c * 2; i++) U[o * 2 + i] = A[i] / k; } else U.set(uv.array, o * 2); } // decode compressed texture coordinates
    o += c; q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeBoundingSphere(); return g;
}
const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _de = new THREE.Euler(), _dv = new THREE.Vector3(), _ds = new THREE.Vector3(1, 1, 1);
function mtx(x, y, z, rx, ry, rz) { _de.set(rx || 0, ry || 0, rz || 0); _dq.setFromEuler(_de); _dv.set(x, y, z); return new THREE.Matrix4().compose(_dv, _dq, _ds); }
// a door leaf in local space: hinge on x = 0, leaf runs along +x to pw, bottom at y = 0, faces ±z.
// style: 'panel' (six raised panels), 'flush' (veneer slab, kick plate), 'lite' (glazed upper half), 'glass' (aluminium-framed glass)
function leafParts(style, pw, H, o) {
  o = o || {}; const t = .045, body = [], hw = [], glass = [], B = (w, h, d, x, y, z) => body.push([boxGeo(w, h, d, 1), mtx(x, y, z)]);
  const hx = pw - .075;
  if (style === 'glass') {
    const st = .09; B(st, H, t + .01, st / 2, H / 2, 0); B(st, H, t + .01, pw - st / 2, H / 2, 0); B(pw, .12, t + .01, pw / 2, H - .06, 0); B(pw, .24, t + .01, pw / 2, .12, 0);
    glass.push([new THREE.BoxGeometry(pw - 2 * st, H - .36, .012), mtx(pw / 2, .24 + (H - .36) / 2, 0)]);
    for (const s of [-1, 1]) { hw.push([new THREE.CylinderGeometry(.016, .016, 1.1, 10), mtx(hx - .02, 1.05, s * .07)]); for (const y of [.62, 1.48]) hw.push([new THREE.CylinderGeometry(.01, .01, .07, 8), mtx(hx - .02, y, s * .04, Math.PI / 2, 0, 0)]); }
    return { body, hw, glass };
  }
  if (style === 'lite') { const y0 = 1.06, y1 = H - .14; B(pw, y0, t, pw / 2, y0 / 2, 0); B(pw, H - y1, t, pw / 2, (y1 + H) / 2, 0); B(.15, y1 - y0, t, .075, (y0 + y1) / 2, 0); B(.15, y1 - y0, t, pw - .075, (y0 + y1) / 2, 0); } // frame round the glass
  else B(pw, H, t, pw / 2, H / 2, 0); // the slab
  if (style === 'panel' || style === 'lite') {
    const sw = .12, rows = style === 'lite' ? [[.16, .82], [1.06, H - .14]] : [[.16, .75], [.89, 1.62], [1.76, H - .14]];
    for (const s of [-1, 1]) for (let r = 0; r < rows.length; r++) {
      const [y0, y1] = rows[r]; if (style === 'lite' && r === 1) continue;
      const cols = style === 'lite' ? 1 : 2, cw = (pw - sw * (cols + 1)) / cols;
      for (let c = 0; c < cols; c++) { const x0 = sw + c * (cw + sw), cxp = x0 + cw / 2, cyp = (y0 + y1) / 2, ph = y1 - y0;
        B(cw - .07, ph - .07, .012, cxp, cyp, s * (t / 2 + .006)); // raised field
        for (const [w, h, x, y] of [[cw, .022, cxp, y0 + .011], [cw, .022, cxp, y1 - .011], [.022, ph, x0 + .011, cyp], [.022, ph, x0 + cw - .011, cyp]]) B(w, h, .008, x, y, s * (t / 2 + .004)); // bead moulding
      }
    }
    if (style === 'lite') { const y0 = 1.06, y1 = H - .14; glass.push([new THREE.BoxGeometry(pw - .3, y1 - y0, .012), mtx(pw / 2, (y0 + y1) / 2, 0)]); for (const s of [-1, 1]) for (const [w, h, x, y] of [[pw - .24, .03, pw / 2, y0], [pw - .24, .03, pw / 2, y1], [.03, y1 - y0, .12, (y0 + y1) / 2], [.03, y1 - y0, pw - .12, (y0 + y1) / 2]]) B(w, h, .02, x, y, s * .02); }
  }
  if (style === 'flush') for (const s of [-1, 1]) hw.push([new THREE.BoxGeometry(pw - .06, .22, .004), mtx(pw / 2, .14, s * (t / 2 + .002))]); // kick plates
  // lever handles with round roses on both faces
  for (const s of [-1, 1]) {
    hw.push([new THREE.CylinderGeometry(.028, .028, .012, 16), mtx(hx, 1.0, s * (t / 2 + .006), Math.PI / 2, 0, 0)]);
    hw.push([new THREE.CylinderGeometry(.009, .009, .055, 8), mtx(hx, 1.0, s * (t / 2 + .03), Math.PI / 2, 0, 0)]);
    hw.push([new THREE.BoxGeometry(.13, .018, .018), mtx(hx - .065, 1.0, s * (t / 2 + .055))]);
    if (o.deadbolt) { hw.push([new THREE.CylinderGeometry(.024, .024, .014, 16), mtx(hx, 1.22, s * (t / 2 + .007), Math.PI / 2, 0, 0)]); if (s > 0) hw.push([new THREE.BoxGeometry(.012, .04, .012), mtx(hx, 1.22, s * (t / 2 + .018))]); }
    if (o.card && s < 0) { hw.push([new THREE.BoxGeometry(.07, .16, .02), mtx(hx, 1.2, s * (t / 2 + .01))]); }
  }
  if (o.peep) for (const s of [-1, 1]) hw.push([new THREE.CylinderGeometry(.011, .011, .012, 12), mtx(pw / 2, 1.55, s * (t / 2 + .005), Math.PI / 2, 0, 0)]);
  for (const y of [.25, H / 2, H - .25]) hw.push([new THREE.CylinderGeometry(.011, .011, .11, 8), mtx(.004, y, 0)]); // hinge knuckles
  return { body, hw, glass };
}
function leafMeshes(style, pw, H, mat, o) {
  const P_ = leafParts(style, pw, H, o), g = new THREE.Group(), D = doorMats();
  const add = (list, m) => { if (!list.length) return; const ms = new THREE.Mesh(mergeGeos(list), m); ms.castShadow = m !== MAT.glass; g.add(ms); };
  add(P_.body, style === 'glass' ? D.alu : mat); add(P_.hw, o && o.brass ? D.brass : D.steel); add(P_.glass, MAT.glass);
  return g;
}
// a real-looking door for makeDoor(): same door object, animated by updateDoorMesh
function makeStyledDoor(axis, x, z, w, o) {
  const D = doorMats(), H_ = o.h || 2.1, style = o.style, mat = D[o.mat || (style === 'flush' ? 'wood' : 'white')] || D.white, panels = [];
  const mk = (pw, side) => {
    const piv = new THREE.Group(); scene.add(piv);
    const inner = new THREE.Group(); inner.scale.x = side; if (axis !== 'x') inner.rotation.y = -Math.PI / 2; piv.add(inner);
    const IK = typeof KITS !== 'undefined' && style !== 'glass' && KITS.doors.int, leaf = IK ? kitLeaf(IK, pw - .02, H_) : leafMeshes(style, pw - .02, H_, mat, o); leaf.position.x = .01; inner.add(leaf);
    panels.push({ piv, m: leaf, side, pw });
  };
  if (o.double) { mk(w / 2, 1); mk(w / 2, -1); } else mk(w, 1);
  const box = solid(axis === 'x' ? x - w / 2 : x - .15, 0, axis === 'x' ? z - .15 : z - w / 2, axis === 'x' ? x + w / 2 : x + .15, H_, axis === 'x' ? z + .15 : z + w / 2, {});
  const d = { axis, x, z, w, level: 0, name: o.name || 'Door', open: 0, target: 0, hold: 0, panels, box, auto: false, exit: false, locked: !!o.locked, double: !!o.double, h: H_, ledMats: [], noReader: true, noSign: true, glass: style === 'glass', swing: true, swingDir: 1, heavy: false, styled: true, lockable: !!o.lockable };
  box.door = d;
  // frame: jamb linings in the opening and architraves on both faces of the wall
  const T = o.wallT || .3, cas = D[o.trim || 'trim'] || D.trim, AX = axis === 'x';
  const at = (along, across, y, wa, h, da) => AX ? sbox(x + along, y, z + across, wa, h, da, cas, false) : sbox(x + across, y, z + along, da, h, wa, cas, false);
  for (const e of [-1, 1]) { at(e * (w / 2 + .01), 0, 0, .025, H_ + .02, T + .01); for (const s of [-1, 1]) at(e * (w / 2 + .04), s * (T / 2 + .01), 0, .075, H_ + .07, .02); }
  at(0, 0, H_, w + .04, .025, T + .01); for (const s of [-1, 1]) at(0, s * (T / 2 + .01), H_ + .02, w + .16, .075, .02);
  DOORS.push(d); updateDoorMesh(d); return d;
}
// ---------- the street entrance ----------
const _awnMats = {}, ENTRANCES = []; /* every street door, for delivery and taxi destinations */
function makeEntrance(b, f, uid, sec) {
  const kind = b.glass ? 'offices' : (Math.random() < .2 && b.h > 18 ? 'offices' : 'apartments');
  const name = kind === 'offices' ? pick(OFFICE_NAMES) : pick(APT_NAMES), num = 2 * (6 + Math.floor(Math.random() * 400)), street = pick(STREET_NAMES);
  const along = f.len > 18 ? (Math.random() < .5 ? -1 : 1) * rand(0, Math.min(f.len / 2 - 5, 9)) : 0;
  const tx = f.nz ? 1 : 0, tz = f.nx ? 1 : 0, dx = f.px + tx * along, dz = f.pz + tz * along, ry = Math.atan2(f.nx, f.nz);
  // local → world: lx along the face (tangent), lz out of the face
  const c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [dx + lx * c + lz * s, dz - lx * s + lz * c];
  const lbox = (lx, y, lz, w, h, d, mat, uv) => { const [x, z] = W(lx, lz); sbox(x, y, z, w, h, d, mat, false, uv, ry); };
  const D = doorMats(), office = kind === 'offices', K = typeof KITS !== 'undefined' ? KITS.doors[office ? 'glass' : 'ext'] : null; /* real door models when loaded */
  const dw = K ? (office ? 2.0 : 1.75) : office ? 2.0 : 1.05, dh = K ? clamp(dw / 2 * K.leafAspect, 2.05, 2.6) : office ? 2.5 : 2.25;
  // stone (or granite) portal, step, canopy, lamps
  const sm = office ? MAT.granite : MAT.precast, pw = office ? 3.2 : 2.1;
  if (!K) { lbox(-(dw / 2 + .2), 0, .14, .4, dh + .35, .28, sm, 1); lbox(dw / 2 + .2, 0, .14, .4, dh + .35, .28, sm, 1); lbox(0, dh, .14, dw + .8, .35, .28, sm, 1); }
  lbox(0, 0, -.02, dw + .02, dh, .06, MAT.dark || D.dark); // reveal behind the leaves
  lbox(0, -.12, .9, pw + .6, .27, 1.5, MAT.precast, 1);
  const top = K ? dh * K.frameTop : dh + .35; /* where the frame (or portal) ends */
  if (!K || office) { lbox(0, top + .2, .85, pw + .5, .1, 1.5, office ? MAT.glass : D.dark); lbox(0, top + .17, 1.58, pw + .5, .14, .05, D.dark); }
  for (const e of [-1, 1]) { const [x, z] = W(e * (pw / 2 + .1), 1.5); sgeo(new THREE.CylinderGeometry(.012, .012, 1.0, 6), D.steel, x, dh + 1.0, z, .62 * 0, 0, 0); }
  for (const e of [-1, 1]) { lbox(e * (dw / 2 + .55), 2.05, .33, .16, .26, .12, D.dark); lbox(e * (dw / 2 + .55), 2.08, .4, .11, .18, .04, MAT.lamp); }
  if (!office) { lbox(dw / 2 + .5, 1.1, .3, .16, .28, .05, D.steel); for (let i = 0; i < 6; i++) lbox(dw / 2 + .46 + (i % 2) * .07, 1.16 + Math.floor(i / 2) * .065, .33, .045, .035, .02, D.dark); } // buzzer panel
  // the door itself: static (batched) until someone opens it
  const E = { ranges: [], uid, b, f, dw, dh, kind, office, ry, W, leaf: null, kit: K, double: office || !!K };
  if (K) { if (office) for (const [hx, sd] of [[-dw / 4, 1], [dw / 4, -1]]) { const [x, z] = W(hx, .02); kitFrameStatic(K, dw / 2, dh, x, z, ry); } else { const [x, z] = W(0, .02); kitFrameStatic(K, dw, dh, x, z, ry); } }
  const prev = BATCH_TAG; BATCH_TAG = E;
  const matK = office ? 'alu' : pick(['navy', 'oxblood', 'forest', 'charcoal', 'wood', 'cream']); E.mat = matK;
  const style = office ? 'glass' : 'lite';
  const parts = n => { const lp = leafParts(style, n, dh - .02, { deadbolt: !office }); return lp; };
  const leaves = E.double ? [[-dw / 2, dw / 2, 1], [dw / 2, dw / 2, -1]] : [[-dw / 2, dw, 1]];
  for (const [hxl, lw, sd] of leaves) {
    if (K) { const [x, z] = W(hxl, .045); kitLeafStatic(K, lw - .02, dh - .02, x, z, ry, sd); continue; }
    const P_ = parts(lw - .02);
    for (const [list, m] of [[P_.body, style === 'glass' ? D.alu : D[matK]], [P_.hw, D.steel], [P_.glass, MAT.glass]]) {
      if (!list.length) continue; const g = mergeGeos(list);
      const M4 = new THREE.Matrix4().makeScale(sd, 1, 1); g.applyMatrix4(M4); if (sd < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } const nn = g.attributes.normal.array; for (let i = 0; i < nn.length; i += 9) for (let k = 0; k < 3; k++) { const t = nn[i + 3 + k]; nn[i + 3 + k] = nn[i + 6 + k]; nn[i + 6 + k] = t; } const uu = g.attributes.uv.array; for (let i = 0; i < uu.length; i += 6) for (let k = 0; k < 2; k++) { const t = uu[i + 2 + k]; uu[i + 2 + k] = uu[i + 4 + k]; uu[i + 4 + k] = t; } }
      const [x, z] = W(hxl, .045); sgeo(g, m, x, 0, z, 0, ry); g.dispose();
    }
  }
  BATCH_TAG = prev;
  // number and name
  const [nx_, nz_] = W(0, .3); sign(office ? name.toUpperCase() : `${num}  ${name.toUpperCase()}`, nx_, top + (K ? .3 : -.1), nz_, ry, Math.min(pw + 1.4, 4.6), .44, office ? '#16181b' : '#1d2226', office ? '#f2d58a' : '#f6f3ea'); /* big enough to read from across the street */
  if (!office) { /* a fabric awning in the building's colour: the door reads as a door from down the block */
    const AW = ['#7a1f22', '#1f3d5a', '#23412f', '#3b3b3b', '#6b4a1f'], ac = AW[Math.floor(Math.random() * AW.length)], am = _awnMats[ac] || (_awnMats[ac] = new THREE.MeshStandardMaterial({ color: new THREE.Color(ac), roughness: .85, side: THREE.DoubleSide }));
    const ag = new THREE.BoxGeometry(pw + .9, .05, 1.5); ag.rotateX(.3); const [ax_, az_] = W(0, .75); sgeo(ag, am, ax_, top + .7, az_, 0, ry, 0); const [vx, vz] = W(0, 1.45); sgeo(new THREE.BoxGeometry(pw + .9, .28, .03), am, vx, top + .38, vz, 0, ry, 0); }
  // what's behind it
  const floors = office ? Math.max(2, Math.floor(b.h / 3.9) - 1) : Math.max(2, Math.floor(b.h / 3.2) - 1);
  const [ox, oz] = W(0, 1.7);
  const T = { i: 'b' + Math.round((b.x0 + b.x1) / 2) + '_' + Math.round((b.z0 + b.z1) / 2) + (sec ? '_' + (f.nx * 2 + f.nz + 3) : ''), name: office ? name : `${name}, ${num} ${street}`, short: name, h: b.h, kind, floors: Math.min(floors, 90), door: W(0, .5), out: [ox, oz], outYaw: Math.atan2(-f.nx, -f.nz), w: f.len, generic: true, entrance: E };
  const [ix, iz] = W(0, .75);
  E.T = T; ENTRANCES.push({ x: W(0, 1.4)[0], z: W(0, 1.4)[1], name: T.name, short: name, uid, kind }); if (ENTRANCES.length > 3000) ENTRANCES.splice(0, 500); addInteract(ix, 1.3, iz, '', () => (E.openA || 0) < -1 ? enterBuilding(T, true) : openEntrance(E), { r: 2.4, dyn: () => (E.openA || 0) < -1 ? `Walk in — ${name}` : `Open the door — ${name}` });
}
// ---------- swinging the entrance door when you go in or come out ----------
function swingEntrance(E, open, dur, cb) {
  if (!E) { cb && cb(); return; }
  if (!E.leaf) {
    const rec = DIST.built[E.uid]; if (!rec) { cb && cb(); return; }
    hideTagged(E); const D = doorMats(), g = new THREE.Group();
    const leaves = E.double || E.office ? [[-E.dw / 2, E.dw / 2, 1], [E.dw / 2, E.dw / 2, -1]] : [[-E.dw / 2, E.dw, 1]];
    E.pivs = leaves.map(([hxl, lw, sd]) => { const piv = new THREE.Group(), [x, z] = E.W(hxl, .045); piv.position.set(x, 0, z); piv.rotation.y = E.ry; const inner = new THREE.Group(); inner.scale.x = sd; piv.add(inner);
      inner.add(E.kit ? kitLeaf(E.kit, lw - .02, E.dh - .02) : leafMeshes(E.office ? 'glass' : 'lite', lw - .02, E.dh - .02, D[E.mat] || D.charcoal, { deadbolt: !E.office })); g.add(piv); return { piv, sd, base: E.ry }; });
    rec.group.add(g); E.leaf = g;
  }
  BLDG.anims.push({ E, from: E.openA || 0, to: open ? -1.35 : 0, t: 0, dur, cb });
  AU.tone(open ? 220 : 160, .12, 'triangle', .05); if (!open) later(dur * .9, () => AU.tone(110, .06, 'square', .08));
}
function entranceTick(dt) {
  for (let i = BLDG.anims.length - 1; i >= 0; i--) {
    const A = BLDG.anims[i]; A.t += dt; const k = clamp(A.t / A.dur, 0, 1), e = k * k * (3 - 2 * k), a = lerp(A.from, A.to, e); A.E.openA = a;
    for (const p of A.E.pivs) p.piv.rotation.y = p.base + a * p.sd;
    if (k >= 1) { BLDG.anims.splice(i, 1); A.cb && A.cb(); }
  }
}
// ---------- interior materials (real photographed surfaces), loaded with the furniture ----------
const INTERIOR_TEX = ['laminate_floor_02', 'herringbone_parquet', 'marble_01', 'floor_tiles_06', 'rounded_square_tiled_wall', 'interior_tiles', 'carpet012', 'wallpaper001a', 'kitchen_wood'];
let IM = null;
function loadInteriorTex() {
  const tl = new THREE.TextureLoader(), jobs = [];
  for (const t of INTERIOR_TEX) for (const s of ['diff', 'nor', 'rough']) { if (ASSETS.tex[t] && ASSETS.tex[t][s]) continue;
    jobs.push(new Promise(res => tl.load('assets/tex/' + t + '_' + s + '.jpg', tx => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = VIDEO.aniso || 4; if (s === 'diff') tx.encoding = THREE.sRGBEncoding; (ASSETS.tex[t] = ASSETS.tex[t] || {})[s] = tx; res(); }, undefined, () => res()))); }
  return Promise.all(jobs).then(() => { interiorMats(); DMAT = null; doorMats(); });
}
function interiorMats() {
  if (IM) return IM;
  const pm = (tex, col, o) => { const m = lam(col || 0xffffff, Object.assign({ roughness: .6 }, o || {})); photoMat(m, tex, 1, { ns: (o && o.ns) || .6, color: col }); if (!m.map) m.color.setHex(col || 0xbbbbbb); return m; };
  const wallC = c => { const m = MAT.wall.clone(); m.color.copy(lin(c)).multiplyScalar(1.25); return m; };
  IM = {
    lam: pm('laminate_floor_02'), parq: pm('herringbone_parquet'), marble: pm('marble_01', 0xf4f1ec, { roughness: .25 }), tileF: pm('floor_tiles_06'), tileW: pm('rounded_square_tiled_wall', 0xe9ece9, { roughness: .2, ns: .5 }),
    ktile: pm('interior_tiles'), carpet: pm('carpet012', 0xb9bcc4), carpetR: pm('carpet012', 0x8a5a52), wallp: pm('wallpaper001a', 0xefe6d6, { ns: .4 }), kwood: pm('kitchen_wood', 0xffffff, { roughness: .5 }),
    wall: wallC(0xf2efe8), wall2: wallC(0xd9d2c5), wall3: wallC(0xbfc8b6), wall4: wallC(0xc6d1db), wall5: wallC(0xe4d6c8),
    porc: lam(0xf8f8f6, { roughness: .07, metalness: 0 }), steel: lam(0xc9ccce, { metalness: .9, roughness: .28 }), counter: pm('marble_01', 0xd8d4cf, { roughness: .2 }), granite: MAT.granite,
    mirror: lam(0xe8eef2, { metalness: 1, roughness: .02 }), towel: lam(0xf1f1ee, { roughness: .95 }), towel2: lam(0x6d8a9c, { roughness: .95 }), fridge: lam(0xd7dadc, { metalness: .75, roughness: .3 }),
    black: lam(0x151618, { roughness: .4 }), curtain: lam(0x8d8a80, { roughness: .95 }), curtain2: lam(0x3d4c5c, { roughness: .95 }), fabric: lam(0x6c6f74, { roughness: .9 }), rug: pm('carpet012', 0xe0d4bf), ceil: wallC(0xf6f5f1),
  };
  IM.porc.envMapIntensity = 1.2; IM.mirror.envMapIntensity = 1.4; IM.steel.envMapIntensity = 1;
  return IM;
}
function freeInteriorTex() { for (const t of INTERIOR_TEX) { const T = ASSETS.tex[t]; if (T) for (const s in T) T[s] && T[s].dispose(); } }

// ---------- modelled fixtures (no free models exist), finished with real materials ----------
// all take a centre, a facing angle (model +z faces ry), and build at floor level
function rot(x, z, ry, lx, lz) { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; }
function rbx(x, z, ry, lx, y, lz, w, h, d, mat, solidO) { const [px, pz] = rot(x, z, ry, lx, lz); return sbox(px, y, pz, w, h, d, mat, solidO || false, 1, ry); }
function toilet(x, z, ry) {
  const I = IM; rbx(x, z, ry, 0, 0, -.33, .38, .78, .18, I.porc); rbx(x, z, ry, 0, .78, -.33, .4, .04, .2, I.porc); // cistern + lid
  const [bx, bz] = rot(x, z, ry, 0, .02); sgeo(new THREE.CylinderGeometry(.18, .14, .4, 20), I.porc, bx, .2, bz, 0, ry, 0, 1, 1, 1.3);
  sgeo(new THREE.CylinderGeometry(.2, .2, .03, 20), I.porc, bx, .415, bz, 0, ry, 0, 1, 1, 1.25); sgeo(new THREE.TorusGeometry(.16, .025, 8, 22), I.porc, bx, .43, bz, Math.PI / 2, 0, 0, 1, 1.25, 1);
  const [fx, fz] = rot(x, z, ry, .14, -.24); sgeo(new THREE.BoxGeometry(.06, .015, .02), IM.steel, fx, .74, fz, 0, ry);
  solid(Math.min(...[rot(x, z, ry, -.22, -.42), rot(x, z, ry, .22, .25)].map(p => p[0])), 0, Math.min(...[rot(x, z, ry, -.22, -.42), rot(x, z, ry, .22, .25)].map(p => p[1])), Math.max(...[rot(x, z, ry, -.22, -.42), rot(x, z, ry, .22, .25)].map(p => p[0])), .45, Math.max(...[rot(x, z, ry, -.22, -.42), rot(x, z, ry, .22, .25)].map(p => p[1])), { cover: true });
}
function vanity(x, z, ry, w) {
  const I = IM; w = w || .8; rbx(x, z, ry, 0, 0, 0, w, .8, .48, I.kwood, { cover: true }); rbx(x, z, ry, 0, .8, 0, w + .04, .04, .5, I.counter);
  const [bx, bz] = rot(x, z, ry, 0, .02); sgeo(new THREE.CylinderGeometry(.2, .16, .12, 22), I.porc, bx, .9, bz, 0, ry, 0, 1, 1, .8); sgeo(new THREE.CylinderGeometry(.17, .14, .02, 22), MAT.black, bx, .955, bz, 0, ry, 0, 1, 1, .8);
  const [tx, tz] = rot(x, z, ry, 0, -.19); sgeo(new THREE.CylinderGeometry(.018, .022, .24, 10), I.steel, tx, .96, tz); const [sx, sz] = rot(x, z, ry, 0, -.12); sgeo(new THREE.CylinderGeometry(.012, .012, .14, 8), I.steel, sx, 1.07, sz, Math.PI / 2, ry, 0);
  rbx(x, z, ry, 0, 1.15, -.23, w - .05, .75, .02, I.mirror); rbx(x, z, ry, 0, 1.92, -.21, w - .1, .05, .08, MAT.lamp);
}
function bathtub(x, z, ry, len) {
  const I = IM; len = len || 1.7; rbx(x, z, ry, 0, 0, 0, .78, .56, len, I.porc, { cover: true });
  rbx(x, z, ry, 0, .4, 0, .6, .17, len - .18, MAT.black); rbx(x, z, ry, 0, .42, 0, .58, .14, len - .2, lam(0xdfe9ee, { roughness: .05, metalness: .1 })); // water-dark inside
  const [tx, tz] = rot(x, z, ry, 0, -len / 2 + .12); sgeo(new THREE.CylinderGeometry(.02, .02, .22, 8), I.steel, tx, .72, tz); sgeo(new THREE.CylinderGeometry(.015, .015, .14, 8), I.steel, tx, .82, tz + 0, Math.PI / 2, ry, 0);
  rbx(x, z, ry, 0, 1.95, -len / 2 + .2, .5, .03, .03, I.steel); // shower rail
  rbx(x, z, ry, .38, .6, 0, .02, 1.4, len * .55, I.curtain2); // shower curtain, half drawn
}
function shower(x, z, ry, w, d) {
  const I = IM; rbx(x, z, ry, 0, 0, 0, w, .06, d, I.porc); rbx(x, z, ry, w / 2 - .01, .06, 0, .012, 1.95, d, MAT.glass); rbx(x, z, ry, 0, .06, d / 2 - .01, w, 1.95, .012, MAT.glass);
  rbx(x, z, ry, 0, 1.9, -d / 2 + .25, .22, .02, .22, I.steel); rbx(x, z, ry, 0, 1.92, -d / 2 + .06, .03, .03, .4, I.steel); rbx(x, z, ry, -.12, 1.05, -d / 2 + .03, .08, .16, .03, I.steel);
}
function fridge(x, z, ry) {
  const I = IM; rbx(x, z, ry, 0, 0, 0, .74, 1.85, .7, I.fridge, { cover: true }); rbx(x, z, ry, 0, 1.18, .352, .72, .006, .006, MAT.black);
  for (const [y, h] of [[1.3, .45], [.45, .55]]) rbx(x, z, ry, -.3, y, .37, .025, h, .035, I.steel);
}
function kitchenRun(x0, x1, z, ry, I, o) { // base units + worktop + uppers along a wall: x0..x1 along the run, z the wall line, ry faces the room
  o = o || {}; const len = x1 - x0, cx = (x0 + x1) / 2;
  const B = (lx, y, lz, w, h, d, m, so) => rbx(cx, z, ry, lx, y, lz, w, h, d, m, so);
  B(0, 0, .3, len, .1, .54, MAT.black); B(0, .1, .3, len, .76, .58, I.kwood, { cover: true }); B(0, .86, .31, len + .02, .04, .62, I.counter);
  for (let u = -len / 2 + .3; u < len / 2; u += .6) { B(u, .55, .6, .12, .012, .02, I.steel); B(u - .3 + .002, .1, .595, .004, .76, .01, MAT.black); }
  B(0, .9, .02, len, .55, .02, IM.tileW); // splashback
  const sinkAt = o.sink != null ? o.sink : len * .2; B(sinkAt, .865, .3, .5, .03, .4, I.steel); B(sinkAt, .86, .3, .44, .02, .34, MAT.black);
  const [fx, fz] = rot(cx, z, ry, sinkAt, .1); sgeo(new THREE.CylinderGeometry(.015, .02, .3, 10), I.steel, fx, 1.03, fz); const [gx, gz] = rot(cx, z, ry, sinkAt, .18); sgeo(new THREE.CylinderGeometry(.011, .011, .18, 8), I.steel, gx, 1.17, gz, Math.PI / 2 - .3, ry, 0);
  for (let u = -len / 2; u < len / 2 - .1; u += .6) { if (o.hood != null && Math.abs(u + .3 - o.hood) < .4) continue; B(u + .3, 1.45, .17, .58, .7, .34, I.kwood); B(u + .3, 1.5, .345, .1, .01, .02, I.steel); }
  if (o.hood != null) { B(o.hood, 1.62, .2, .62, .12, .42, I.steel); B(o.hood, 1.74, .1, .24, .7, .2, I.steel); }
}
function windowView(x, y, z, ry, w, h, curtainMat) {
  const p = plane(cityWindowTex(), x, y, z, ry, w, h, true); p.material.color.setHex(0x6e7b88);
  const nx = Math.sin(ry), nz = Math.cos(ry), D = doorMats();
  const F = (lx, ly, ww, hh) => { const [px, pz] = rot(x, z, ry, lx, .03); sbox(px, ly, pz, ww, hh, .06, D.trim, false, 1, ry); };
  F(0, y - h / 2 - .05, w + .1, .06); F(0, y + h / 2 - .01, w + .1, .06); F(-w / 2, y - h / 2, .06, h); F(w / 2, y - h / 2, .06, h); F(0, y - h / 2, .05, h);
  const [sx, sz] = rot(x, z, ry, 0, .1); sbox(sx, y - h / 2 - .08, sz, w + .25, .04, .22, D.trim, false, 1, ry); // sill
  if (curtainMat) for (const e of [-1, 1]) { const [cx, cz] = rot(x, z, ry, e * (w / 2 + .05), .14); sbox(cx, y - h / 2 - .3, cz, .45, h + .6, .05, curtainMat, false, 1, ry); }
  return p;
}

// ---------- going in and out of any building ----------
function enterBuilding(T, walked) {
  if (P.inCar || INTERIOR.on || G.doorPick || G.kickDoor) return;
  const go = () => {
    loadScreen(true, `${T.short || T.name} — ${T.kind === 'offices' ? 'lobby' : T.kind === 'hotel' ? 'lobby' : 'entrance hall'}`); INTERIOR.tower = T; INTERIOR.floor = 0;
    Promise.all([loadInteriorProps(), loadInteriorTex()]).then(() => setTimeout(() => {
      if (!G || G.ended || !P.alive || G.arrest) { INTERIOR.tower = null; loadScreen(false); return; } // died or got caught during the load
      if (INTERIOR.on || INTERIOR.tower !== T) return; buildInterior(0); const S = STREETDOOR; if (S) { placePlayer(S.x + S.nx * 1.3, S.z + S.nz * 1.3, 0); P.yaw = Math.atan2(-S.nx, -S.nz); S.d.open = 1; S.d.target = 1; S.d.hold = 1.2; S.d.swingDir = 1; updateDoorMesh(S.d); } else { placePlayer(INTERIOR.ox, INTERIOR.oz - (T.kind === 'hotel' ? 9 : T.kind === 'offices' ? 7 : 4.5), 0); P.yaw = Math.PI; } hideCity(true); INTERIOR.on = true; loadScreen(false); toast(T.name, 2.5);
    }, 40));
  };
  if (T.entrance && !walked) { swingEntrance(T.entrance, true, .45); setTimeout(() => { if (G && !G.ended && P.alive && !G.arrest) go(); }, 380); } else go();
}
function leaveBuilding() {
  const T = INTERIOR.tower; if (!T) return; loadScreen(true, 'Leaving ' + (T.short || T.name));
  setTimeout(() => {
    if (!INTERIOR.on) { loadScreen(false); return; }
    unloadDistrict('interior'); freeInteriorProps(); freeInteriorTex(); INTERIOR.on = false; hideCity(false); ELEVS = []; STAIRS = []; STREETDOOR = null;
    const out = T.out || [T.door[0], T.door[1] - 1.5]; placePlayer(out[0], out[1], 0); P.yaw = T.outYaw != null ? T.outYaw : 0; loadScreen(false); G.bldgResp = null;
    if (WANTED.hot && G.phase !== 'manhunt' && !inNavArea(P.x, P.z)) startManhunt();
    if (T.entrance) { if (T.entrance.leaf) { T.entrance.openA = -1.35; for (const p of T.entrance.pivs) p.piv.rotation.y = p.base - 1.35 * p.sd; } later(.35, () => swingEntrance(T.entrance, false, .8)); }
  }, 60);
}
// ---------- apartment blocks: lobby ----------
function buildAptLobby(T, rec) {
  const ox = INTERIOR.ox, oz = INTERIOR.oz, W = 14, Dp = 11, x0 = ox - W / 2, x1 = ox + W / 2, z0 = oz - Dp / 2, z1 = oz + Dp / 2, I = IM, D = doorMats(), tall = T.floors > 4;
  sbox(ox, -.1, oz, W, .1, Dp, I.marble, false, 2); sbox(ox, 3.2, oz, W, .2, Dp, I.ceil, false, 2);
  const wm = pick([I.wall2, I.wall5, I.wall]);
  for (const [a, b, c, d] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) { if (b === z1 && d === z1) continue; if (b === z0 && d === z0) { wall('x', z0, x0, x1, [{ c: ox, w: 1.1, h: H }], wm); continue; } else wallSeg(a, b, c, d, wm, 0, 3.4, true, .3); wallSeg(a, b, c, d, I.kwood, 0, 1.05, false, .34); wallSeg(a, b, c, d, D.trim, 1.05, 1.1, false, .37); }
  // the street door you came in by (a real glazed leaf), windows either side
  streetDoor(ox, z0, 0, 1); for (const e of [-1, 1]) windowView(ox + e * 3.6, 1.9, z0 + .17, 0, 2.4, 1.5, null).material.color.setHex(0x8796a4);
  wall('x', z1, x0, x1, [{ c: x1 - 2.4, w: 3.0, h: H }].concat(tall ? [{ c: ox - .2, w: 4.4, h: H }] : []), wm);
  stairwell(x1 - 2.4, z1, 0, -1, rec, 3.3); if (tall) liftBank(ox - .2, z1, 0, -1, 2, rec, { wall: wm, wallH: 3.3 });
  sign((T.short || T.name).toUpperCase(), ox, 2.85, z0 + .2, 0, 4, .35, '#1d2226', '#e9d8a6');
  // mailboxes: a brass bank, one per flat
  const n = Math.min(24, T.floors * 4); for (let i = 0; i < n; i++) { const col = i % 8, row = Math.floor(i / 8); sbox(x0 + .2, 1.1 + row * .26, oz - 2 + col * .32, .06, .24, .3, D.brass, false); sbox(x0 + .24, 1.18 + row * .26, oz - 2 + col * .32, .01, .03, .12, MAT.black, false); }
  sign('MAIL', x0 + .2, 2.1, oz - .9, Math.PI / 2, .7, .16, '#1d2226', '#e9d8a6');
  // stairs (a real door) and the lift if the building is tall enough to have one
  // seating, plants, lights, notices
  placeProp('sofa1', x1 - 1.2, 0, oz - 1.5, -Math.PI / 2, .9); solid(x1 - 1.7, 0, oz - 2.6, x1 - .4, .7, oz - .4, { cover: true });
  placeProp('plant3', x1 - .8, 0, z0 + .9, 0); placeProp('plant3', x0 + .8, 0, z1 - .9, 0);
  placeProp('frame', x1 - .17, 1.7, oz - 1.5, -Math.PI / 2); placeProp('clock', x0 + .2, 2.5, oz + 2.4, Math.PI / 2);
  for (const lx of [ox - 3.5, ox + 3.5]) { if (ASSETS.props.pendant) placeProp('pendant', lx, 3.2 - ASSETS.props.pendant.size.y, oz, 0); LIGHTPTS.push([lx, oz]); }
  sbox(x1 - .17, 1.2, oz + 2.4, .03, .9, 1.2, MAT.cork || MAT.wood, false); for (let i = 0; i < 5; i++) sbox(x1 - .19, 1.3 + Math.random() * .6, oz + 1.95 + Math.random() * .9, .01, .22, .17, MAT.white, false);
  sign("RESIDENTS' NOTICES", x1 - .19, 2.25, oz + 2.4, -Math.PI / 2, 1.2, .14, '#1d2226', '#f1efe6');
  placeProp('ext', x0 + .3, 0, z1 - .5, Math.PI / 2); placeProp('pullstation', x0 + .2, 1.2, z1 - 1.2, Math.PI / 2);
  if (T.h > 60) { sbox(ox - 3.5, 0, oz + 1.5, 2.2, 1.05, .7, I.kwood, { cover: true }); sbox(ox - 3.5, 1.05, oz + 1.5, 2.3, .05, .8, I.counter, false); const dm = spawnActor({ look: 'guard', name: 'Doorman', team: 'civ', role: 'civ', x: ox - 3.5, z: oz + 2.3, h: Math.PI, hp: 60, pose: 'cross' }); dm.home = [dm.x, dm.z, dm.h]; rec.actors.push(dm); addInteract(ox - 3.5, 1.3, oz + 1.1, '', () => leaseDesk(T, 'Doorman'), { r: 2.2, dyn: () => 'Talk to the doorman', follow: dm }); }
  else { const su = spawnActor({ look: 'civilian', name: 'Building super', team: 'civ', role: 'civ', x: ox + 3.2, z: oz + 1.2, h: Math.PI, hp: 60, app: { fem: Math.random() < .3 } }); su.home = [su.x, su.z, su.h]; rec.actors.push(su); su.talkFn = () => leaseDesk(T, 'Super'); addInteract(ox + 3.2, 1.3, oz + .4, '', () => leaseDesk(T, 'Super'), { r: 1.8, dyn: () => 'Talk to the super', follow: su }); }
  for (let i = 0; i < (Math.random() * 2 | 0); i++) { const a = spawnActor({ look: 'civilian', name: 'Resident', team: 'civ', role: 'civ', x: ox + rand(-4, 4), z: oz + rand(-3, 2), h: rand(0, TAU), hp: 60, app: { fem: Math.random() < .5 } }); a.home = [a.x, a.z, a.h]; rec.actors.push(a); }
}
// ---------- office buildings: lobby ----------
function directoryTex(T) {
  return ctex(512, 640, (x, w, h) => { x.fillStyle = '#16181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9d8a6'; x.font = '700 40px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText('DIRECTORY', w / 2, 56);
    x.font = '500 24px Barlow, Arial'; x.textAlign = 'left'; const firms = [T.short].concat(OFFICE_NAMES.filter(n => n !== T.short).slice(0, 7)); let f = T.floors;
    firms.forEach((n, i) => { const a = Math.max(1, f - Math.max(1, Math.round(T.floors / 8)) + 1); x.fillStyle = i ? '#cfd3d6' : '#f2c230'; x.fillText(`${a === f ? f : a + '–' + f}`, 30, 110 + i * 62); x.fillText(n, 130, 110 + i * 62); f = a - 1; }); });
}
function buildOfficeLobby(T, rec) {
  const ox = INTERIOR.ox, oz = INTERIOR.oz, W = 24, Dp = 16, x0 = ox - W / 2, x1 = ox + W / 2, z0 = oz - Dp / 2, z1 = oz + Dp / 2, I = IM, D = doorMats();
  sbox(ox, -.1, oz, W, .1, Dp, I.marble, false, 3); sbox(ox, 3.6, oz, W, .2, Dp, MAT.ceil, false, 1.2);
  wall('x', z0, x0, x1, [{ c: ox, w: 1.1, h: H }], I.wall); wall('x', z1, x0, x1, [{ c: ox - 7.5, w: 4.4, h: H }, { c: ox + 7.5, w: 4.4, h: H }], I.wall); wall('z', x0, z0, z1, [{ c: z1 - 3, w: 3.0, h: H }], I.wall); wallSeg(x1, z0, x1, z1, I.wall, 0, 3.8, true, .3);
  streetDoor(ox, z0, 0, 1, 'glass'); for (const e of [-1, 1]) windowView(ox + e * 6.5, 1.75, z0 + .17, 0, 10, 3.0, null).material.color.setHex(0x8796a4);
  lightsAt(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 4, 3.6);
  liftBank(ox - 7.5, z1, 0, -1, 2, rec, { wallH: 3.7 }); liftBank(ox + 7.5, z1, 0, -1, 2, rec, { wallH: 3.7 }); stairwell(x0, z1 - 3, 1, 0, rec, 3.7);
  // branding: the company name in gold letters on a dark feature wall behind reception
  sbox(ox, 0, z1 - .2, 9, 3.6, .1, I.kwood, false); sign(T.short.toUpperCase(), ox, 2.9, z1 - .27, Math.PI, 7, .6, '#2a2016', '#e9c46a');
  sbox(ox, 0, oz + 3.2, 5, 1.1, .8, I.kwood, { cover: true }); sbox(ox, 1.1, oz + 3.2, 5.2, .06, .9, I.granite || MAT.granite, false); monitorAt(ox - 1, 1.16, oz + 3.4, Math.PI); monitorAt(ox + 1.2, 1.16, oz + 3.4, Math.PI);
  const rc = spawnActor({ look: 'reception', name: 'Receptionist', team: 'civ', role: 'civ', x: ox - 1, z: oz + 4.1, h: Math.PI, hp: 60, sit: true, pose: 'type' }); rc.home = [rc.x, rc.z, rc.h]; rec.actors.push(rc);
  const gd = spawnActor({ look: 'guard', name: 'Building security', team: 'civ', role: 'civ', x: ox + 1.3, z: oz + 4.1, h: Math.PI, hp: 80, pose: 'cross' }); gd.home = [gd.x, gd.z, gd.h]; rec.actors.push(gd);
  addInteract(ox, 1.3, oz + 2.5, 'Reception', () => dlg('Reception', pick([`Hi! Welcome to ${T.short} — you here for a meeting?`, 'Hey, who are you here to see?', 'Morning! You got an appointment, or are you here about the job?', 'You need a visitor pass? Who\'s it for?', 'Sorry, are you a delivery? Packages go on the cart.']), [
    ['"I\'m here for a meeting."', () => dlg('Reception', pick(['Ight, sign in here. Take the lifts up — floor two, they\'ll meet you.', 'Sure, grab a pass. Lifts are through the barriers.']), [['Thanks.', closeUI]])],
    ['"Is there any office space for rent?"', () => dlg('Reception', pick(['We\'ve got a suite on the top floor. Leasing office is open nine to five — I can take your number?', 'Everything\'s leased right now, sorry. Try the tower on Grand Ave.']), [['Thanks.', closeUI]])],
    ['Just dropping something off.', closeUI], ['Never mind.', closeUI]]), { r: 2.6, dyn: () => 'Talk to reception' });
  // security barriers (speed gates) between the lobby and the lifts
  for (let i = -2; i <= 2; i++) { const gx = ox + i * 1.1; sbox(gx, 0, oz - .4, .2, 1.0, 1.4, IM.steel, true); sbox(gx, 1.0, oz - .4, .22, .03, 1.42, MAT.black, false); sbox(gx + .1, .45, oz - .4, .005, .1, .06, MAT.greenLed || MAT.glow, false); if (i < 2) sbox(gx + .55, .35, oz - .4, .7, .6, .012, MAT.glass, false); }
  // the directory board and lifts
  plane(directoryTex(T), x1 - .2, 2.1, oz + 4, -Math.PI / 2, 1.6, 2).material.toneMapped = false;
  for (const sx of [-1, 1]) { const gx = ox + sx * 8; placeProp('armchair', gx - .9, 0, oz - 4, sx > 0 ? -Math.PI / 2 : Math.PI / 2); placeProp('armchair', gx + .9, 0, oz - 4, sx > 0 ? -Math.PI / 2 : Math.PI / 2); placeProp('ctable', gx, 0, oz - 4, 0, .8); placeProp('plant3', ox + sx * 11, 0, z0 + 1.2, 0); placeProp('plant3', ox + sx * 11, 0, z1 - 1.2, 0); }
  placeProp('cam', x1 - .3, 3.3, z0 + .4, -Math.PI * .75); placeProp('ext', x0 + .3, 0, oz, Math.PI / 2);
  for (let i = 0; i < 1 + (Math.random() * 3 | 0); i++) { const a = spawnActor({ look: Math.random() < .5 ? 'manager' : 'civilian', name: 'Office worker', team: 'civ', role: 'civ', x: ox + rand(-8, 8), z: oz + rand(-6, -1), h: rand(0, TAU), hp: 60, app: { fem: Math.random() < .5 } }); a.home = [a.x, a.z, a.h]; rec.actors.push(a); }
}
// ---------- office floors: open plan, a meeting room, a locked manager's office, a kitchen ----------
function buildOfficeFloor(T, f, rec) {
  const ox = INTERIOR.ox, oz = INTERIOR.oz, L = 54, Dp = 22, x0 = ox - L / 2, x1 = ox + L / 2, z0 = oz - Dp / 2, z1 = oz + Dp / 2, I = IM, D = doorMats();
  const fk = `${T.i}-${f}-office`, st = ROOMSTATE[fk] || (ROOMSTATE[fk] = { broken: false, searched: {}, at: 0 });
  sbox(ox, -.1, oz, L, .1, Dp, I.carpet, false, 2); sbox(ox, 3, oz, L, .12, Dp, MAT.ceil, false, 1.2);
  wall('x', z0, x0, x1, [{ c: ox, w: 4.4, h: H }], I.wall); wallSeg(x0, z1, x1, z1, I.wall, 0, 3.1, true, .3); wallSeg(x0, z0, x0, z1, I.wall, 0, 3.1, true, .3); wall('z', x1, z0, z1, [{ c: oz - 7, w: 3.0, h: H }], I.wall);
  for (let x = x0 + 4; x < x1 - 3; x += 6) windowView(x, 1.65, z1 - .17, Math.PI, 5.2, 2.1, null);
  lightsAt(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 4.5, 3);
  // core: lifts and stairs on the south wall
  liftBank(ox, z0, 0, 1, 2, rec, { wallH: 3.1 }); sign(`${T.short.toUpperCase()} · FLOOR ${f}`, ox + 3.6, 2.4, z0 + .2, 0, 2.6, .26, '#16181b', '#e9d8a6');
  stairwell(x1, oz - 7, -1, 0, rec, 3.1);
  // open-plan desks in pods of four, with real office chairs, monitors, and clutter
  let desks = 0;
  for (let px = x0 + 5; px < ox + 8; px += 4.6) for (const pz of [oz - 4.2, oz + 3]) {
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const dx = px + e * .8, dz = pz + s * .45; desk(dx, dz, 1.4, .75, false); monitorAt(dx, .79, dz - s * .2, s > 0 ? Math.PI : 0);
      placeProp('armchair', dx, 0, dz + s * .85, s > 0 ? Math.PI : 0, .9);
      const r = Math.random(); if (r < .25) placeProp('laptop', dx + .35, .79, dz + s * .05, s > 0 ? Math.PI : 0); else if (r < .5) placeProp('notepads', dx - .4, .79, dz, rand(0, TAU)); else if (r < .65) placeProp('stapler', dx + .45, .79, dz, rand(0, TAU)); else if (r < .8) placeProp('stationery', dx - .45, .79, dz, rand(0, TAU));
      if (Math.random() < .35) { const a = spawnActor({ look: Math.random() < .3 ? 'manager' : 'civilian', name: 'Office worker', team: 'civ', role: 'civ', x: dx, z: dz + s * .85, h: s > 0 ? Math.PI : 0, hp: 60, sit: true, pose: 'type', app: { fem: Math.random() < .5 } }); a.home = [a.x, a.z, a.h]; rec.actors.push(a); }
      const k = desks++; if (k % 3 === 0) addInteract(dx, .9, dz, 'Search the desk drawers', () => searchSpot2(st, 10 + k, Math.random() < .3 ? 'minor' : 'none', 'desk'), { r: 1.4, cond: () => !st.searched[10 + k] });
    }
    sbox(px, 0, pz, .04, 1.25, 1.9, I.fabric, true); // fabric screen between the pairs
  }
  // kitchen / break area at the west end
  kitchenRun(x0 + .4, x0 + 5.2, z1 - .2, Math.PI, I, { sink: .8 });
  placeProp('microwave', x0 + 2.2, .9, z1 - .5, Math.PI); placeProp('kettle', x0 + 3.2, .9, z1 - .5, Math.PI); placeProp('coffeecart', x0 + 6.4, 0, z1 - .7, Math.PI); fridge(x0 + .6, z1 - 2.3, Math.PI / 2);
  for (const [cx, cz] of [[x0 + 3, z1 - 3.2], [x0 + 3, z1 - 5.6]]) { placeProp('cafetable', cx, 0, cz, 0); placeProp('cafechair', cx - .7, 0, cz, Math.PI / 2); placeProp('cafechair', cx + .7, 0, cz, -Math.PI / 2); }
  // water cooler (drink for a little health)
  sbox(x0 + .5, 0, oz + .5, .32, 1.0, .32, MAT.white, true); sgeo(new THREE.CylinderGeometry(.14, .14, .42, 16), lam(0x9ed3ef, { roughness: .05, transparent: true, opacity: .55 }), x0 + .5, 1.22, oz + .5);
  addInteract(x0 + .5, 1.1, oz + .5, 'Water cooler — have a drink', () => { P.hp = Math.min(100, P.hp + 2); AU.tone(500, .08, 'sine', .04); toast('Cold water. +2 health.', 1.5); }, { r: 1.6 });
  // printer and filing
  sbox(x0 + .6, 0, oz - 3, .7, 1.0, .6, MAT.offwhite || MAT.white, true); sbox(x0 + .6, 1.0, oz - 3, .62, .12, .5, MAT.dark, false);
  addInteract(x0 + .6, 1.1, oz - 3, 'Printer', () => toast(pick(['PC LOAD LETTER. Of course.', 'Paper jam in tray 2.', 'It prints a test page and immediately jams.']), 2), { r: 1.6 });
  for (let i = 0; i < 3; i++) placeProp('drawers', x0 + .45, 0, oz - 5.2 - i * .9, Math.PI / 2, propFit('drawers', .8, 0, 0));
  // glass meeting room and the manager's office along the east end
  const mx0 = x1 - 15, mx1 = x1 - 3;
  wall('z', mx0, oz + 1.5, z1, [{ c: oz + 3.2, w: 1.0, door: { style: 'glass', wallH: 3 } }], MAT.glass); wall('x', oz + 1.5, mx0, mx1, [], MAT.glass);
  wall('z', mx1, oz + 1.5, z1, [], MAT.glass);
  sbox((mx0 + mx1) / 2, .72, oz + 6.2, 6, .06, 2, I.kwood, false); for (const e of [-2.6, 2.6]) sbox((mx0 + mx1) / 2 + e, 0, oz + 6.2, .1, .72, 1.6, MAT.dark, true);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) placeProp('cafechair', (mx0 + mx1) / 2 - 2.4 + i * 1.2, 0, oz + 6.2 + s * 1.35, s > 0 ? Math.PI : 0);
  placeProp('projector', mx1 - .3, 0, oz + 6.2, -Math.PI / 2);
  const mgrLocked = !st.broken;
  wall('z', mx0, z0, oz - 1.5, [{ c: oz - 3, w: 1.0, door: { style: 'panel', mat: 'wood', locked: mgrLocked, lockable: true, name: 'Manager', wallH: 3 } }], I.wall);
  wall('x', oz - 1.5, mx0, mx1, [], I.wall); wall('z', mx1, z0, oz - 1.5, [], I.wall);
  const md = DOORS[DOORS.length - 1]; if (md && md.lockable) { md.room = { key: fk, st, num: 'manager', mine: false, T, f, k: -1, office: true }; if (st.broken) md.locked = false;
    addInteract(mx0 - .6, 1.2, oz - 3, '', () => roomDoorMenu(md), { r: 1.8, dyn: () => md.locked ? 'Manager\'s office — locked' : 'Manager\'s office', cond: () => md.locked }); }
  sign(`${pick(['R. Delacroix', 'M. Okafor', 'J. Whitcombe', 'S. Varga', 'L. Brennan'])} — Regional Manager`, mx0 - .2, 2.2, oz - 3, -Math.PI / 2, 1.3, .18, '#16181b', '#e9d8a6');
  desk((mx0 + mx1) / 2, oz - 6, 1.9, .9, false); monitorAt((mx0 + mx1) / 2, .79, oz - 6.25, Math.PI); placeProp('armchair', (mx0 + mx1) / 2, 0, oz - 7, 0); placeProp('lamp2', (mx0 + mx1) / 2 + .7, .79, oz - 6.1, Math.PI);
  placeProp('shelfB', mx1 - .5, 0, oz - 6, -Math.PI / 2, propFit('shelfB', 0, 2, 0)[1]); placeProp('plant3', mx0 + .6, 0, z0 + .7, 0); placeProp('frameF', mx1 - .17, 1.7, oz - 3.2, -Math.PI / 2);
  sbox(mx1 - .6, 0, z0 + .7, .6, .7, .55, MAT.dsteel, true); sbox(mx1 - .6, .3, z0 + .99, .12, .12, .02, MAT.chrome, false);
  addInteract(mx1 - .6, .9, z0 + .7, 'Crack the office safe', () => searchSpot2(st, 2, 'safe', 'safe'), { r: 1.6, cond: () => !st.searched[2] });
  addInteract((mx0 + mx1) / 2, .95, oz - 6, 'Search the manager\'s desk', () => searchSpot2(st, 3, 'good', 'desk'), { r: 1.6, cond: () => !st.searched[3] });
  placeProp('clock', x0 + .2, 2.4, oz + 3, Math.PI / 2); placeProp('ext', x1 - .3, 0, oz + 1, -Math.PI / 2); placeProp('pullstation', x1 - .2, 1.2, oz + .2, -Math.PI / 2);
  if (Math.random() < .3) placeProp('wetsign', ox + rand(-6, 6), 0, oz + rand(-1, 1), rand(0, TAU));
  // after hours security sweeps the floor if you're wanted
  if (WANTED.hot && WANTED.stars >= 3 && Math.random() < .5) later(rand(20, 50), () => { if (!INTERIOR.on || INTERIOR.floor !== f) return; const k = depotTakeCar(WANTED.stars >= 5, 3, 'station'); if (!k) return; const crew = spawnPolice(ox, z0 + 1.5, 3, WANTED.stars >= 5); crew.forEach(o => { o.role = 'hunt'; o.depot = k; o.lastSeen = [ox, oz]; o.lastSeenT = G.time; }); rec.actors.push(...crew); say('Police', 'Lift\'s open — sweep the floor!', false, 3); });
}
// ---------- a flat: entry, hall, bathroom, bedroom, open kitchen and living room ----------
// u runs along the corridor (rx0 → rx1), v from the corridor wall (0) to the window wall (rd)
function furnishFlat(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, num, f, T, v0) {
  const I = IM, D = doorMats(), r = seeded(DISTRICTS.interior.seed * 13 + num), v = v0, rd = Math.abs(backZ - wallZ);
  const X = u => rx0 + u, Z = w => wallZ + side * w, uW = -.5, uE = rx1 - rx0 + .5;
  const box = (u0, u1, w0, w1, y, h, m, so) => sbox(X((u0 + u1) / 2), y, Z((w0 + w1) / 2), Math.abs(u1 - u0), h, Math.abs(w1 - w0), m, so || false, 1);
  const face = (du, dw) => Math.atan2(du, dw * side); // model +z toward (du, dw) in unit space
  const old = T.h < 40 && v.decor % 2 === 0, wm = [I.wall, I.wall2, I.wall3, I.wall4][v.decor];
  // floors: wood throughout, tile in the kitchen and bathroom
  box(uW, uE, .15, rd - .15, .0, .012, v.decor > 1 ? I.parq : I.lam);
  box(4.6, uE, .15, 3.0, .012, .006, I.ktile); box(uW, 2.6, 2.0, 4.8, .012, .006, I.tileF);
  // partitions with real doors
  const bathDoorW = Z(3.4), bedDoorU = X(3.6);
  wall('x', Z(2.0), X(uW), X(2.6), [], wm);
  wall('z', X(2.6), Math.min(Z(2.0), Z(4.8)), Math.max(Z(2.0), Z(4.8)), [{ c: bathDoorW, w: .8, door: { style: 'panel', mat: 'white', wallT: .3, wallH: 3, h: 2.05 } }], wm);
  wall('x', Z(4.8), X(uW), X(4.6), [{ c: bedDoorU, w: .85, door: { style: 'panel', mat: 'white', wallT: .3, wallH: 3, h: 2.05 } }], wm);
  wall('z', X(4.6), Math.min(Z(4.8), Z(rd)), Math.max(Z(4.8), Z(rd)), [], wm);
  // ---- bathroom ----
  for (const [a, b, c, d] of [[uW + .02, 2.6 - .17, 2.0 + .16, 2.0 + .17], [uW + .02, 2.6 - .17, 4.8 - .17, 4.8 - .16], [uW + .02, uW + .03, 2.0 + .16, 4.8 - .16]]) box(a, b, c, d, 0, 2.1, I.tileW);
  bathtub(X(uW + .42), Z(3.05), face(0, 1), 1.65); toilet(X(1.35), Z(4.8 - .48), face(0, -1)); vanity(X(1.55), Z(2.0 + .42), face(0, 1), .75);
  if (ASSETS.props.plunger) placeProp('plunger', X(1.85), 0, Z(4.8 - .25), 0); placeProp('cleaner', X(2.3), 0, Z(4.6), 0); if (r() < .5) placeProp('duck', X(uW + .7), .56, Z(2.4), face(1, 0)); placeProp('basket', X(2.3), 0, Z(2.35), 0);
  box(uW + .03, uW + .06, 3.9, 4.6, 1.2, .5, I.towel); box(2.4, 2.43, 2.3, 2.8, 1.1, .6, I.towel2); LIGHTPTS.push([X(1.1), Z(3.4)]);
  // ---- bedroom ----
  const bu = uW + 1.15, bw = 6.55; // bed along u, headboard on the west wall
  solid(Math.min(X(uW), X(uW + 2.3)), 0, Math.min(Z(bw - 1), Z(bw + 1)), Math.max(X(uW), X(uW + 2.3)), .6, Math.max(Z(bw - 1), Z(bw + 1)), { cover: true });
  if (!(v.decor === 3 && placeProp('bedG', X(bu), 0, Z(bw), face(1, 0), propFit('bedG', 0, 0, 2.3)))) {
    box(uW, uW + 2.2, bw - 1, bw + 1, 0, .3, MAT.dark); box(uW + .02, uW + 2.18, bw - .98, bw + .98, .3, .26, MAT.white); box(uW + .6, uW + 2.2, bw - 1.01, bw + 1.01, .56, .08, pick([MAT.offwhite || MAT.white, I.curtain2, I.fabric]));
    box(uW + .01, uW + .14, bw - 1.1, bw + 1.1, 0, 1.25, pick([I.kwood, MAT.dark, I.fabric])); placeProp('pillows', X(uW + .5), .56, Z(bw), face(1, 0), .85);
  }
  for (const e of [-1, 1]) { const nk = v.decor % 2 ? 'nightstand' : 'nstand2', nu = uW + .3, nw = bw + e * 1.35; placeProp(nk, X(nu), 0, Z(nw), face(1, 0), propFit(nk, .5, 0, 0)); }
  placeProp('alarm', X(uW + .3), .58, Z(bw - 1.35), face(1, 0)); placeProp('lamp2', X(uW + .3), .58, Z(bw + 1.35), face(1, 0));
  const wk = 'wardrobeG'; placeProp(wk, X(4.3), 0, Z(rd - 1.0), face(-1, 0), Math.min(1.3, propFit(wk, 0, 2.0, 0)[1])); solid(Math.min(X(3.9), X(4.6)), 0, Math.min(Z(rd - 1.6), Z(rd - .4)), Math.max(X(3.9), X(4.6)), 1.6, Math.max(Z(rd - 1.6), Z(rd - .4)), { cover: true });
  windowView(X(1.8), 1.6, Z(rd) - side * .17, side < 0 ? 0 : Math.PI, 2.2, 1.5, I.curtain);
  placeProp('frameF', X(4.6) - .17, 1.6, Z(6.2), -Math.PI / 2 * 1, .9); box(uW + 2.4, 3.9, 5.4, 7.6, .02, .01, I.rug);
  if (ASSETS.props.pendant) placeProp('pendant', X(1.8), 3 - ASSETS.props.pendant.size.y, Z(6.4), 0); LIGHTPTS.push([X(1.8), Z(6.4)]);
  // ---- kitchen: units along the corridor wall, fridge at the end ----
  kitchenRun(X(4.9), X(uE - 1.0), Z(.15), face(0, 1), I, { sink: 1.1, hood: -.9 });
  fridge(X(uE - .5), Z(.55), face(0, 1));
  const kry = face(0, 1), [stx, stz] = rot(X((4.9 + uE - 1.0) / 2), Z(.15), kry, -.9, .32); placeProp('stove', stx, 0, stz, kry, propFit('stove', .6, 0, 0)); placeProp('microwave', X(uE - 1.5), .9, Z(.4), kry);
  placeProp('kettle', X(5.3), .9, Z(.45), face(0, 1)); placeProp('board', X(6.2), .9, Z(.5), face(0, 1)); if (r() < .6) placeProp('pot', stx, .9, stz, 0); if (r() < .5) placeProp('wine', X(uE - 2.2), .9, Z(.45), 0);
  // dining table and chairs
  placeProp('dtable', X(7.4), 0, Z(3.4), face(1, 0), propFit('dtable', 1.4, 0, 0)); solid(X(7.4) - .75, 0, Z(3.4) - .5, X(7.4) + .75, .75, Z(3.4) + .5, { cover: true });
  for (const [du, dw, a] of [[-.95, 0, 1], [.95, 0, -1]]) placeProp('cafechair', X(7.4 + du), 0, Z(3.4 + dw), face(a, 0));
  LIGHTPTS.push([X(7.2), Z(2)]);
  // ---- living room ----
  const sk = ['sofa', 'sofa1', 'sofa3', 'sofa'][v.decor]; placeProp(sk, X(5.05), 0, Z(6.5), face(1, 0), sk === 'sofa' ? .9 : 1); solid(Math.min(X(4.65), X(5.5)), 0, Math.min(Z(5.5), Z(7.5)), Math.max(X(4.65), X(5.5)), .7, Math.max(Z(5.5), Z(7.5)), { cover: true });
  placeProp('ctable', X(6.6), 0, Z(6.5), face(1, 0), .8); box(5.6, uE - .5, 5.2, 7.8, .02, .01, I.rug);
  const tvU = uE - .3; if (old && ASSETS.props.crt) { placeProp('cabinetP', X(tvU), 0, Z(6.5), face(-1, 0), propFit('cabinetP', 0, .85, 0)[1]); placeProp('crt', X(tvU - .05), .85, Z(6.5), face(-1, 0), .9); }
  else if (placeProp('sideboard', X(tvU), 0, Z(6.5), face(-1, 0), propFit('sideboard', 1.6, 0, 0))) { const top = ASSETS.props.sideboard.size.y * propFit('sideboard', 1.6, 0, 0)[1]; box(uE - .38, uE - .3, 5.95, 7.05, top + .05, .62, MAT.black); box(uE - .385, uE - .375, 6.0, 7.0, top + .1, .54, I.black); }
  if (r() < .5) { placeProp('console', X(tvU - .05), .02, Z(7.6), face(-1, 0)); addInteract(X(tvU - .1), .4, Z(7.6), 'Take the games console', () => { if (st.searched[7]) return; st.searched[7] = true; INV.add({ t: 'loot', name: 'Games console', value: 160, wt: 3.2 }); toast('Games console — the pawn shop will take it.', 2.5); witnessCrime(2, 'burglary', 12); }, { r: 1.5, cond: () => !st.searched[7] }); }
  placeProp(v.decor > 1 ? 'armchair2' : 'lounge', X(7.6), 0, Z(rd - .8), face(0, -1));
  placeProp('shelfB', X(uE - .35), 0, Z(rd - 1.0), face(-1, 0), propFit('shelfB', 0, 1.9, 0)[1]); placeProp('vase', X(uE - .35), 1.15, Z(rd - 1.0), 0); placeProp('plant3', X(5.0), 0, Z(rd - .6), 0, .8);
  windowView(X(7.4), 1.6, Z(rd) - side * .17, side < 0 ? 0 : Math.PI, 3.2, 1.7, pick([I.curtain, I.curtain2]));
  placeProp('frameF', X(4.6) + .17, 1.6, Z(6.5), Math.PI / 2, .9);
  if (ASSETS.props.pendant) placeProp('pendant', X(6.8), 3 - ASSETS.props.pendant.size.y, Z(6.4), 0); LIGHTPTS.push([X(6.8), Z(6.4)]);
  // ---- hall ----
  placeProp('frame', X(uW) + .17, 1.5, Z(1.0), Math.PI / 2, .7); if (r() < .6) placeProp('basket', X(2.2), 0, Z(.5), 0, .8);
  // loot: nightstand, wardrobe, kitchen drawer, bathroom cabinet
  const loot = mine ? 'none' : v.loot;
  addInteract(X(uW + .3), .7, Z(bw + 1.35), 'Search the nightstand', () => searchSpot2(st, 0, loot, 'nightstand'), { r: 1.6, cond: () => !st.searched[0] });
  addInteract(X(4.2), 1.1, Z(rd - 1.0), 'Search the wardrobe', () => searchSpot2(st, 1, Math.random() < .4 ? 'minor' : 'none', 'wardrobe'), { r: 1.7, cond: () => !st.searched[1] });
  addInteract(X(5.6), .8, Z(.6), 'Search the kitchen drawers', () => searchSpot2(st, 4, Math.random() < .5 ? 'minor' : 'none', 'kitchen drawers'), { r: 1.6, cond: () => !st.searched[4] });
  addInteract(X(1.55), 1.4, Z(2.3), 'Open the bathroom cabinet', () => { if (st.searched[5]) return; st.searched[5] = true; if (Math.random() < .5) { G.ifak = (G.ifak || 0) + 1; toast('Bandages and painkillers — +1 trauma kit.', 2.5); } else toast('Toothpaste, a razor, somebody else\'s prescription.', 2.5); }, { r: 1.4, cond: () => !st.searched[5] });
  if (v.loot === 'good' && !mine) { box(3.95, 4.35, rd - 2.0, rd - 1.7, 1.0, .35, MAT.dsteel); addInteract(X(4.15), 1.2, Z(rd - 1.85), 'Crack the safe in the wardrobe', () => searchSpot2(st, 2, 'safe', 'safe'), { r: 1.6, cond: () => !st.searched[2] }); }
  return { bedU: bu, bedW: bw };
}
// ceiling light panels at a given ceiling height (the lab helper assumes the lab's 3.6 m ceilings)
function lightsAt(x0, z0, x1, z1, step, y) {
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) { sbox(x, y - .045, z, 1.24, .045, .64, MAT.frame, false); sbox(x, y - .05, z, 1.18, .01, .58, MAT.light, false); LIGHTPTS.push([x, z]); }
  for (let x = x0 + step; x < x1 - 1; x += step * 2) for (let z = z0 + step; z < z1 - 1; z += step * 2) { sgeo(new THREE.CylinderGeometry(.07, .07, .04, 12), MAT.white, x, y - .03, z); sgeo(new THREE.SphereGeometry(.01, 6, 4), MAT.redglow, x + .03, y - .055, z); }
}

// ======================================================================
//  Lock picking and kicking doors in: first-person animations
// ======================================================================
let LPICK = null, KLEG = null;
function buildPickVM() {
  const g = new THREE.Group(), glove = 0x1c1c1e, sleeve = (OUTFITS[P.outfit || 'uniform'] || {}).sleeve || 0x1f2a44, steel = 0xb9bec4;
  const hand = (sd) => { const K = new Kit(); K.add('base', rbox(.075, .03, .09, .012), glove, 0, 0, 0); for (let i = 0; i < 4; i++) K.add('base', limbGeo(.0095, .009, .05, 6), glove, -.028 + i * .019, -.004, -.045, -1.0 - i * .12, 0, 0); K.add('base', limbGeo(.011, .01, .05, 6), glove, sd * .04, .012, -.02, -1.3, 0, sd * -.6);
    K.seg('base', glove, [0, 0, .04], [0, -.02, .09], .032, .034, 10); K.seg('base', sleeve, [0, -.02, .09], [sd * .05, -.12, .42], .042, .055, 12); const h = new THREE.Group(); K.build(h); return h; };
  const L = hand(1), R = hand(-1); L.position.set(-.07, -.05, 0); R.position.set(.07, -.04, 0); g.add(L, R);
  // tension wrench in the left hand: a flat L of spring steel
  const W = new THREE.Group(); { const K = new Kit(); K.add('base', new THREE.BoxGeometry(.004, .07, .0015), steel, 0, .035, 0); K.add('base', new THREE.BoxGeometry(.004, .0015, .018), steel, 0, .07, -.009); K.build(W); } W.position.set(-.03, -.01, -.07); W.rotation.set(-1.25, 0, -.25); L.add(W);
  // hook pick in the right hand: rubber grip, long shaft, hook tip
  const PK = new THREE.Group(); { const K = new Kit(); K.add('base', new THREE.BoxGeometry(.012, .006, .06), 0x262626, 0, 0, .02); K.add('base', new THREE.BoxGeometry(.003, .0012, .1), steel, 0, 0, -.06); K.add('base', new THREE.BoxGeometry(.003, .008, .0012), steel, 0, .004, -.11); K.build(PK); } PK.position.set(.0, .0, -.075); PK.rotation.set(.1, .05, 0); R.add(PK);
  g.userData = { L, R, W, PK }; g.scale.setScalar(VMS); g.visible = false; vmScene.add(g); LPICK = g;
}
function buildKickVM() {
  // a front kick seen from the kicker's eyes: the shin comes up from below and drives forward, toes up, sole flat into the door
  const g = new THREE.Group(), trouser = (OUTFITS[P.outfit || 'uniform'] || {}).leg || 0x23272d, K = new Kit(), boot = 0x1a1714;
  K.seg('base', trouser, [0, 0, .5], [0, 0, -.3], .078, .062, 12); // shin, knee end toward the camera
  K.add('base', rbox(.12, .13, .12, .03), boot, 0, .0, -.33); // ankle
  K.add('base', rbox(.115, .3, .11, .03), boot, 0, .1, -.4); // foot, toes pointing up
  K.add('base', rbox(.13, .32, .025, .008), 0x0c0c0c, 0, .1, -.462); // sole
  for (let i = 0; i < 5; i++) K.add('base', new THREE.BoxGeometry(.075, .006, .004), 0x3a3530, 0, .03 + i * .035, -.343); // laces
  K.add('base', rbox(.125, .05, .1, .02), 0x2a2420, 0, .27, -.41); // toe cap
  K.build(g); g.scale.setScalar(VMS); g.visible = false; vmScene.add(g); KLEG = g;
}
function doorHandle(d) { const off = d.w / 2 - .08; return d.axis === 'x' ? { x: d.x + off, y: 1.0, z: d.z } : { x: d.x, y: 1.0, z: d.z + off }; }
function lookToward(p, dt, k) { const ty = Math.atan2(-(p.x - P.x), -(p.z - P.z)); P.yaw += angWrap(ty - P.yaw) * Math.min(1, dt * (k || 6)); const eye = (P.y || 0) + lerp(1.65, 1.05, P.crouch), hd = Math.hypot(p.x - P.x, p.z - P.z); P.pitch = lerp(P.pitch, Math.atan2(p.y - eye, hd), Math.min(1, dt * (k || 6))); }
function startLockpick(d) {
  if (G.doorPick || G.kickDoor) return; if (!LPICK) buildPickVM();
  const pins = []; for (let i = 0; i < 5; i++) pins.push(rand(.9, 5.3)); pins.sort((a, b) => a - b);
  G.doorPick = { d, t: 0, dur: typeof hasTool === 'function' && hasTool('lockpicks') ? 3 : 6, pins: pins.map(p => p * (typeof hasTool === 'function' && hasTool('lockpicks') ? .5 : 1)), set: 0, hp0: P.hp }; AU.tone(1400, .02, 'square', .02);
}
function lockpickTick(dt) {
  const R = G.doorPick; if (LPICK) LPICK.visible = !!R; if (!R) { P.forceCrouch = !!G.kickDoor && false; return; }
  const d = R.d, hp = doorHandle(d), moved = KEYS.KeyW || KEYS.KeyA || KEYS.KeyS || KEYS.KeyD;
  if (Math.hypot(d.x - P.x, d.z - P.z) > 2.6 || moved || P.hp < R.hp0 - .5 || !P.alive || P.inCar) { G.doorPick = null; P.forceCrouch = false; $('prog').classList.remove('on'); if (P.alive) toast('You stop picking the lock.', 1.5); return; }
  R.t += dt; P.forceCrouch = true; lookToward(hp, dt, 5);
  const t = R.t, inA = Math.min(1, t / .5), outA = t > R.dur - .35 ? (R.dur - t) / .35 : 1, k = Math.max(0, Math.min(inA, outA)), U = LPICK.userData;
  LPICK.position.set(.005, lerp(-.4, -.03, k), lerp(-.2, -.25, k)); LPICK.rotation.set(lerp(-.4, .42, k), 0, 0);
  const rake = t < R.dur - .5 ? Math.sin(t * 17) * .09 + Math.sin(t * 5.3) * .05 : 0;
  U.PK.rotation.set(.1 + rake, .05 + Math.sin(t * 9) * .04, 0); U.PK.position.z = -.075 - Math.abs(Math.sin(t * 3.1)) * .012;
  U.W.rotation.z = -.25 - R.set * .035 - (t > R.dur - .5 ? Math.min(1, (t - (R.dur - .5)) / .25) * .5 : 0);
  U.R.position.y = -.04 + rake * .03;
  while (R.set < R.pins.length && t >= R.pins[R.set]) { R.set++; AU.tone(2600 + R.set * 120, .018, 'square', .045); AU.tone(900, .012, 'triangle', .02, .01); }
  $('prog').classList.add('on'); $('progl').textContent = R.set < 5 ? `Picking the lock — pin ${R.set} of 5 set` : 'Turning the cylinder…'; $('progb').style.width = clamp(t / R.dur, 0, 1) * 100 + '%';
  if (t >= R.dur) { $('prog').classList.remove('on'); G.doorPick = null; P.forceCrouch = false; AU.tone(320, .06, 'square', .08); AU.tone(180, .1, 'square', .06, .07); d.slow = true; breakIn(d, false); }
}
function startKick(d) { if (G.doorPick || G.kickDoor) return; if (!KLEG) buildKickVM(); G.kickDoor = { d, t: 0, n: 0, hit: false }; }
function kickTick(dt) {
  const K = G.kickDoor; if (KLEG) KLEG.visible = !!K; if (!K) return;
  const d = K.d; if (Math.hypot(d.x - P.x, d.z - P.z) > 2.8 || !P.alive || P.inCar) { G.kickDoor = null; return; }
  K.t += dt; const t = K.t, hp = doorHandle(d); lookToward({ x: hp.x, y: .9, z: hp.z }, dt, 8);
  // wind up (0–.28), drive the heel through (.28–.4), hold, pull back (.55–.95)
  let lift, thrust;
  if (t < .28) { const e = t / .28; lift = e; thrust = -e * .3; }
  else if (t < .4) { const e = (t - .28) / .12; lift = 1; thrust = lerp(-.3, 1, e * e); }
  else if (t < .55) { lift = 1; thrust = 1; }
  else { const e = Math.min(1, (t - .55) / .4); lift = 1 - e; thrust = 1 - e * 1.3; }
  const th = Math.max(0, thrust); KLEG.position.set(.05, lerp(-.95, -.42, lift) + th * .14, lerp(-.02, -.12, lift) - th * .38); KLEG.rotation.set(lerp(-1.1, -.55, lift) + th * .5, -.08, .05);
  P.lunge = Math.max(0, thrust) * .12;
  if (!K.hit && t >= .38) {
    K.hit = true; P.kick += .07; AU.tone(62, .22, 'square', .35); AU.tone(130, .08, 'sawtooth', .18); AU.tone(900, .04, 'square', .05);
    const ok = Math.random() < [.4, .7, 1][Math.min(2, K.n)];
    puff(hp.x, 1.1, hp.z, 0xd8cdb8, 6, 1.5);
    if (ok) { d.burst = true; splinter(d); breakIn(d, true); toast(K.n ? 'The frame gives way.' : 'The door bursts open.', 1.8); }
    else { d.open = .035; updateDoorMesh(d); toast(['The door holds. Again.', 'It shudders but holds.'][K.n % 2], 1.5); }
    K.ok = ok;
  }
  if (t >= .95) { if (K.ok || K.n >= 2) { G.kickDoor = null; P.lunge = 0; } else { K.n++; K.t = 0; K.hit = false; } }
}
// splinters, dust and a cracked frame where the lock tore through
function splinter(d) {
  const hp = doorHandle(d); puff(hp.x, 1.0, hp.z, 0x8a6a4a, 16, 4.5); puff(hp.x, 1.2, hp.z, 0xc9b79a, 10, 3); AU.tone(240, .12, 'sawtooth', .12, .02);
  const grp = DIST.built.interior ? DIST.built.interior.group : scene, D = doorMats(), off = d.w / 2 + .02;
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.02, rand(.12, .3), .03), D.wood); m.position.set(d.axis === 'x' ? d.x + off : d.x + rand(-.1, .1), rand(.8, 1.25), d.axis === 'x' ? d.z + rand(-.1, .1) : d.z + off); m.rotation.set(rand(-.5, .5), rand(0, 3), rand(-.6, .6)); grp.add(m); }
}

// ======================================================================
//  Building cores: lifts with sliding doors you ride, stairwells behind the stair doors, walk-through street doors
// ======================================================================
let ELEVS = [], STAIRS = [];
// a bank of n lift cars. (x, z) = centre of the bank's front wall; (nx, nz) = the way the doors face (into the lobby/corridor).
// The cabs sit behind the front wall: brushed-steel walls, a mirror, handrail, lit ceiling, button panel.
function liftBank(x, z, nx, nz, n, rec, o) {
  o = o || {}; const I = IM, D = doorMats(), ax = nz !== 0 ? 'x' : 'z', step = 2.0, depth = 1.75, H_ = 2.3, halfW = (n * step) / 2 + .2;
  const tx = nz !== 0 ? 1 : 0, tz = nx !== 0 ? 1 : 0, at = (u, v) => [x + tx * u - nx * v, z + tz * u - nz * v]; // u along the wall, v behind it (into the shaft)
  const wb = (u0, u1, v0, v1, y, h, m, so) => { const [a, b] = at(u0, v0), [c, d] = at(u1, v1); sbox((a + c) / 2, y, (b + d) / 2, Math.abs(c - a) || .02, h, Math.abs(d - b) || .02, m, so || false, 1); };
  // front wall with openings, stone trim, a lit floor indicator over each door
  let u = -halfW; const wallM = o.wall || I.wall;
  const WH = o.wallH || 3;
  for (let i = 0; i < n; i++) { const cu = (i - (n - 1) / 2) * step; wb(u, cu - .6, -.1, .1, 0, WH, wallM, true); wb(cu - .6, cu + .6, -.1, .1, H_, WH - H_, wallM, true); u = cu + .6;
    wb(cu - .68, cu - .6, -.12, .12, 0, H_ + .06, I.steel); wb(cu + .6, cu + .68, -.12, .12, 0, H_ + .06, I.steel); wb(cu - .68, cu + .68, -.12, .12, H_, .06, I.steel); }
  wb(u, halfW, -.1, .1, 0, WH, wallM, true); wb(-halfW, halfW, .1, depth + .15, 2.65, WH - 2.65, wallM); // shaft box above the cabs
  for (let i = 0; i < n; i++) {
    const cu = (i - (n - 1) / 2) * step, [cx, cz] = at(cu, depth / 2 + .1);
    // the cab
    wb(cu - .95, cu + .95, .1, depth + .1, -.02, .04, MAT.granite || I.granite); wb(cu - .95, cu + .95, .1, depth + .1, 2.6, .05, I.steel);
    wb(cu - 1.0, cu - .95, .1, depth + .1, 0, 2.6, I.steel, true); wb(cu + .95, cu + 1.0, .1, depth + .1, 0, 2.6, I.steel, true); wb(cu - 1.0, cu + 1.0, depth + .1, depth + .15, 0, 2.6, I.steel, true);
    wb(cu - .7, cu + .7, depth + .07, depth + .09, .9, 1.4, I.mirror); wb(cu - .9, cu + .9, depth - .02, depth + .04, .92, .04, I.steel); wb(cu - .4, cu + .4, .5, 1.3, 2.55, .03, MAT.light); LIGHTPTS.push([cx, cz, 2.6]);
    wb(cu + .88, cu + .94, .4, .7, .9, .55, MAT.black); for (let k = 0; k < 8; k++) wb(cu + .87, cu + .875, .45 + (k % 2) * .12, .5 + (k % 2) * .12, 1.0 + Math.floor(k / 2) * .1, .04, MAT.glow);
    // two sliding door leaves (centre-opening), animated
    const leaves = []; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(ax === 'x' ? .6 : .04, H_ - .02, ax === 'x' ? .04 : .6), I.steel); const [lx, lz] = at(cu + s * .3, .02); m.position.set(lx, H_ / 2, lz); scene.add(m); leaves.push({ m, s, x0: lx, z0: lz }); }
    const [bx, bz] = at(cu, 0), col = solid(Math.min(...[at(cu - .6, -.05), at(cu + .6, .1)].map(p => p[0])), 0, Math.min(...[at(cu - .6, -.05), at(cu + .6, .1)].map(p => p[1])), Math.max(...[at(cu - .6, -.05), at(cu + .6, .1)].map(p => p[0])), H_, Math.max(...[at(cu - .6, -.05), at(cu + .6, .1)].map(p => p[1])), {});
    const E = { x: bx, z: bz, nx, nz, tx, tz, cab: [cx, cz], open: 0, target: 0, hold: 0, leaves, col, i };
    ELEVS.push(E);
    const [px, pz] = at(cu + .9, -.12); sbox(px, 1.05, pz, nz !== 0 ? .1 : .03, .2, nz !== 0 ? .03 : .1, I.steel, false); sbox(px, 1.1, pz + (nz || 0) * -.01, nz !== 0 ? .04 : .02, .04, nz !== 0 ? .02 : .04, MAT.glow, false);
    addInteract(px, 1.1, pz, 'Call the lift', () => liftCall(E), { r: 2.2, cond: () => E.open < .5 });
    addInteract(cx, 1.2, cz, 'Lift panel — choose a floor', () => { E.hold = 99; floorMenu(false); }, { r: 1.3 });
    const [sx, sz] = at(cu, -.13); sign(`${INTERIOR.floor || 'G'}`, sx, 2.55, sz, Math.atan2(nx, nz), .3, .2, '#0b0b0b', '#ff8a2a');
  }
}
function liftCall(E) { if (E.target) return; AU.tone(1200, .04, 'sine', .04); later(rand(.8, 2), () => { E.target = 1; E.hold = 7; AU.tone(1568, .25, 'sine', .07); AU.tone(1318, .35, 'sine', .06, .22); }); }
function liftTick(dt) {
  for (const E of ELEVS) {
    const inCab = Math.hypot(P.x - E.cab[0], P.z - E.cab[1]) < 1.1, inDoor = Math.hypot(P.x - E.x, P.z - E.z) < .9;
    if (E.target) { E.hold -= dt; if (inCab && !E.departing) E.hold = Math.max(E.hold, 1); if (E.hold <= 0 && !inDoor) E.target = 0; }
    const prev = E.open; E.open = clamp(E.open + (E.target ? 1.6 : -1.2) * dt, 0, 1); if (E.open !== prev) { for (const L of E.leaves) { const off = L.s * E.open * .58; L.m.position.set(L.x0 + E.tx * off, L.m.position.y, L.z0 + E.tz * off); } E.col.off = E.open > .7; }
  }
}
// ride: doors close, then the next floor loads with you inside the same car; the doors open on arrival
function liftDepart(f, cb) { const E = ELEVS.find(e => Math.hypot(P.x - e.cab[0], P.z - e.cab[1]) < 1.2); if (!E) { cb(); return; } E.departing = true; E.target = 0; E.hold = 0; AU.tone(880, .08, 'sine', .04); setTimeout(cb, 900); }
function liftArrive() { const E = ELEVS[0]; if (!E) return false; placePlayer(E.cab[0], E.cab[1], 0); P.yaw = Math.atan2(-E.nx, -E.nz); E.open = 0; setTimeout(() => { E.target = 1; E.hold = 6; AU.tone(1568, .25, 'sine', .07); }, 700); return true; }
// a stairwell: concrete flights up and down behind a real door, a landing with a floor number
function stairwell(x, z, nx, nz, rec, WH) {
  WH = WH || 3;
  const tx = nz !== 0 ? 1 : 0, tz = nx !== 0 ? 1 : 0, at = (u, v) => [x + tx * u - nx * v, z + tz * u - nz * v], W = 2.8, Dp = 4.2;
  const wb = (u0, u1, v0, v1, y, h, m, so) => { const [a, b] = at(u0, v0), [c, d] = at(u1, v1); sbox((a + c) / 2, y, (b + d) / 2, Math.abs(c - a) || .02, h, Math.abs(d - b) || .02, m, so || false, 1); };
  const conc = MAT.concrete;
  wb(-W / 2 - .1, -.55, -.1, .1, 0, WH, IM.wall, true); wb(.55, W / 2 + .1, -.1, .1, 0, WH, IM.wall, true); wb(-.55, .55, -.1, .1, 2.1, WH - 2.1, IM.wall, true);
  wb(-W / 2 - .1, -W / 2, .1, Dp, 0, WH, conc, true); wb(W / 2, W / 2 + .1, .1, Dp, 0, WH, conc, true); wb(-W / 2 - .1, W / 2 + .1, Dp, Dp + .1, 0, WH, conc, true);
  wb(-W / 2, W / 2, .1, Dp, -.02, .03, conc); wb(-W / 2, W / 2, .1, Dp, WH - .05, .05, conc);
  // a flight up on one side, down on the other, with rails
  for (let k = 0; k < 9; k++) { wb(-W / 2 + .05, -.15, 1.4 + k * .28, 1.4 + k * .28 + .3, k * .18, .18, conc, true); wb(.15, W / 2 - .05, Dp - .3 - k * .28, Dp - k * .28, -k * .18 - .18, .18, conc); }
  wb(-.08, .08, 1.3, Dp, 0, 1.0, MAT.dark || conc, true); wb(-.04, .04, 1.3, Dp, 1.0, .05, MAT.chrome);
  const [lx, lz] = at(0, .8); sbox(lx, 2.9, lz, .6, .06, .3, MAT.light, false); LIGHTPTS.push([lx, lz, 3]);
  const [sx, sz] = at(-.95, .12); sign(`${INTERIOR.floor || 'G'}`, sx, 1.7, sz, Math.atan2(-nx, -nz), .5, .35, '#1d2226', '#f1efe6');
  const [ex, ez] = at(0, -.11); sign('STAIRS', ex, 2.42, ez, Math.atan2(nx, nz), .9, .2, '#12a350', '#fff');
  const [dx, dz] = at(0, 0); makeStyledDoor(nz !== 0 ? 'x' : 'z', dx, dz, 1.0, { style: 'panel', mat: 'charcoal', wallT: .2, h: 2.1 });
  const [ix, iz] = at(0, 1.2); addInteract(ix, 1.2, iz, 'Take the stairs', () => floorMenu(true), { r: 1.8 });
  STAIRS.push({ x: ix, z: iz, nx, nz });
}
// a real street door in the lobby's front wall: open it and walk out
function streetDoor(x, z, nx, nz, style) {
  const ax = nz !== 0 ? 'x' : 'z', d = makeStyledDoor(ax, x, z, 1.1, { style: style || 'lite', mat: 'charcoal', wallT: .3, h: 2.25, name: 'Street door' });
  const p = plane(cityWindowTex(), x - nx * .6, 1.2, z - nz * .6, Math.atan2(nx, nz), 1.4, 2.6, true); p.material.color.setHex(0x9aa6b2);
  STREETDOOR = { d, x, z, nx, nz };
}
let STREETDOOR = null;
// walking through an open doorway: in through the street entrance, out through the lobby door
function doorwayTick(dt) {
  if (!G || P.inCar || !P.alive || G.ui) return;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), mv = P.moving && (KEYS.KeyW || KEYS.KeyA || KEYS.KeyS || KEYS.KeyD);
  if (INTERIOR.on) {
    const S = STREETDOOR; if (!S || S.d.open < .7 || !mv) return;
    if (Math.hypot(P.x - S.x, P.z - S.z) < .75 && (fx * -S.nx + fz * -S.nz) > .3) leaveBuilding();
    return;
  }
  for (const E of BLDG.open || []) {
    if (!E.T || (E.openA || 0) > -1 || !mv) continue; const [ex, ez] = E.W(0, .15), n = [Math.sin(E.ry), Math.cos(E.ry)];
    if (Math.hypot(P.x - ex, P.z - ez) < .95 && (fx * -n[0] + fz * -n[1]) > .3) { BLDG.open = BLDG.open.filter(o => o !== E); enterBuilding(E.T, true); return; }
  }
}
function openEntrance(E) { if ((E.openA || 0) < -1) return; swingEntrance(E, true, .55); BLDG.open = (BLDG.open || []).filter(o => o !== E).concat([E]); clearTimeout(E.closeT); E.closeT = setTimeout(() => { if (!INTERIOR.on && (E.openA || 0) < -1) { swingEntrance(E, false, .9); BLDG.open = (BLDG.open || []).filter(o => o !== E); } }, 9000); }
