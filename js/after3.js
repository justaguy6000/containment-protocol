'use strict';
// ======================================================================
//  Aftermath, part three.
//   - SHOVE: every door in the dead city is stiff or blocked. E: you put your hands on it, shove it a few times until
//     it gives, and go through the gap sideways. Once shoved it stays ajar.
//   - Cars left in the street are wrecks: crumpled, glass gone, 15 km/h at most.
//   - HAZ: nails, caltrops, spike strips and rebar in the streets; they burst tires.
//   - Infected of very different speeds; axes of a sensible size; a grab ends when the one holding you dies.
//   - Every 30 s there's a 1 in 10 chance that a building nearby comes down. Breathing the dust: a red haze, sprint -10%.
//   - Bringing the vial back: the lab at work, the news, and then the living city again with $30,000.
// ======================================================================

// ---------------------------------------------------------------- doors
const SHOVE = { on: false, d: null, t: 0 };
const SHOVE_HITS = [[.42, .1], [.86, .27], [1.3, .62]]; /* when each shove lands, and how far open the door is after it */
const SHOVE_T0 = 1.42, SHOVE_T1 = 2.35;
function deadDoorsTick() {
  if (!AFTER.dead || INTERIOR.on) return;
  for (const d of DOORS) { if (d.deadDoor) continue; d.deadDoor = true; d.auto = false; d.locked = true; d.jammed = true; d.noReader = true; d.stuck = false; d.target = 0; d.hold = 0; d.denied = 0; const r = bbHash(d.x, d.z, 77); shoveSet(d, r < .35 ? .05 + r * .25 : 0); for (const m of d.ledMats) m.color.setHex(0x1a0505); d.ledMats = []; } /* no power: the readers are dark */
}
/* hold the leaf at an angle of our own (0 shut – 1 wide open) */
function shoveSet(d, k) { d.shove = k; d.open = k; d.target = 0; if (d.swing) { d.ang = k * 1.5 * d.swingDir; d.vel = 0; d._o = d.open; d.stuck = k > 0; } updateDoorMesh(d); }
function shoveDoor() {
  if (!G || !AFTER.dead || INTERIOR.on || G.ui || P.inCar || !P.alive || SHOVE.on || AFTER.grabbed || G.kickDoor || G.doorPick || G.searching) return null; let best = null, bs = 2.1; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  for (const d of DOORS) { if (!d.deadDoor || !d.locked || d.shoved || Math.abs(d.x - P.x) > 3 || Math.abs(d.z - P.z) > 3 || Math.abs(P.y || 0) > 1.2) continue; const n = doorN(d, P.x, P.z), l = doorL(d, P.x, P.z), out = Math.max(0, Math.abs(l) - d.w / 2), D_ = Math.hypot(n, out); if (D_ > 1.9 || out > .7) continue; const tx = d.x - P.x, tz = d.z - P.z, L = Math.hypot(tx, tz) || 1; if ((tx * fx + tz * fz) / L < .35 && !(Math.abs(n) < .9 && (d.axis === 'x' ? -Math.sign(n) * fz : -Math.sign(n) * fx) > .35)) continue; if (D_ < bs) { bs = D_; best = d; } }
  return best;
}
function startShove(d) {
  const s = Math.sign(doorN(d, P.x, P.z)) || 1, ax = d.axis === 'x', free = d.double || !d.swing ? 0 : clamp(d.w * .5 - .36, 0, .3); d.swingDir = -s; if (d.swing && d.open < .05) shoveSet(d, 0); d.stuck = true;
  const pt = (l, n) => ax ? [d.x + l, d.z + n * s] : [d.x + n * s, d.z + l], ok = l => { const q = pt(l, -1.05); return !pointSolid(q[0], .9, q[1]); };
  const end = [free, 0, -free, .25, -.25].find(ok), e = end == null ? 0 : end;
  Object.assign(SHOVE, { on: true, d, t: 0, s, n: 0, k0: d.open, from: [P.x, P.z], stand: pt(free * .55, .62), gap: pt(free, 0), to: pt(e, -1.05), yaw: ax ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2), roll: 0 }); SL.hand = null; P.sprinting = false; AU.tone(180, .05, 'triangle', .04);
}
function shoveTick(dt) {
  const S = SHOVE; if (!S.on) return; const d = S.d; S.t += dt; const t = S.t;
  if (!P.alive || P.inCar || AFTER.grabbed || G.ended) { S.on = false; camera.rotation.z = 0; if (t < SHOVE_T0) { shoveSet(d, d.shove || 0); } else shoveDone(d); return; }
  /* the door: a jolt at every shove, a little spring back, then it scrapes on */
  let k = S.k0; for (let i = 0; i < 3; i++) { const [at, to] = SHOVE_HITS[i]; if (t < at) break; const from = i ? SHOVE_HITS[i - 1][1] : S.k0, u = clamp((t - at) / (i === 2 ? .38 : .13), 0, 1), b = Math.max(from, to); k = from + (b - from) * mvOut(u) - (i < 2 ? .03 * rlS(.16, .34, t - at) : 0); }
  if (t > SHOVE_T1 - .1) k -= .06 * rlS(0, .5, t - SHOVE_T1 + .1); shoveSet(d, Math.max(0, k));
  while (S.n < 3 && t >= SHOVE_HITS[S.n][0]) { const i = S.n++, hard = i === 2; P.kick = (P.kick || 0) + (hard ? .05 : .035); hitStop(.02); P.stam = Math.max(0, P.stam - 3);
    AU.at(d.x, 1.1, d.z, () => { AU.tone(62 + i * 6, .2, 'square', .3); AU.tone(128, .09, 'sawtooth', .14); if (d.glass) AU.tone(1300, .12, 'triangle', .07); AU.tone(hard ? 310 : 420, hard ? .5 : .16, 'sawtooth', .05, .05); if (hard) AU.tone(236, .42, 'sawtooth', .05, .12); });
    const hx = d.axis === 'x' ? d.x + rand(-.3, .3) : d.x, hz = d.axis === 'x' ? d.z : d.z + rand(-.3, .3); emit('dust', hx, 2.2, hz, hard ? 7 : 4, 0, -.4, 0, .5); emit('dust', hx, .1, hz, 3, 0, .2, 0, .5); G.lastShot = G.lastShot && G.time - G.lastShot[2] < 1 ? G.lastShot : null;
    for (const z_ of AFTER.inf) if (z_.alive && Math.hypot(z_.x - d.x, z_.z - d.z) < 9) z_.alerted = 4; } /* anything close by hears it */
  /* you: step up to it, lean in with each shove, then sideways through the gap */
  if (t < SHOVE_T0) { const e = mvEase(t / .3); let lean = 0; for (const [at] of SHOVE_HITS) lean += rlS(at - .17, at, t) * (1 - rlS(at + .1, at + .32, t)); S.lean = lean; const ux = S.gap[0] - S.stand[0], uz = S.gap[1] - S.stand[1], L = Math.hypot(ux, uz) || 1; P.x = lerp(S.from[0], S.stand[0], e) + ux / L * lean * .17; P.z = lerp(S.from[1], S.stand[1], e) + uz / L * lean * .17; S.roll += (lean * .05 - S.roll) * Math.min(1, dt * 14); P.pitch += ((-.1 - lean * .1) - P.pitch) * Math.min(1, dt * 8); P.yaw += angWrap(S.yaw - P.yaw) * Math.min(1, dt * 10); S.last = [P.x, P.z]; }
  else { const u = mvEase((t - SHOVE_T0) / (SHOVE_T1 - SHOVE_T0)), a = u < .5 ? S.last : S.gap, b = u < .5 ? S.gap : S.to, q = u < .5 ? u * 2 : u * 2 - 1, mid = Math.sin(u * Math.PI); P.x = lerp(a[0], b[0], q); P.z = lerp(a[1], b[1], q); S.lean = 0; S.roll += (-mid * .13 - S.roll) * Math.min(1, dt * 12); P.yaw += angWrap(S.yaw - mid * .62 - P.yaw) * Math.min(1, dt * 9); P.pitch += (-.04 - P.pitch) * Math.min(1, dt * 6); P.kick = (P.kick || 0) + Math.sin(t * 22) * .0006; if (!S.cloth && u > .4) { S.cloth = true; AU.tone(900, .09, 'triangle', .018); AU.tone(240, .12, 'triangle', .03); } }
  P.crouch = .12 + (t > SHOVE_T0 ? .1 : S.lean * .12); camera.rotation.z = S.roll; P.vy = 0;
  if (t >= SHOVE_T1) { S.on = false; S.cloth = false; camera.rotation.z = 0; P.x = S.to[0]; P.z = S.to[1]; shoveDone(d); }
}
/* it stays ajar, wide enough to walk through from now on */
function shoveDone(d) { d.shoved = true; d.jammed = false; shoveSet(d, .58); if (d.box) d.box.off = true; }
/* both hands flat on the door, elbows bent, arms straightening with each shove; then one hand on the door's edge as you go round it */
const _shV = [0, 1, 2, 3].map(() => new THREE.Vector3());
function armsShove(dt) {
  const S = SHOVE, d = S.d, t = S.t, slip = rlS(SHOVE_T0, SHOVE_T0 + .25, t), off = rlS(SHOVE_T1 - .3, SHOVE_T1, t), up = rlS(0, .26, t); if (ARMS.leg) ARMS.leg.visible = false; if (!doorHandleAt(d, _shV[0], true)) return;
  const w = _shV[2].set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)); for (const i of [0, 1]) { const s = i ? 1 : -1; _shV[1].copy(_shV[0]).addScaledVector(w, s * .17); _shV[1].y = 1.3 + (i ? -.06 : .05); const h = handTo(_shV[3], _shV[1], .5 + S.lean * .1), k = up * (1 - off) * (i === 0 ? 1 : 1 - slip * .75);
    armTo(i, dt, lerp(s * .3, clamp(h.x, s * .2 - .16, s * .2 + .16), k), lerp(-.5, clamp(h.y, -.26, .02), k), lerp(-.3, h.z + .06, k), lerp(-.5, 1.2, k), s * (.12 + slip * .3), s * -.14, s * (.4 - S.lean * .08), lerp(-.5, -.42, S.lean), .1 - S.lean * .1, 'splay'); }
}
{ const _fi = findInteract; findInteract = function () { if (SHOVE.on) return null; const d = G && AFTER.dead && shoveDoor(), it = _fi(); if (!d) return it; if (it && /vial|Pick up|Okafor|Talk/i.test(it.label || '')) return it; return { label: 'Shove the door and slip through', act: () => startShove(d) }; };
  const _at = armsTick; armsTick = function (dt) { if (SHOVE.on && vmScene && G && P.alive && HAND.ok) { armsBuild(); armsShove(dt); if (VM) { const k = rlS(0, .2, SHOVE.t) * (1 - rlS(SHOVE_T1 - .25, SHOVE_T1, SHOVE.t)); VM.position.y -= k * .55; VM.position.z += k * .1; } return; } _at(dt); };
  labDoorKey = function () { const d = shoveDoor(); if (d) startShove(d); }; /* F still works */
  const _ud = updateDoors; updateDoors = function (dt) { _ud(dt); if (!AFTER.dead) return; for (const d of DOORS) if (d.deadDoor && d.locked && d.shove != null && d.open !== d.shove) { d.open = d.shove; if (d.swing) { d.ang = d.shove * 1.5 * d.swingDir; d._o = d.open; } updateDoorMesh(d); } };
  const _ds = doShot; doShot = function (o, d, w, mz) { if (SHOVE.on) return; return _ds(o, d, w, mz); }; }
/* the vault rack and a few infected already inside; the doors are looked after above */
labAfterDoors = function () {
  if (AFTER.labDone || !AFTER.dead || !DOORS.some(d => inNavArea(d.x, d.z))) return; AFTER.labDone = true; const [vx, vz] = NAV.vault || [0, -30.2];
  addInteract(vx, 1.1, vz, '', () => takeVial(), { r: 2.2, cond: () => AFTER.phase === 'mission' && !AFTER.vial && !AFTER.vialDrop, dyn: () => 'Take the vial from the vault rack' });
  for (let i = 0; i < 6; i++) { const n = NAV[Math.floor(Math.random() * NAV.length)]; if (n && Math.hypot(n[0] - P.x, n[1] - P.z) > 9) spawnInfected(pickInfType(true), n[0], n[1], n[2] || 0); }
};

// ---------------------------------------------------------------- wrecked cars
const WRECK = { m: {}, geo: {}, top: 15 / 3.6, t: 0 };
/* how far a point of the body has moved: the nose stove in, the roof pressed down, dents all round. It depends only on
   where the point is, so the skin never tears; the surface direction follows from how the movement changes nearby */
function crumpleField(l, w, h, seed) {
  const R = seeded(seed), r = (a, b) => a + (b - a) * R(), hl = l / 2, hw = w / 2, nose = r(.28, .5), tail = r(.05, .3), skew = r(-.25, .25), roof = r(.1, .24), rx = r(-.3, .3), D = [];
  for (let i = 0; i < 9; i++) { const side = R() < .5 ? -1 : 1, end = i % 4 === 3; D.push(end ? [r(-hw, hw), r(.4, h * .6), (R() < .5 ? -1 : 1) * hl, 0, -.1, 0, r(.4, .8), r(.12, .26)] : [side * hw, r(.35, h * .62), r(-hl * .9, hl * .9), -side, -.15, r(-.2, .2), r(.4, .85), r(.12, .27)]); if (end) D[i][5] = -Math.sign(D[i][2]); }
  return (x, y, z, o) => { let dx = 0, dy = 0, dz = 0; const f = clamp((z - (hl - 1.25)) / 1.25, 0, 1), b = clamp((-z - (hl - .9)) / .9, 0, 1), low = y > .25 ? 1 : .55;
    dz -= f * f * (nose + skew * x) * low; dz += b * b * tail * low; if (y > .45) dy += Math.sin(f * Math.PI) * .13 * clamp((y - .45) * 3, 0, 1) * (1 + .5 * Math.sin(x * 5 + seed)); /* the bonnet buckles */
    const t = clamp((y - h * .62) / (h * .38), 0, 1); dy -= t * t * roof * (1 + .45 * Math.sin(x * 2.3 + z * 1.9 + seed)); dx += t * rx * .22;
    for (const d of D) { const q = Math.hypot(x - d[0], (y - d[1]) * .9, z - d[2]); if (q < d[6]) { const k = (1 - q / d[6]) ** 2 * d[7] * 1.5; dx += d[3] * k; dy += d[4] * k; dz += d[5] * k; } }
    const n = .016 * clamp((y - .3) * 3, 0, 1); dx += n * Math.sin(y * 13 + z * 9); dy += n * Math.sin(x * 11 + z * 7); dz += n * Math.sin(x * 9 + y * 12); o[0] = dx; o[1] = dy; o[2] = dz; };
}
function crumpleGeo(geo, F) {
  const g = geo.clone(), P_ = g.attributes.position, N = g.attributes.normal, a = [0, 0, 0], b = [0, 0, 0], e = .03, A = new Float32Array(P_.count * 3), B = N && new Float32Array(P_.count * 3);
  for (let i = 0; i < P_.count; i++) { const x = P_.getX(i), y = P_.getY(i), z = P_.getZ(i); F(x, y, z, a); A[i * 3] = x + a[0]; A[i * 3 + 1] = y + a[1]; A[i * 3 + 2] = z + a[2]; if (!N) continue;
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), ux = Math.abs(ny) < .9 ? -nz : 0, uy = Math.abs(ny) < .9 ? 0 : nz, uz = Math.abs(ny) < .9 ? nx : -ny, ul = Math.hypot(ux, uy, uz) || 1, tx = ux / ul, ty = uy / ul, tz = uz / ul, sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx; /* two directions along the skin, moved with it */
    F(x + tx * e, y + ty * e, z + tz * e, b); const px = tx * e + b[0] - a[0], py = ty * e + b[1] - a[1], pz = tz * e + b[2] - a[2]; F(x + sx * e, y + sy * e, z + sz * e, b); const qx = sx * e + b[0] - a[0], qy = sy * e + b[1] - a[1], qz = sz * e + b[2] - a[2];
    let cx = py * qz - pz * qy, cy = pz * qx - px * qz, cz = px * qy - py * qx; const L = Math.hypot(cx, cy, cz) || 1, s = cx * nx + cy * ny + cz * nz < 0 ? -1 : 1; B[i * 3] = s * cx / L; B[i * 3 + 1] = s * cy / L; B[i * 3 + 2] = s * cz / L; }
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); if (B) g.setAttribute('normal', new THREE.BufferAttribute(B, 3)); g.boundingBox = g.boundingSphere = null; return g;
}
/* one wrecked version of each model, made the first time it's needed and shared by every car of that kind */
function wreckModel(M) {
  if (!M || M.crumpled) return M; if (WRECK.m[M.name]) return WRECK.m[M.name]; const seed = [...M.name].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7) & 0xffff, F = crumpleField(M.len, M.wid, M.height, seed), R = seeded(seed + 5);
  const dull = new Map(), dirty = m => { if (dull.has(m)) return dull.get(m); const c = m.clone(); c.roughness = Math.min(1, (m.roughness == null ? .5 : m.roughness) + .4); c.metalness = (m.metalness || 0) * .6; c.envMapIntensity = .35; if (c.color) c.color.multiplyScalar(.62); if (c.clearcoat) c.clearcoat = 0; dull.set(m, c); return c; };
  const parts = []; for (const p of M.parts) { if (p.glass && R() < .72) continue; parts.push(Object.assign({}, p, { geo: crumpleGeo(p.geo, F), mat: p.glass ? p.mat : dirty(p.mat) })); }
  return WRECK.m[M.name] = Object.assign({}, M, { parts, crumpled: true, wheels: M.wheels.map(w => ({ c: w.c.clone().add(new THREE.Vector3(0, -.03, w.c.z > 0 ? -.07 : 0)), parts: w.parts.map(p => ({ geo: p.geo, mat: dirty(p.mat) })) })) });
}
const carsDead = () => typeof AFTER !== 'undefined' && AFTER.dead;
{ const _pm = pickVehicleModel; pickVehicleModel = function (type) { const M = _pm(type); return carsDead() && M ? wreckModel(M) : M; }; pickVehicleModel.force = null;
  const _ps = pickVehicleModelSeeded; pickVehicleModelSeeded = function (rec) { const M = _ps(rec); return carsDead() && M ? wreckModel(M) : M; };
  const _vp = vehicleParts; vehicleParts = function (type, paint) { const V = _vp(type, paint); if (!carsDead() || type === 'golf') return V; if (WRECK.geo[type]) return WRECK.geo[type]; const S = VSPEC[type], F = crumpleField(S.l, S.w, Math.max(...S.cab.map(p => p[1])), type.length * 977), geos = {}; for (const ch in V.geos) geos[ch] = crumpleGeo(V.geos[ch], F); return WRECK.geo[type] = Object.assign({}, V, { geos }); };
  const _mv = makeVehicle; makeVehicle = function () { const V = _mv.apply(this, arguments); if (carsDead() && V.type !== 'golf') { V.wreck = true; V.dmg = 30; V.flats = 0; for (const w of V.wheels) w.rotation.z = rand(-.15, .15); } return V; };
  const _cs = carSpec; carSpec = function (V) { const S = _cs(V); return V.wreck && !V.golf ? { top: WRECK.top * 1.25 / (1 - Math.min(.55, (V.dmg || 0) / 120)), acc: 1.9, brk: 6, turn: .9 } : S; };
  /* whatever pushes it along, a wreck does 15 km/h and no more; burst tires make that worse */
  const _pc = updatePlayerCar; updatePlayerCar = function (dt) { const V = PCAR; _pc(dt); if (!V || !V.wreck || V.golf || !P.inCar) return; const m = WRECK.top * Math.pow(.84, V.flats || 0); V.v = clamp(V.v, -2.2, m); wreckDrive(V, dt); }; }
function wreckDrive(V, dt) {
  const v = Math.abs(V.v), s = Math.sin(V.h), c = Math.cos(V.h), l = V.l / 2 - .7; WRECK.t -= dt; if (WRECK.t <= 0) { WRECK.t = rand(.12, .3); emit('dust', V.x + s * l + rand(-.3, .3), 1.05, V.z + c * l + rand(-.3, .3), 2, 0, 1.1, 0, .35); }
  if (KEYS.KeyW && Math.random() < dt * .45) { V.v *= .8; P.kick = (P.kick || 0) + .012; AU.tone(rand(55, 85), .1, 'square', .14); if (Math.random() < .3) AU.tone(95, .05, 'square', .3, .1); } /* it coughs and catches again */
  if (v > .6) { P.kick = (P.kick || 0) + Math.sin(G.time * 17) * .0011; V.h += Math.sin(G.time * 1.3) * .012 * dt * v; if (Math.random() < dt * v * .5) AU.tone(rand(700, 1300), .05, 'sawtooth', .018); if (v > 1.5 && Math.random() < dt * 5) emit('spark', V.x - s * l, .08, V.z - c * l, 1, -s, .7, -c, .5); }
}
/* make the wrecked models one at a time while you're still in the ward, not all at once in the street */
function wreckWarm(dt) { if (!ASSETS.veh || WRECK.ready) return; WRECK.w = (WRECK.w || 0) - dt; if (WRECK.w > 0) return; WRECK.w = .35; const n = Object.keys(ASSETS.veh).find(k => !WRECK.m[k]); if (n) wreckModel(ASSETS.veh[n]); else WRECK.ready = true; }

// ---------------------------------------------------------------- spikes and nails
const HAZ = { kinds: ['nails', 'caltrops', 'strip', 'rebar'], n: 0 };
function buildHazard(kind, x, z, yaw, r, uid) {
  const st = MAT.steel || MAT.chrome, dk = MAT.dark || st, y0 = .0; let R = 1.2;
  if (kind === 'nails') for (let i = 0; i < 22; i++) { const q = r(0, TAU), d = Math.sqrt(r(0, 1)) * 1.3; sgeo(new THREE.CylinderGeometry(.006, .014, r(.09, .15), 4), i % 3 ? st : dk, x + Math.cos(q) * d, y0 + .04, z + Math.sin(q) * d, r(-1.2, 1.2), r(0, 3), r(-1.2, 1.2)); }
  else if (kind === 'caltrops') for (let i = 0; i < 9; i++) { const q = r(0, TAU), d = Math.sqrt(r(0, 1)) * 1.4, cx = x + Math.cos(q) * d, cz = z + Math.sin(q) * d, a = r(0, 3); for (let k = 0; k < 4; k++) { const g = new THREE.ConeGeometry(.018, .17, 5); g.translate(0, .085, 0); if (k) { g.rotateX(1.91); g.rotateY(k / 3 * TAU); } sgeo(g, st, cx, y0 + .06, cz, 0, a, 0); } }
  else if (kind === 'strip') { const L = 3.4, c = Math.cos(yaw), s = Math.sin(yaw); R = 1.8; for (let i = 0; i < 12; i++) { const u = (i / 11 - .5) * L, px = x + u * c, pz = z - u * s; sgeo(new THREE.BoxGeometry(.34, .025, .26), dk, px, y0 + .02, pz, 0, yaw + (i % 2 ? .35 : -.35), 0); for (const e of [-.07, .07]) { const g = new THREE.ConeGeometry(.016, .1, 5); sgeo(g, st, px + e * s, y0 + .08, pz + e * c, 0, 0, 0); } } }
  else { sgeo(new THREE.DodecahedronGeometry(.42, 0), MAT.concrete, x, y0 + .1, z, r(0, 3), r(0, 3), 0); for (let i = 0; i < 4; i++) sgeo(new THREE.BoxGeometry(r(.4, 1), r(.1, .2), r(.3, .7)), MAT.concrete, x + r(-.9, .9), y0 + .06, z + r(-.9, .9), r(-.2, .2), r(0, 3), 0); for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(.008, .013, r(.35, .6), 5); g.translate(0, .2, 0); g.rotateX(r(-.9, .9)); g.rotateZ(r(-.9, .9)); sgeo(g, MAT.rust || dk, x + r(-.6, .6), y0 + .05, z + r(-.6, .6), 0, 0, 0); } }
  ROUTE.spikes.push([x, z, R, uid]); HAZ.n++;
}
{ const _du = deadUnitDressing; deadUnitDressing = function (u, rec) { _du(u, rec); const D = DISTRICTS[u.d]; if (!AFTER.dead || u.kind !== 'base' || !D || !D.xr) return; ROUTE.spikes = ROUTE.spikes.filter(s => s[3] !== u.id); const r = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 34; i++) { const ax = Math.random() < .5, line = pick(ax ? D.zr : D.xr), t = r(ax ? D.x0 + 15 : D.z0 + 15, ax ? D.x1 - 15 : D.z1 - 15), x = ax ? t : line + r(-5.5, 5.5), z = ax ? line + r(-5.5, 5.5) : t; if (AFTER_SAFE(x, z) || Math.hypot(x - AFTER_CP.x, z - AFTER_CP.z) < 30 || nearRoute(x, z, 9) || pointSolid(x, .4, z)) continue; buildHazard(pick(HAZ.kinds), x, z, ax ? Math.PI / 2 : 0, r, u.id); } };
  /* and along the road to Helix, always with room to steer round them */
  const _br = buildRoute; buildRoute = function () { const had = ROUTE.built; _br(); if (had) return; const R = seeded(4107), r = (a, b) => a + (b - a) * R(), prev = scene, g = new THREE.Group(); scene = g; try { let k = 0; for (let s = 40; s < ROUTE_LEN - 20; s += r(17, 27), k++) { const p = routeAt(s); if (!p || p.corner < 9) continue; const l = (k % 2 ? 1 : -1) * r(.8, 4.2), x = p.x + p.nx * l, z = p.z + p.nz * l; if (pointSolid(x, .4, z) || ROUTE.spikes.some(q => Math.hypot(q[0] - x, q[1] - z) < 7)) continue; buildHazard(HAZ.kinds[k % 4], x, z, Math.atan2(p.nx, p.nz) + Math.PI / 2, r, 'route'); } flushBatches(g); } finally { scene = prev; } ROUTE.g.add(g); };
  const _pt = popTire; popTire = function (V, t) { if (!V || V.golf || !V.wreck) return _pt(V, t); if ((V.flats || 0) >= 4) return false; V.flats = (V.flats || 0) + 1; const w = V.wheels[V.wheels.length - V.flats]; if (w) w.scale.y = w.scale.z = .88; AU.at(V.x, .3, V.z, () => { AU.tone(180, .16, 'square', .35); AU.tone(70, .3, 'sawtooth', .2); }); emit('dust', V.x, .2, V.z, 8, 0, .8, 0, 1.4); debris('chip', V.x, .3, V.z, 6, .05, 3, 0, .6, 0, [0x161616, 0x222222]); V.v *= .6; toast('A tire bursts!', 2); return true; }; }
function wreckSpikes() { const V = P.inCar && PCAR; if (!V || V.golf || !V.wreck || Math.abs(V.v) < 1 || V.spikeT > G.time) return; for (const [x, z, R] of ROUTE.spikes) if (Math.hypot(V.x - x, V.z - z) < R + .7) { V.spikeT = G.time + 2; if (Math.random() < .7) popTire(V); return; } }

// ---------------------------------------------------------------- the infected
Object.assign(INF_TYPES, { sprinter: { models: ['zr3', 'zr5'], hp: 75, dmg: 12, spd: 1.42, w: 1.3 }, shambler: { models: ['zr4', 'zr1', 'zr2'], hp: 170, dmg: 20, spd: .5, w: 2 } });
{ const _si = spawnInfected; spawnInfected = function (type, x, z, y) { const q = _si(type, x, z, y); if (!q) return q; const k = type === 'shield' || type === 'pistol' ? rand(.92, 1.08) : rand(.82, 1.18); q.T = Object.assign({}, q.T, { spd: q.T.spd * k }); for (const n of ['run', 'walk']) if (q.act[n]) q.act[n].setEffectiveTimeScale((n === 'run' && q.fakeRun ? 1.8 : 1) * clamp(q.T.spd, .5, 1.5)); return q; }; /* no two move alike, and their legs keep up with them */
  /* dead, whatever killed it: it lets go of you */
  const _ki = killInfected; killInfected = function (q, quiet) { if (q.grab || AFTER.grabbed === q) endGrab(q); _ki(q, quiet); };
  const _ah = attachHeld; attachHeld = function (q, what) { if (what === 'pistol') { const M = gunModel('g17', true), w = new THREE.Group(); M.group.rotation.y = Math.PI; w.add(M.group); holdItem(q, w); return; } /* muzzle forward */ if (what !== 'axe' || !ASSETS.aft.axe) return _ah(q, what); holdItem(q, axeMesh(), .25); }; }
function grabGuard() { const q = AFTER.grabbed, el = $('aftqte'); if (q && (!q.alive || !q.grab || !AFTER.inf.includes(q) || !P.alive || P.inCar)) endGrab(q); if (!AFTER.grabbed && el && !el.hidden) el.hidden = true; }
/* a fire axe 80 cm long (it was being sized by its thickness), held a third of the way up, head forward, blade down */
const AXE_LEN = .8;
function axeMesh() {
  let src = null; ASSETS.aft.axe.updateMatrixWorld(true); ASSETS.aft.axe.traverse(o => { if (o.isMesh && !src) src = o; }); const g = src.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, s = b.getSize(new THREE.Vector3()), L = Math.max(s.x, s.y, s.z), P_ = g.attributes.position, mid = (b.min.x + b.max.x) / 2; let hx = 0, n = 0; for (let i = 0; i < P_.count; i++) if (Math.abs(P_.getZ(i)) > .1) { hx += P_.getX(i); n++; } const head = n && hx / n < mid ? -1 : 1, blade = Math.abs(b.min.z) > Math.abs(b.max.z) ? -1 : 1;
  const m = new THREE.Mesh(g, src.material), k = AXE_LEN / L, w = new THREE.Group(); m.castShadow = true; /* along the handle → +z, the blade → -y */ const X = new THREE.Vector3(0, 0, head), Z = new THREE.Vector3(0, -blade, 0), Y = new THREE.Vector3().crossVectors(Z, X); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); m.scale.setScalar(k); m.position.z = -(mid * head + -.22 * L) * k; w.add(m); return w;
}
function holdItem(q, w, tilt) {
  let hand = null; q.g.traverse(o => { if (o.isBone && !hand && INF_HAND.test(o.name)) hand = o; }); if (!hand) return; const A = q.act.idle || q.act.walk; if (A) { A.play(); q.mixer.update(.05); } q.g.updateMatrixWorld(true);
  let palm = null; hand.traverse(o => { if (o !== hand && o.isBone && !palm && /mid|index|finger|ring/i.test(o.name)) palm = o; }); const at = hand.getWorldPosition(new THREE.Vector3()); if (palm) at.lerp(palm.getWorldPosition(new THREE.Vector3()), .9); q.g.add(w); w.position.copy(q.g.worldToLocal(at)); w.rotation.set(tilt || 0, 0, 0); w.updateMatrixWorld(true); hand.attach(w); q.held = w;
}

// ---------------------------------------------------------------- buildings still coming down, and their dust
const FALLS = { t: 30, lungs: 0, coughT: 0, el: null };
{ const _db = damageBuilding; damageBuilding = function (R, r) { const prev = BATCH_TAG, T = { ranges: [] }, n = (AFTER.fires || []).length; BATCH_TAG = T; try { _db(R, r); } finally { BATCH_TAG = prev; } R.scars = T; R.fires = (AFTER.fires || []).slice(n); }; /* its soot and its fires go down with it */
  const _cb = collapseBuilding; collapseBuilding = function (r) { const was = r.down; _cb(r); if (was || !r.down) return; if (r.scars) { hideTagged(r.scars); r.scars = null; } for (const F of r.fires || []) { if (F.glow) F.glow.visible = false; for (const s of F.fumes) s.visible = false; const i = AFTER.fires.indexOf(F); if (i >= 0) AFTER.fires.splice(i, 1); } r.fires = null; }; }
function fallPick() {
  const [px, pz] = playerXZ(), edge = r => Math.hypot(Math.max(r.fp[0] - px, 0, px - r.fp[2]), Math.max(r.fp[1] - pz, 0, pz - r.fp[3])); /* never one you're standing in or right up against, nor the hospital, the camp or Helix */
  return AFTER.reg.filter(r => !r.down && DIST.built[r.uid] && r.h > 9 && !AFTER.rubble.has(rubbleKey(r.x, r.z)) && !AFTER_SAFE(r.x, r.z) && Math.hypot(r.x - AFTER_CP.x, r.z - AFTER_CP.z) > 75 && !inNavArea(r.x, r.z)).map(r => [edge(r), r]).filter(q => q[0] > 14 && q[0] < 260).sort((a, b) => a[0] - b[0]).slice(0, 5).map(q => q[1]);
}
function fallNow() { const r = pick(fallPick()); if (!r) return null; r.facing = Math.random() < .5; AFTER.rubble.add(rubbleKey(r.x, r.z)); collapseBuilding(r); return r; }
function fallsTick(dt) {
  if (AFTER.phase === 'mission' && !INTERIOR.on) { FALLS.t -= dt; if (FALLS.t <= 0) { FALLS.t = 30; if (Math.random() < .1) fallNow(); } }
  /* in the dust cloud: within 45 m of a building on its way down, or inside one of the clouds it throws up */
  let bad = false; if (AFTER.dead && P.alive && !INTERIOR.on) { const [px, pz] = playerXZ(); for (const F of AFTER.falling) { const f = F.r.fp; if (F.t > 2.5 && Math.hypot(Math.max(f[0] - px, 0, px - f[2]), Math.max(f[1] - pz, 0, pz - f[3])) < 45) bad = true; } if (!bad) for (const D_ of AFTER.dust) if (D_.t < 9 && Math.hypot(D_.s.position.x - px, D_.s.position.z - pz) < D_.r0 * .5 + D_.t * 3) { bad = true; break; } }
  if (bad) { if (FALLS.lungs <= 0) FALLS.coughT = .2; FALLS.lungs = 10; } else if (FALLS.lungs > 0) FALLS.lungs = Math.max(0, FALLS.lungs - dt); P.lungT = FALLS.lungs;
  let el = FALLS.el; if (!el && FALLS.lungs > 0) { el = FALLS.el = document.createElement('div'); el.id = 'lunghaze'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:7;opacity:0;transition:opacity .9s;background:radial-gradient(ellipse at center,rgba(150,20,10,0) 42%,rgba(165,24,12,.26) 66%,rgba(140,10,6,.62) 100%);box-shadow:inset 0 0 90px 24px rgba(190,24,14,.5)'; document.body.appendChild(el); }
  if (el) { const o = FALLS.lungs > 0 ? (.72 + Math.sin(G.time * 2.1) * .18) * Math.min(1, FALLS.lungs / 2.5) : 0; if (Math.abs(o - (FALLS.o || 0)) > .03 || (!o && FALLS.o)) { el.style.opacity = o; FALLS.o = o; } }
  if (FALLS.lungs > 0) { FALLS.coughT -= dt; if (FALLS.coughT <= 0) { FALLS.coughT = rand(1.6, 3.2); cough(); } }
}
function cough() { const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const t = i * .27; AU.tone(rand(190, 240), .07, 'sawtooth', .09, t); AU.tone(rand(95, 130), .13, 'square', .07, t + .03); AU.tone(rand(900, 1300), .06, 'sawtooth', .025, t); later(t, () => { P.kick = (P.kick || 0) + .02; }); } }

// ---------------------------------------------------------------- the way to the checkpoint
/* a yellow beam over the gate you can see from streets away, a marker on screen, and an arrow at the edge when it's behind you */
const CPMARK = { g: null };
function cpBeam(dt) {
  const on = AFTER.dead && !INTERIOR.on && (AFTER.phase === 'hospital' || AFTER.phase === 'mission'); if (!CPMARK.g) { if (!on) return; const g = new THREE.Group(), c = ctex(4, 128, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.6, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = q; x.fillRect(0, 0, w, h); });
    const m = new THREE.MeshBasicMaterial({ map: c, color: 0xffc400, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), b = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 60, 20, 1, true), m); b.position.y = 30; g.add(b); const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.6, 32), new THREE.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .06; g.add(ring); CPMARK.ring = ring; CPMARK.mat = m; scene.add(g); CPMARK.g = g; }
  CPMARK.g.visible = on; if (!on) return; const [x, z] = cpSpot(); CPMARK.g.position.set(x, 0, z); const k = (G.time * .8) % 1; CPMARK.ring.scale.setScalar(.8 + k * .9); CPMARK.ring.material.opacity = .9 * (1 - k); CPMARK.mat.opacity = clamp((Math.hypot(x - P.x, z - P.z) - 2) / 12, .12, .6);
}
function cpSpot() { return AFTER.kit ? AFTER.vial ? [AFTER_CP.x - 5, AFTER_CP.z] : [AFTER_CP.x + 3, AFTER_CP.z] : [AFTER_CP.x - 13, AFTER_CP.z - 2.4]; }
{ const _om = objectiveMarks; objectiveMarks = function () { if (CURE.on) return []; const m = _om(); if (!G || G.phase !== 'after' || !AFTER.dead) return m;
    if (INTERIOR.on) { if (AFTER.phase === 'hospital' && INTERIOR.tower && INTERIOR.tower.kind === 'ward') { if (AFTER.briefed) m.push([INTERIOR.ox - 5, INTERIOR.oz - 5, 'Leave the ward']); else if (AFTER.cap) m.push([AFTER.cap.x, AFTER.cap.z, 'Captain Reyes']); } return m; }
    const [x, z] = cpSpot(), i = m.findIndex(q => /checkpoint/i.test(q[2])), l = AFTER.vial ? 'Checkpoint: hand in the vial' : AFTER.kit ? 'Army checkpoint' : 'Army checkpoint: get suited up'; if (i >= 0) m[i] = [x, z, l]; else if (AFTER.phase === 'mission' || AFTER.phase === 'hospital') m.push([x, z, l]); return m; };
  const _do = drawOverlay; drawOverlay = function () { const r = _do.apply(this, arguments); if (G && !G.ended && G.phase === 'after' && AFTER.dead && !CURE.on) edgeArrows(); return r; }; }
function edgeArrows() {
  const c = $('ov'), x = c.getContext('2d'), dpr = c.width / innerWidth, W = innerWidth, H_ = innerHeight; x.save(); x.scale(dpr, dpr);
  for (const m of objectiveMarks()) { const dx = m[0] - camera.position.x, dz = m[1] - camera.position.z, a = angWrap(Math.atan2(-dx, -dz) - camera.rotation.y), s = project(m[0], 2.5, m[1]); if (s && s[0] > 30 && s[0] < W - 30 && Math.abs(a) < 1.5) continue; const left = a > 0, px = left ? 34 : W - 34, py = H_ * .46; drawOverlay.dirty = true;
    x.fillStyle = m[3] ? '#ff4a3a' : '#f2c230'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; x.beginPath(); const q = left ? -1 : 1; x.moveTo(px + q * 16, py); x.lineTo(px - q * 8, py - 14); x.lineTo(px - q * 8, py + 14); x.closePath(); x.stroke(); x.fill(); x.font = '600 14px Barlow, sans-serif'; x.textAlign = left ? 'left' : 'right'; x.lineWidth = 3; const t = `${m[2]} · ${Math.round(Math.hypot(m[0] - P.x, m[1] - P.z))} m`, ty = py + 32 + (/vial/i.test(m[2]) ? 18 : 0); x.strokeText(t, left ? 18 : W - 18, ty); x.fillStyle = '#fff'; x.fillText(t, left ? 18 : W - 18, ty); }
  x.restore();
}

// ---------------------------------------------------------------- the cure: another lab, the news, and the city again
const CURE = { on: false, pay: 30000 };
const CURE_LINES = [['lab', 'lindqvist', 0], ['lab', 'osei', 0], ['lab', 'lindqvist', 1], ['lab', 'osei', 1], ['lab', 'lindqvist', 2], ['news', 'newsanchor', 0], ['clip', 'newsanchor', 1], ['news', 'newsanchor', 2]];
{ const _se = showEnding; showEnding = function (kind, o) { if (kind === 'winA' && !CURE.on) { G.pendingEnd = null; cureStart(); return; } return _se(kind, o); };
  const _sy = say; say = function () { if (CURE.on && !CURE.mine) return; return _sy.apply(this, arguments); }; /* nobody else talks over it */
  const _jt = jailTick; jailTick = function (dt) { return CURE.on ? cureTick(dt) : _jt(dt); };
  const _sc = sceneClock; sceneClock = function (dt) { if (G && CURE.on) { G.time += dt; runTimers(); return true; } return _sc(dt); }; }
function cureStart() {
  if (P.inCar) { exitCarCockpit(); camera.rotation.z = 0; } AU.engineSet(false); AU.sirenSet(false); closeUI(); try { AU.alarm(false); } catch (e) {} if (typeof speechClear === 'function') speechClear(); try { document.exitPointerLock(); } catch (e) {}
  $('fade').style.opacity = 1; if (!$('cureCss')) { const st = document.createElement('style'); st.id = 'cureCss'; st.textContent = 'body.curecut>*:not(canvas):not(#subs):not(#fade):not(#respawnCard){visibility:hidden!important} body.curecut #subs,body.curecut #subs *,body.curecut #fade{visibility:visible!important} body.curecut #subs{bottom:150px}'; document.head.appendChild(st); }
  Object.assign(CURE, { on: true, t: 0, i: -1, lt: 0, wait: 1.5, done: false, shot: '', sh: 0 }); document.body.classList.add('curecut'); CURE.lab = cureLab(); CURE.news = cureNews(); CURE.cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .05, 60); later(1.3, () => { $('fade').style.opacity = 0; });
}
const _cuV = [0, 1, 2].map(() => new THREE.Vector3());
function cureBox(S, w, h, d, m, x, y, z, ry) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.rotation.y = ry || 0; b.castShadow = b.receiveShadow = true; S.add(b); return b; }
function cureProp(S, k, x, y, z, ry, s) { const Q = ASSETS.props && ASSETS.props[k]; if (!Q) return null; const g = new THREE.Group(); for (const p of Q.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; g.add(m); } g.position.set(x, y, z); g.rotation.y = ry || 0; if (s) g.scale.setScalar(s); S.add(g); return g; }
function curePerson(S, name, x, z, h, sit) { let m = null; try { const n = ASSETS.avatars[name] ? name : Object.keys(ASSETS.avatars).find(q => /Medical/.test(q)) || Object.keys(ASSETS.avatars)[0]; m = makeAvatar(n, LOOKS.sci || LOOKS.civilian); S.add(m.g); m.g.position.set(x, 0, z); m.g.rotation.y = h; if (m.acts && m.acts.idle) { m.acts.idle.play(); m.acts.idle.time = rand(0, 2); } } catch (e) {} return m; }
/* a vial: glass, a cap, and what's in it */
function cureVial(col, glow) { const g = new THREE.Group(), gl = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .062, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .05, depthWrite: false })), lq = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .04, 16), new THREE.MeshStandardMaterial({ color: lin(col), emissive: lin(col), emissiveIntensity: glow * .35, roughness: .2, envMapIntensity: .3 })), cp = new THREE.Mesh(new THREE.CylinderGeometry(.0135, .0135, .013, 16), new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: .8, roughness: .3 })); gl.position.y = .031; lq.position.y = .022; cp.position.y = .067; g.add(lq, gl, cp); g.userData.lq = lq; return g; }
function cureLab() {
  const S = new THREE.Scene(); S.background = new THREE.Color(0xc9d3d8); S.environment = scene.environment || null; const M = (c, r, m) => new THREE.MeshStandardMaterial({ color: lin(c), roughness: r == null ? .6 : r, metalness: m || 0, envMapIntensity: .5 }), wall = M(0xb4c0c6, .9), floor = M(0x858f95, .35), top = M(0x2a2f33, .35), cab = M(0xeef1f2, .5), steel = M(0xaeb6bc, .3, .8), dark = M(0x1c2024, .5), glass = new THREE.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: .16, roughness: .05, depthWrite: false });
  S.add(new THREE.HemisphereLight(0xe2ecf5, 0x6c7378, .5)); const key = new THREE.DirectionalLight(0xfff8ee, .5); key.position.set(-2.5, 4, 3); S.add(key); const cabL = new THREE.PointLight(0xd6f0ff, .55, 2.6); cabL.position.set(0, 1.8, -1.3); S.add(cabL);
  cureBox(S, 9, .1, 7, floor, 0, -.1, 0); cureBox(S, 9, 3, .1, wall, 0, 0, -2); cureBox(S, .1, 3, 7, wall, -4, 0, 0); cureBox(S, .1, 3, 7, wall, 4, 0, 0); cureBox(S, 9, .1, 7, wall, 0, 3, 0); for (const x of [-2.2, 0, 2.2]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .6), new THREE.MeshBasicMaterial({ color: 0xffffff })); l.rotation.x = Math.PI / 2; l.position.set(x, 2.98, -.3); S.add(l); }
  cureBox(S, 6.6, .88, .8, cab, 0, 0, -1.45); cureBox(S, 6.7, .04, .86, top, 0, .88, -1.43); for (let x = -3; x <= 3; x += .75) cureBox(S, .01, .8, .02, steel, x, .05, -1.04); /* the bench */
  /* the safety cabinet: lit inside, a sash of glass half down */
  cureBox(S, 1.5, .06, .72, steel, 0, .92, -1.5); cureBox(S, .05, 1, .72, cab, -.77, .92, -1.5); cureBox(S, .05, 1, .72, cab, .77, .92, -1.5); cureBox(S, 1.5, 1, .04, steel, 0, .92, -1.84); cureBox(S, 1.6, .34, .74, cab, 0, 1.9, -1.5); { const q = cureBox(S, 1.48, .42, .012, glass, 0, 1.48, -1.14); q.castShadow = false; } sign2(S, 'BIOSAFETY CABINET 2', 0, 2.07, -1.12, .9, .12, '#1f4d6b'); sign2(S, 'NATIONAL VACCINE INSTITUTE', 2.3, 2.45, -1.94, 2.2, .26, '#1f4d6b');
  const rack = new THREE.Group(); rack.position.set(.16, .98, -1.3); S.add(rack); { const r = new THREE.Mesh(new THREE.BoxGeometry(.3, .03, .11), cab); r.position.y = .015; rack.add(r); } const vials = []; for (let i = 0; i < 10; i++) { const v = cureVial(0x2f9be0, .5); v.position.set(-.12 + (i % 5) * .06, .02, i < 5 ? -.025 : .025); rack.add(v); v.userData.lq.scale.y = .01; v.userData.lq.visible = false; vials.push(v); }
  const strain = cureVial(0xd8402a, .7); S.add(strain); const pip = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(.011, .008, .15, 12), M(0x2b6fa8, .4)), b = new THREE.Mesh(new THREE.CylinderGeometry(.006, .0016, .08, 10), new THREE.MeshStandardMaterial({ color: 0xf2f6f8, transparent: true, opacity: .8 })); a.position.y = .155; b.position.y = .04; pip.add(a, b); } S.add(pip);
  cureProp(S, 'microscope', -1.55, .92, -1.45, .5); cureProp(S, 'chemset', -2.35, .92, -1.4, .2); cureProp(S, 'chemset', 2.75, .92, -1.5, 2); cureProp(S, 'clipboard', -1.05, .92, -1.25, .4);
  /* the centrifuge, turning */ cureBox(S, .5, .3, .48, cab, 1.35, .92, -1.48); const rotor = new THREE.Group(); rotor.position.set(1.35, 1.24, -1.48); for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .09, 10), i % 2 ? M(0xd8402a, .4) : M(0x2f9be0, .4)); t.position.set(Math.cos(i / 6 * TAU) * .13, 0, Math.sin(i / 6 * TAU) * .13); rotor.add(t); } { const d = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .03, 24), steel); rotor.add(d); const r = new THREE.Mesh(new THREE.TorusGeometry(.21, .025, 8, 28), cab); r.rotation.x = Math.PI / 2; r.position.set(1.35, 1.24, -1.48); S.add(r); } S.add(rotor);
  /* the screen: how much of the virus the antibody has bound */ const cv = document.createElement('canvas'); cv.width = 512; cv.height = 288; const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; cureBox(S, .98, .58, .04, dark, 2.1, 1.3, -1.72, -.25); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.92, .52), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); sc.position.set(2.1 - .0055, 1.59, -1.697); sc.rotation.y = -.25; S.add(sc); cureBox(S, .1, .4, .1, dark, 2.1, .92, -1.74);
  const L = { S, rack, vials, strain, pip, rotor, cv, tx, chief: curePerson(S, 'Medical_Female_02', -.3, -.79, Math.PI - .12), tech: curePerson(S, 'Medical_Male_03', 1.75, -.72, Math.PI + .1), aide: curePerson(S, 'Medical_Male_01', -2.1, -.72, Math.PI - .15) }; return L;
}
function sign2(S, t, x, y, z, w, h, bg) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(t, bg, '#ffffff', 768, Math.round(768 * h / w)), toneMapped: false })); m.position.set(x, y, z); S.add(m); return m; }
function cureGraph(L, k) { const x = L.cv.getContext('2d'); x.fillStyle = '#07141c'; x.fillRect(0, 0, 512, 288); x.strokeStyle = '#17384a'; x.lineWidth = 1; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(50, 40 + i * 26); x.lineTo(490, 40 + i * 26); x.stroke(); } x.fillStyle = '#9fd8ef'; x.font = '600 20px Barlow, Arial'; x.textAlign = 'left'; x.fillText('ANTIBODY BINDING', 50, 30); const P_ = u => 98 / (1 + Math.exp(-(u - .45) * 11)); x.strokeStyle = '#4be08a'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 80 * k; i++) { const u = i / 80; x[i ? 'lineTo' : 'moveTo'](50 + u * 440, 248 - P_(u) * 2); } x.stroke(); x.fillStyle = '#4be08a'; x.font = '700 54px "Barlow Condensed", Arial'; x.textAlign = 'right'; x.fillText(Math.round(P_(k)) + '%', 488, 84 + 130 * (1 - Math.min(1, k * 1.4))); L.tx.needsUpdate = true; }
function cureNews() {
  const S = new THREE.Scene(); S.background = new THREE.Color(0x0a1626); S.environment = scene.environment || null; const M = (c, r, m) => new THREE.MeshStandardMaterial({ color: lin(c), roughness: r == null ? .5 : r, metalness: m || 0, envMapIntensity: .4 });
  S.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a2434, .55)); const k = new THREE.DirectionalLight(0xfff3e2, 1.25); k.position.set(-1.6, 3, 3.4); S.add(k); const rim = new THREE.PointLight(0x4aa0ff, 1.1, 7); rim.position.set(1.8, 2.6, -1.4); S.add(rim);
  cureBox(S, 12, .1, 8, M(0x0d1a2a, .25), 0, -.1, 0); cureBox(S, 12, 4, .1, M(0x10233c, .8), 0, 0, -2.6); for (let i = -5; i <= 5; i++) { const b = cureBox(S, .05, 4, .05, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x1d5fa8 : 0x163a66 }), i * 1.1, 0, -2.5); b.castShadow = false; }
  /* the screen behind the anchor */ const t = ctex(1024, 576, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0c3a66'); g.addColorStop(1, '#0a7a5c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalAlpha = .5; for (let i = 0; i < 46; i++) { const u = i / 45 * w, a = i * .42, y1 = h * .6 + Math.sin(a) * 100, y2 = h * .6 - Math.sin(a) * 105; x.strokeStyle = '#bfe8ff'; x.lineWidth = 3; x.beginPath(); x.moveTo(u, y1); x.lineTo(u, y2); x.stroke(); for (const y of [y1, y2]) { x.fillStyle = y === y1 ? '#7fe0b0' : '#8fc8ff'; x.beginPath(); x.arc(u, y, 9, 0, TAU); x.fill(); } } x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 118px "Barlow Condensed", Arial'; x.fillText('CURE CONFIRMED', w * .5, 172); });
  cureBox(S, 3.3, 1.9, .06, M(0x05080c, .4), .95, .77, -2.02); const sc = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); sc.position.set(.95, 1.72, -1.985); S.add(sc);
  cureBox(S, 2.7, .86, .7, M(0x14283f, .35), 0, 0, .5); cureBox(S, 2.9, .05, .85, M(0xdfe6ec, .2), 0, .86, .5); const st = cureBox(S, 2.7, .05, .02, new THREE.MeshBasicMaterial({ color: 0x2f8fe8 }), 0, .6, .86); st.castShadow = false; sign2(S, 'NEWS 9', 0, .33, .856, .9, .24, '#b3161c'); cureProp(S, 'clipboard', .1, .91, .5, 0);
  const pap = cureBox(S, .22, .006, .3, M(0xffffff, .9), -.02, .91, .46, .1); pap.castShadow = false; const who = curePerson(S, 'Business_Female_01', 0, -.12, -.3);
  /* the strap along the bottom */ const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 180; const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; const strap = new THREE.Mesh(new THREE.PlaneGeometry(1, 180 / 1280), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); strap.renderOrder = 99; return { S, who, cv, tx, strap };
}
const CURE_TICK = 'FIRST DOSES LEAVE TONIGHT   •   ARMY: CITY TO REOPEN WITHIN WEEKS   •   HELIX INSTITUTE SITE SEALED   •   FAMILIES TOLD TO EXPECT CALLS FROM THE HEALTH DEPARTMENT   •   ';
function cureStrap(N, t, head) { const x = N.cv.getContext('2d'), w = 1280; x.clearRect(0, 0, w, 180); x.fillStyle = '#b3161c'; x.fillRect(40, 0, 250, 46); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '800 32px "Barlow Condensed", Arial'; x.fillText('BREAKING NEWS', 56, 25); x.fillStyle = 'rgba(248,250,252,.96)'; x.fillRect(40, 46, w - 80, 76); x.fillStyle = '#0c1c30'; x.font = '800 54px "Barlow Condensed", Arial'; x.fillText(head, 60, 87); x.fillStyle = '#0c2748'; x.fillRect(40, 122, w - 80, 40); x.save(); x.beginPath(); x.rect(40, 122, w - 80, 40); x.clip(); x.fillStyle = '#dce9f5'; x.font = '600 26px Barlow, Arial'; const L = x.measureText(CURE_TICK).width; for (let p = 60 - (t * 70) % L; p < w; p += L) x.fillText(CURE_TICK, p, 143); x.restore(); N.tx.needsUpdate = true; }
/* the hand closed round a thing at p: the wrist stops a hand's length short of it, on the line from the shoulder */
const _chV = [0, 1].map(() => new THREE.Vector3());
function cureHold(m, arm, p, side) { if (!m) return; m.g.updateMatrixWorld(true); const A = m[arm], f = m.B ? m.B(side + '_Finger1') : null; if (!A || !A[0]) return; A[0].getWorldPosition(_chV[0]); _chV[1].copy(_chV[0]).sub(p).normalize().multiplyScalar(side === 'L' ? .065 : .1).add(p); ccdArm(A, _chV[1], 14); if (m.cureGrip === undefined) { try { m.cureGrip = npgRig(m); } catch (e) { m.cureGrip = null; } } const R = m.cureGrip && m.cureGrip[side]; if (R) npgFingers(R, side === 'R' ? 'wrap' : 'pull'); }
function cureTick(dt) {
  const C = CURE, L = C.lab, N = C.news, cam = C.cam; C.t += dt; C.lt += dt;
  /* one line after another, each waiting for the voice before it */
  if (!C.done && C.lt > C.wait && (!speechBusy() || C.lt > C.wait + 7)) { C.i++; C.lt = 0; if (C.i >= CURE_LINES.length) { C.done = true; $('fade').style.opacity = 1; setTimeout(cureEnd, 1500); } else { const [shot, who, n] = CURE_LINES[C.i], A = AFT_CAST[who], txt = A.pre[n]; if (shot !== C.shot) { C.shot = shot; C.sh = 0; if (shot === 'news' && C.i === 5) { for (const [f, q] of [[440, 0], [554, .14], [659, .28], [880, .42]]) AU.tone(f, .5, 'triangle', .1, q); } } CURE.mine = true; say(A.name, txt, false, clamp(txt.length * .062, 2.6, 7)); CURE.mine = false; C.wait = clamp(txt.length * .058, 2.4, 7.5); } }
  C.sh += dt; const t = C.t, news = C.shot === 'news', clip = C.shot === 'clip', i = Math.max(0, C.i), step_ = clamp((i < 5 ? i : 5) + Math.min(1, C.lt / Math.max(1, C.wait)), 0, 5);
  for (const m of [L.chief, L.tech, L.aide, N.who]) if (m && m.mixer) m.mixer.update(dt);
  if (!news) {
    L.rotor.rotation.y += dt * 24; cureGraph(L, clamp((step_ - 1.6) / 2.2, 0, 1));
    /* the vial goes down into the cabinet, then the pipette goes from it to the rack and back, filling one after another */
    const lower = mvEase(clamp(t / 4, 0, 1)); L.strain.position.set(-.3, lerp(1.16, .98, lower), lerp(-1.14, -1.3, lower)); const q = Math.max(0, t - 5) / 1.5, n = Math.min(10, Math.floor(q)), u = n >= 10 ? 1 : q - n, src = _cuV[0].set(-.3, 1.05, -1.3), v = L.vials[Math.min(9, n)], dst = v.getWorldPosition(_cuV[1]); dst.y += .07; const go = mvEase(u / .55), dip = u < .12 ? 1 - u / .12 : u > .6 ? Math.sin(clamp((u - .6) / .4, 0, 1) * Math.PI) : 0;
    L.pip.position.lerpVectors(src, dst, n >= 10 ? 0 : go); L.pip.position.y += .05 + Math.sin(go * Math.PI) * .06 - dip * .045; L.pip.rotation.z = -.18; for (let k = 0; k < 10; k++) { const f = k < n ? 1 : k === n && u > .68 ? (u - .68) / .32 : 0, l = L.vials[k].userData.lq; l.visible = f > .02; l.scale.y = Math.max(.02, f); l.position.y = .002 + .02 * f; }
    cureHold(L.chief, 'armR', _cuV[2].set(L.pip.position.x + .03, L.pip.position.y + .15, L.pip.position.z), 'R'); cureHold(L.chief, 'armL', _cuV[2].set(L.strain.position.x, L.strain.position.y + .03, L.strain.position.z), 'L');
    if (L.tech) { L.tech.g.updateMatrixWorld(true); ccdArm(L.tech.armR, _cuV[2].set(1.95, .97, -1.22), 4); ccdArm(L.tech.armL, _cuV[2].set(1.55, .97, -1.2), 4); } if (L.aide) { L.aide.g.updateMatrixWorld(true); ccdArm(L.aide.armR, _cuV[2].set(-1.75, 1.02, -1.25), 4); ccdArm(L.aide.armL, _cuV[2].set(-2.3, .97, -1.2), 4); }
    const s = C.sh; if (clip) { cam.fov = 30; cam.position.set(.6 - s * .03, 1.18, -.66); cam.lookAt(.1, 1.0, -1.3); } else if (i <= 0) { cam.fov = 42; cam.position.set(-2.6 + t * .12, 1.75, 1.9 - t * .05); cam.lookAt(0, 1.2, -1.3); } else if (i === 1) { cam.fov = 30; cam.position.set(.5, 1.34 - C.lt * .01, -.62); cam.lookAt(-.04, 1.06, -1.3); } else if (i === 2) { cam.fov = 34; cam.position.set(-1.5 + C.lt * .05, 1.6, -.1); cam.lookAt(.05, 1.25, -1.35); } else if (i === 3) { cam.fov = 32; cam.position.set(1.15, 1.72, .1 - C.lt * .03); cam.lookAt(2.05, 1.52, -1.7); } else { cam.fov = 40; cam.position.set(2.5 - C.lt * .08, 1.7, 1.5); cam.lookAt(.1, 1.2, -1.2); }
  } else { const s = C.sh; cam.fov = 30; cam.position.set(-.1 + Math.sin(s * .2) * .05, 1.5, 2.75 - s * .035); cam.lookAt(.26, 1.36, 0); if (N.who) { N.who.g.updateMatrixWorld(true); ccdArm(N.who.armR, _cuV[2].set(-.16, .95, .36), 5); ccdArm(N.who.armL, _cuV[2].set(.16, .95, .36), 5); if (N.who.head) N.who.head.rotation.x += Math.sin(t * 3.1) * .012; } }
  const S = news ? N.S : L.S; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (news || clip) { cureStrap(N, t, C.i >= 7 ? 'THE CITY WILL REOPEN WITHIN WEEKS' : clip ? 'MADE FROM A SINGLE VIAL' : 'SCIENTISTS CONFIRM A CURE'); const d = .3, h = 2 * d * Math.tan(cam.fov * Math.PI / 360), w = Math.min(h * cam.aspect, h * 1.9); if (N.strap.parent !== S) S.add(N.strap); N.strap.scale.setScalar(w); N.strap.position.set(0, -h / 2 + w * 180 / 1280 / 2 + h * .015, -d).applyMatrix4(cam.matrixWorld); N.strap.quaternion.copy(cam.quaternion); N.strap.visible = true; } else N.strap.visible = false;
  renderer.render(S, cam); return true;
}
/* weeks later: the living city, free to do as you like. Everything was rebuilt as the dead city, so the page starts afresh from
   a save made here (the same way a checkpoint loads) */
function cureEnd() {
  if (!CURE.on) return; const S = cureSave(); if (/\/out\//.test(location.pathname)) { CURE.on = false; console.log('T cure done: money ' + (S && S.money) + ' phase ' + (S && S.phase) + ' after ' + (S && !!S.after) + ' (restart skipped under tests)'); return; }
  try { sessionStorage.setItem('cp_load', '1'); sessionStorage.setItem('cp_menu', JSON.stringify({ name: G.name, dk: G.dk })); } catch (e) {} location.reload();
}
function cureSave() {
  for (let i = 0; i < INV.slots.length; i++) if (INV.slots[i] && INV.slots[i].vial) INV.slots[i] = null; AFTER.phase = 'won'; AFTER.vial = false; if (!CURE.paid) { CURE.paid = true; G.money += CURE.pay; } G.phase = 'free'; G.raidDone = true; G.ended = false; Object.assign(WANTED, { stars: 0, hot: false, cold: false }); P.hp = 100; P.alive = true;
  if (!saveGame('auto')) return null; const S = readSave(); Object.assign(S, { phase: 'free', raidDone: true, after: null, pre: null, cured: true, p: { x: 180, y: 0, z: 456.5, yaw: 0, hp: 100 } }); try { localStorage.setItem('cp_save', JSON.stringify(S)); } catch (e) {} return S;
}
{ const _as = applySave; applySave = function (S) { const r = _as(S); if (!S.cured) return r; $('fade').style.opacity = 1; G.firedRadio = true; G.hideT = null; G.preBlastT = null; setObj('Free roam. The city is open again. Your phone (J) has jobs, taxis and more.'); if (typeof respawnCard === 'function') later(.3, () => respawnCard('Five weeks later', `the city is open again · +${money(CURE.pay)}`)); later(3.4, () => { $('fade').style.opacity = 0; }); later(6, () => { if (!G.ended) saveGame('auto'); }); return r; }; } /* the save after that is an ordinary one */

// ---------------------------------------------------------------- per frame
{ const _at = aftermathTick; aftermathTick = function (dt) { _at(dt); if (!AFTER.phase) return; if (AFTER.dead) { deadDoorsTick(); wreckWarm(dt); shoveTick(dt); grabGuard(); wreckSpikes(); cpBeam(dt); } fallsTick(dt); };
  const _rr = respawnReset; respawnReset = function () { SHOVE.on = false; FALLS.lungs = 0; return _rr(); }; }
