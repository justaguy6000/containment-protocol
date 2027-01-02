'use strict';
// ======================================================================
//  Aftermath, part two: the army checkpoint as a real gate, the people in
//  it, the wrecked road to Helix, and the golf cart.
//   - CPG: a wall across the avenue with a powered double gate that opens
//     for you and shuts behind you; the other streets into the safe zone
//     are walled off. Soldiers shoot infected that come near, and nothing
//     that gets through lives long.
//   - The cast (cast.js) talks differently before, during and after.
//   - ROUTE: cars on their sides and roofs, fallen buildings, craters,
//     lamp posts, glass and nails, with a way through all along.
//   - The cart: 30% faster than you can sprint, no doors, soft tires.
//  Built once, when the dead city is (deadCitySwitch → buildCheckpoint).
// ======================================================================
const CPG = { open: 0, z0: 446, z1: 454, leaves: [], guards: [], people: [], t: 0, bark: 0, hornT: 0, msgT: 0, inside: true };
const inCamp = (x, z) => x < AFTER_CP.x - .4 && x > AFTER_CP.x - 46 && Math.abs(z - AFTER_CP.z) < 14;
const AFT_SEALS = []; /* the other ways in: every street that crosses the edge of the safe zone */
{ for (const x of [-45, 45, 135, 225, 315]) AFT_SEALS.push([x, 397, 'x']); for (const z of [540, 630, 720, 810, 900]) AFT_SEALS.push([AFTER_CP.x, z, 'z']); for (const z of [450, 540, 630, 720, 810, 900]) AFT_SEALS.push([-63, z, 'z']); }

// ---------- the wall ----------
/* a run of army T-walls (concrete, 3.6 m) along x or z, with a coil of razor wire on top */
function tWall(x, z, axis, a, b, wire) {
  const conc = MAT.precast || MAT.concrete, n = Math.max(1, Math.round((b - a) / 1.9)), w = (b - a) / n, ry = axis === 'x' ? 0 : Math.PI / 2;
  for (let i = 0; i < n; i++) { const t = a + w * (i + .5), px = axis === 'x' ? t : x, pz = axis === 'x' ? z : t, tilt = (bbHash(px, pz, 51) - .5) * .05; sbox(px, 0, pz, w - .05, .42, 1.15, conc, false, 2, ry); const g = new THREE.BoxGeometry(w - .06, 3.2, .3); g.rotateX(tilt); sgeo(g, conc, px, .42 + 1.6, pz, 0, ry, 0); }
  if (axis === 'x') solid(a, 0, z - .3, b, 3.6, z + .3, { cover: true }); else solid(x - .3, 0, a, x + .3, 3.6, b, { cover: true });
  if (wire !== false) for (let t = a + .3; t < b - .2; t += .42) sgeo(new THREE.TorusGeometry(.3, .014, 4, 10), MAT.galv || MAT.steel, axis === 'x' ? t : x, 3.9, axis === 'x' ? z : t, 0, ry + Math.PI / 2 + .5, 0);
}
function buildCamp() {
  const { x, z } = AFTER_CP, prev = scene, g = new THREE.Group(); g.name = 'checkpoint'; scene = g; const steel = MAT.dsteel || MAT.dark, tent = lam(0x5b6143, { roughness: .95 }), tent2 = lam(0x4b5136, { roughness: .95 }), crate = MAT.crate || MAT.wood;
  const lampAt = (lx, ly, lz) => CPG.lamps.push([lx, ly, lz]); CPG.lamps = [];
  try {
    tWall(x, z, 'z', z - 12.6, CPG.z0 - .5); tWall(x, z, 'z', CPG.z1 + .5, z + 12.6);
    for (const pz of [CPG.z0 - .25, CPG.z1 + .25]) { sbox(x, 0, pz, .7, 4.6, .5, steel, true, 2); sbox(x, 4.6, pz, .9, .25, .7, MAT.hazard || MAT.yellow, false, 1); } sbox(x, 4.35, z, .35, .35, CPG.z1 - CPG.z0, steel, false, 2);
    sign('CHECKPOINT 1 — QUARANTINE ZONE', x + .3, 4.95, z, Math.PI / 2, 7, .7, '#8a1c14', '#ffffff'); sign('SAFE ZONE — WEAPONS DOWN', x - .3, 4.95, z, -Math.PI / 2, 7, .7, '#1f4d33', '#ffffff');
    /* two watchtowers just inside, looking over the wall */
    for (const s of [-1, 1]) { const tx = x - 3, tz = z + s * 8.6; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sbox(tx + a * 1.1, 0, tz + b * 1.1, .18, 6.4, .18, steel, false, 2); solid(tx - 1.2, 0, tz - 1.2, tx + 1.2, 3.4, tz + 1.2, { cover: true });
      sbox(tx, 3.6, tz, 2.7, .16, 2.7, MAT.wood || steel, false, 2); LEVELS.push([tx - 1.35, tz - 1.35, tx + 1.35, tz + 1.35, 3.76]); for (const [a, b, w, d] of [[1.25, 0, .16, 2.6], [0, -1.25, 2.6, .16], [0, 1.25, 2.6, .16]]) sbox(tx + a, 3.76, tz + b, w, .95, d, tent, false, 1); sbox(tx, 6.4, tz, 3.1, .14, 3.1, tent2, false, 2);
      for (let y = .4; y < 3.6; y += .4) sbox(tx - 1.35, y, tz, .05, .05, .55, steel, false); for (const e of [-.28, .28]) sbox(tx - 1.35, 0, tz + e, .05, 4.4, .05, steel, false); lampAt(tx + 1.5, 6, tz); }
    /* Okafor's table: under an open canopy in the middle of the avenue, lit, with the kit laid out */
    const ox = x - 13, oz = z - 4.6; CPG.desk = [ox, oz]; for (const [a, b] of [[-2.4, -1.9], [2.4, -1.9], [-2.4, 1.9], [2.4, 1.9]]) sbox(ox + a, 0, oz + b, .1, 2.7, .1, steel, false); { const r = new THREE.BoxGeometry(5.4, .08, 2.3); r.rotateX(.2); sgeo(r, tent, ox, 2.9, oz + 1.05, 0, 0, 0); const q = new THREE.BoxGeometry(5.4, .08, 2.3); q.rotateX(-.2); sgeo(q, tent2, ox, 2.9, oz - 1.05, 0, 0, 0); }
    sbox(ox, 0, oz + .3, 3, .78, .85, crate, { cover: true }, 1); sbox(ox, .78, oz + .3, 3.1, .05, .95, tent2, false); for (let i = 0; i < 4; i++) sbox(ox - 1.1 + i * .7, .83, oz + .3, .42, .16 + (i % 2) * .1, .5, i % 2 ? steel : tent, false); sbox(ox - 2, 0, oz - 1.2, 1, .9, .8, crate, true, 1); sbox(ox - 2, .9, oz - 1.2, .8, .6, .6, crate, false, 1); sbox(ox + 1.9, 0, oz - 1.3, 1.1, .7, .8, tent, true, 1);
    sign('GEAR', ox, 2.25, oz + 2.0, 0, 1.6, .42, '#1f4d33', '#ffffff'); lampAt(ox, 2.6, oz + .2);
    /* first aid, cots, a cooking fire, trucks, sandbags */
    const mx = x - 20, mz = z + 5.4; for (const [a, b] of [[-2.2, -1.7], [2.2, -1.7], [-2.2, 1.7], [2.2, 1.7]]) sbox(mx + a, 0, mz + b, .1, 2.5, .1, steel, false); sbox(mx, 2.5, mz, 4.8, .1, 3.8, MAT.offwhite || tent, false, 2); sign('✚  FIRST AID', mx, 2.2, mz - 1.95, Math.PI, 2, .42, '#ffffff', '#b3261e'); lampAt(mx, 2.4, mz); for (const c of [-1.2, 1.2]) { sbox(mx + c, .35, mz + .6, .8, .08, 1.9, tent, false); solid(mx + c - .4, 0, mz - .35, mx + c + .4, .45, mz + 1.55); }
    for (const [cx, cz] of [[x - 30, z + 5.5], [x - 33, z + 6], [x - 36, z + 5.4]]) { sbox(cx, .3, cz, .8, .08, 1.9, tent, false); sbox(cx, .38, cz - .75, .5, .1, .3, MAT.offwhite || tent, false); solid(cx - .4, 0, cz - .95, cx + .4, .4, cz + .95); }
    for (const [sx, sz, r] of [[x + 5, z - 6.2, .3], [x + 5, z + 6.2, -.3]]) { const S = ASSETS.aft.sandbags; if (S) { const m = S.clone(); fitObj(m, 3, 0); m.position.set(sx, 0, sz); m.rotation.y = Math.PI / 2 + r; g.add(m); } solid(sx - .7, 0, sz - 1.4, sx + .7, 1.05, sz + 1.4, { cover: true }); }
    for (const [tx, tz, ry] of [[x - 27, z - 6, 0], [x - 37, z - 6.3, .06]]) { const U = ASSETS.aft.ural; if (U) { const m = U.clone(); fitObj(m, 7.4, 0); m.position.set(tx, 0, tz); m.rotation.y = ry; g.add(m); } solid(tx - 3.6, 0, tz - 1.4, tx + 3.6, 3, tz + 1.4, { cover: true }); }
    for (const [bx, bz] of [[x - 8, z + 5.6], [x - 26, z + 2.6], [x + 4, z + 4.4]]) { sgeo(new THREE.CylinderGeometry(.32, .32, .9, 12), MAT.dark || steel, bx, .45, bz); solid(bx - .32, 0, bz - .32, bx + .32, .9, bz + .32); const gl = new THREE.Sprite(glowMat()); gl.position.set(bx, 1.25, bz); gl.scale.setScalar(2.2); g.add(gl); (AFTER.fires = AFTER.fires || []).push({ x: bx, y: 1.3, z: bz, glow: gl, fumes: [], burn: true, barrel: true, t: rand(0, 9) }); }
    for (const [a, b, ax] of AFT_SEALS) { if (ax === 'x') tWall(a, b, 'x', a - 12.4, a + 12.4); else tWall(a, b, 'z', b - 12.4, b + 12.4); }
    flushBatches(g);
    /* the gate: two steel leaves that slide apart behind the wall */
    const len = (CPG.z1 - CPG.z0) / 2; for (const s of [-1, 1]) { const L = new THREE.Group(), add = (w, h, d, px, py, pz, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); L.add(o); }; add(.1, 3.5, len, 0, 1.95, 0, MAT.galv || steel); for (const y of [.25, 2, 3.65]) add(.2, .16, len, 0, y, 0, steel); for (const q of [-1, 0, 1]) add(.2, 3.5, .14, 0, 1.95, q * (len / 2 - .08), steel); add(.24, .5, len, 0, 1.05, 0, MAT.hazard || MAT.yellow);
      L.position.set(x - .55, 0, z + s * len / 2); g.add(L); CPG.leaves.push({ g: L, s, z0: z + s * len / 2, len, box: solid(x - .8, 0, Math.min(z, z + s * len), x - .3, 3.8, Math.max(z, z + s * len)) }); }
  } finally { scene = prev; }
  scene.add(g); AFTER.cp = g;
  const flood = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.6), toneMapped: false }); for (const [lx, ly, lz] of CPG.lamps) { const h = new THREE.Mesh(new THREE.BoxGeometry(.6, .16, .36), flood); h.position.set(lx, ly, lz); g.add(h); (AFTER.fires = AFTER.fires || []).push({ x: lx, y: ly - .3, z: lz, glow: h, fumes: [], burn: true, lamp: true, t: 0 }); }
}

// ---------- the people ----------
const CAST_POS = { okafor: [-13, -5.6, 0], torres: [-9.5, 2.6, 0], hale: [-20, 4.2, Math.PI], mason: [-3, -8.6, Math.PI / 2, 3.76], lind: [-3, 8.6, Math.PI / 2, 3.76], adeyemi: [-2.2, -3.4, Math.PI / 2], rosa: [-25, 1.4, .6], whitlock: [-30, 3.7, Math.PI], jamal: [-17, -1.6, -1.2], nina: [-33.6, 3.2, 2.6], walt: [-27.4, 3.4, 1.4] };
const CAST_LOOK = { okafor: 'armorer', torres: 'armorer', mason: 'armorer', lind: 'armorer', adeyemi: 'armorer', hale: 'sci' }, CAST_AV = { hale: 'Medical_Female_01', rosa: 'Female_Adult_01', whitlock: 'Business_Male_04', jamal: 'Male_Adult_08', nina: 'Business_Female_02', walt: 'Male_Adult_05', torres: 'Military_Male_04', mason: 'Military_Male_02', lind: 'Military_Male_02', adeyemi: 'Military_Male_04' };
function castPeople() {
  for (const k in CAST_POS) { const C = AFT_CAST[k], [dx, dz, h, y] = CAST_POS[k], army = CAST_LOOK[k] === 'armorer', x = AFTER_CP.x + dx, z = AFTER_CP.z + dz;
    const a = spawnActor({ look: CAST_LOOK[k] || 'civilian', name: C.name, team: army ? 'army' : 'civ', role: 'idle', x, z, h, hp: 9999, weapon: C.shoot ? 'rifle' : undefined, pose: C.shoot ? null : 'cross', app: { fem: /^(hale|rosa|nina)$/.test(k), avatar: CAST_AV[k] } });
    a.y = y || 0; a.home = [x, z, h]; a.cast = k; a.fixedY = y; CPG.people.push(a); if (C.shoot) CPG.guards.push({ a, C, cd: rand(.5, 2), z: k === 'adeyemi' ? CPG.z0 : 0 }); if (k === 'okafor') AFTER.sgt = a; }
  AFTER.soldiers = CPG.guards.map(q => q.a);
}
/* which lines fit right now */
function castMood() { return AFTER.vial ? 'vial' : AFTER.bites > 2 || AFTER.infected ? 'bitten' : AFTER.kit ? 'out' : 'pre'; }
function castTalk(a) {
  const C = AFT_CAST[a.cast], m = castMood(); G.talkTo = a; a.h = Math.atan2(P.x - a.x, P.z - a.z);
  a.said = a.said || {}; const L = C[m], i = (a.said[m] = (a.said[m] == null ? -1 : a.said[m]) + 1) % L.length; /* in turn, never the same twice running */
  const ask = () => C.q.map(([q, ans]) => [`"${q}"`, () => dlg(C.name, `"${ans}"`, ask())]).concat(castActs(a), [['Goodbye.', closeUI]]);
  if (a.cast === 'okafor' && !AFTER.kit) { dlg(C.name, `"${L[i]}"`, [['"I\'m ready."', loadoutTalk]].concat(ask())); return; }
  dlg(C.name, `"${L[i]}"`, ask());
}
/* the useful ones do something */
function castActs(a) {
  if (a.cast === 'okafor' && AFTER.kit) return [['Restock ammunition and medkits', () => { closeUI(); const K = AFTER.kit; G.mags[K.id] = Math.max(G.mags[K.id] || 0, K.mags); G.mags[K.side] = Math.max(G.mags[K.side] || 0, 3); refill(K.id); refill(K.side); G.ifak = Math.max(G.ifak || 0, 3); AU.ok(); toast('Magazines full, three medkits.', 2); }]];
  if (a.cast === 'hale') return [['Get patched up', () => { closeUI(); if (P.hp >= 100 && !P.legInjured) { toast('Nothing to patch up.', 1.5); return; } P.hp = 100; P.legInjured = false; P.armWound = 0; if (P.wounds) for (const z in P.wounds) P.wounds[z] = []; AU.ok(); toast(AFTER.bites ? 'Bandaged up. The bites are still there.' : 'Bandaged up.', 2); }]];
  if (a.cast === 'torres' && CART.V && CART.V.flats) return [['Ask for new tires on the cart', () => { closeUI(); if (!inCamp(CART.V.x, CART.V.z)) { toast('Bring the cart in through the gate first.', 2.5); return; } cartRepair(); }]];
  return [];
}
{ const _ot = openTalk; openTalk = function (a) { if (a && a.cast) { castTalk(a); return; } return _ot(a); };
  const _cc = canChat; canChat = function (a) { return !!(a && a.cast && !a.gone) || _cc(a); };
  const _lt = loadoutTalk; loadoutTalk = function () { if (AFTER.kit) { castTalk(AFTER.sgt); return; } _lt(); }; }
/* voices: one file, looked up by the words like every other line */
{ const _sl = speechLoad; let asked = false; speechLoad = function () { _sl(); if (asked || !AFTER.dead) return; asked = true; fetch('assets/voice/cast.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => { const add = () => { if (!SPEECH.idx) { setTimeout(add, 400); return; } for (const k in j) SPEECH.idx[k] = { x: ['cast', j[k][0], j[k][1]] }; }; add(); }).catch(() => { setTimeout(() => { asked = false; }, 5000); }); }; }

// ---------- the gate and its guards ----------
function gateTick(dt) {
  if (!CPG.leaves.length) return; const x = AFTER_CP.x, z = AFTER_CP.z, [px, pz] = playerXZ(), d = Math.hypot(px - x, Math.max(0, Math.abs(pz - z) - 3)), inside = px < x, speed = P.inCar && PCAR ? Math.abs(PCAR.v || 0) : 0, near = d < 7 + speed * .9 && Math.abs(pz - z) < 13;
  const want = near && (!!AFTER.kit || !inside) || (CPG.open > .3 && Math.abs(px - x) < 2.6 && Math.abs(pz - z) < 5) /* never shuts on you */; if (near && inside && !AFTER.kit && d < 4 && !(CPG.msgT > G.time)) { CPG.msgT = G.time + 6; toast('The gate stays shut until Sgt. Okafor has suited you up.', 3); }
  const was = CPG.open; CPG.open = clamp(CPG.open + (want ? dt / 1.1 : -dt / 1.5), 0, 1); if (was === 0 && CPG.open > 0) { AU.at(x, 3, z, () => { AU.tone(420, .22, 'square', .1); AU.tone(420, .22, 'square', .1, .4); AU.tone(70, 1.2, 'sawtooth', .16); }); } if (was > 0 && CPG.open === 0) { AU.at(x, 2, z, () => { AU.tone(60, .3, 'square', .3); AU.tone(900, .08, 'square', .08); }); if (inside && AFTER.kit && !CPG.inside) toast('The gate shuts behind you. You\'re safe in here.', 2.5); }
  if (CPG.open === 0 || CPG.open === 1) CPG.inside = inside; const e = CPG.open * CPG.open * (3 - 2 * CPG.open); for (const L of CPG.leaves) { L.g.position.z = L.z0 + L.s * L.len * .97 * e; L.box.off = CPG.open > .55; }
}
/* infected that come near the wall are shot; any that get inside are shot by everyone at once */
function guardTick(dt) {
  if (!CPG.guards.length) return; const [px, pz] = playerXZ(); if (Math.hypot(px - AFTER_CP.x, pz - AFTER_CP.z) > 150) return; const live = AFTER.inf.filter(q => q.alive && q.x < AFTER_CP.x + 55 && q.x > AFTER_CP.x - 60 && Math.abs(q.z - AFTER_CP.z) < 32);
  for (const g of CPG.guards) { const a = g.a; if (a.gone) continue; if (a.fixedY != null) a.y = a.fixedY; g.cd -= dt; if (!live.length) { a.aiming = false; continue; }
    let best = null, bd = 1e9; const ey = (a.y || 0) + 1.6; for (const q of live) { if (!q.alive) continue; const d = Math.hypot(q.x - a.x, q.z - a.z) - (q.x < AFTER_CP.x ? 40 : 0); if (d < bd && (q.x < AFTER_CP.x + 1.5 || los(a.x, ey, a.z, q.x, (q.y || 0) + 1.1, q.z))) { bd = d; best = q; } }
    if (!best) { a.aiming = false; continue; } a.aiming = true; a.aimAt = [best.x, (best.y || 0) + 1.2, best.z, G.time + .4]; a.h += angWrap(Math.atan2(best.x - a.x, best.z - a.z) - a.h) * Math.min(1, dt * 9); if (g.cd > 0) continue; const inn = best.x < AFTER_CP.x + 14; /* at the gate or through it: no mercy */ g.cd = inn ? rand(.12, .22) : rand(.3, .8);
    const hit = Math.random() < (inn ? .95 : .72), tx = best.x + (hit ? 0 : rand(-.8, .8)), ty = (best.y || 0) + (hit ? 1.35 : rand(.3, 2)), tz = best.z + (hit ? 0 : rand(-.8, .8)), mv = actorMuzzle(a), sx = mv.x, sz = mv.z; tracer(sx, mv.y, sz, tx, ty, tz, 0xfff2c0); muzzle(sx, mv.y, sz); const pd = Math.hypot(px - a.x, pz - a.z); AU.at(a.x, ey, a.z, () => AU.shot(clamp(1 - pd / 110, .05, .7) * .8, .15));
    if (hit) { bloodBurst(tx, ty, tz, tx - sx, ty - ey, tz - sz, 1.4, best.y || 0); best.hp -= inn ? 90 : rand(30, 60); best.alerted = 4; if (best.hp <= 0) { killInfected(best); CPG.kills = (CPG.kills || 0) + 1; } }
    if (!(CPG.bark > G.time) && pd < 45) { CPG.bark = G.time + rand(5, 9); castShout(a, pick(g.C.shoot)); } }
}
/* a call across the camp: placed where they stand, over the radio if need be */
function castShout(a, t) { const e = SPEECH.idx && SPEECH.idx[speechKey(t)], v = e && e.x; SPEECH.skip = true; try { say(a.name, t, false, 2); } finally { SPEECH.skip = false; } if (v && AU.ctx && VIDEO.speech !== false) voicePack(v[0]).then(pk => sndBuf(voiceSlice(pk, v[1], v[2]), a.x, a.z, 1.3, 60)).catch(() => {}); }

/* walk past someone in the camp and they say something of their own, one person at a time */
function campTalkTick() {
  if (CPG.sayT > G.time || G.ui || !inCamp(P.x, P.z) || (typeof speechBusy === 'function' && speechBusy())) return;
  const a = CPG.people.filter(q => !q.gone && !(q.passT > G.time) && !q.aiming && Math.hypot(q.x - P.x, q.z - P.z) < 4.5).sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z))[0]; if (!a) return;
  const L = AFT_CAST[a.cast][castMood()], i = a.passI = ((a.passI == null ? L.length : a.passI) + 1) % L.length; a.passT = G.time + 45; CPG.sayT = G.time + 7; castShout(a, L[i]);
}

// ---------- the wrecked road to Helix ----------
const ROUTE = { pts: [[392, 450], [450, 450], [450, 225], [45, 225], [45, 52]], spikes: [], built: false, n: {} };
/* the point s metres along it, the way it runs, and its left */
function routeAt(s) { for (let i = 0; i + 1 < ROUTE.pts.length; i++) { const [ax, az] = ROUTE.pts[i], [bx, bz] = ROUTE.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (s <= L) { const ux = (bx - ax) / L, uz = (bz - az) / L; return { x: ax + ux * s, z: az + uz * s, ux, uz, nx: uz, nz: -ux, corner: Math.min(s, L - s) }; } s -= L; } return null; }
const ROUTE_LEN = ROUTE.pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - ROUTE.pts[i][0], p[1] - ROUTE.pts[i][1]), 0);
function nearRoute(x, z, r) { for (let i = 0; i + 1 < ROUTE.pts.length; i++) { const [ax, az] = ROUTE.pts[i], [bx, bz] = ROUTE.pts[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true; } return false; }
/* a car as wreckage: turned by yaw, then rolled onto its side (1) or its roof (2), or just burnt out (0) */
function wreckCar(x, z, yaw, how, r, type) {
  const S = VSPEC[type], K = vehicleParts(type).geos, roll = [0, Math.PI / 2, Math.PI][how], roof = Math.max(...S.cab.map(p => p[1])), y = [-.12, S.w / 2, roof][how], burnt = r(0, 1) < .4, paint = burnt ? (MAT.dark || MAT.black) : pick(MAT.paint);
  for (const ch in K) sgeo(K[ch], ch === 'paint' ? paint : KM[ch], x, y, z, 0, yaw, roll); const c = Math.cos(roll), s = Math.sin(roll), W = wheelGeos(); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { if (r(0, 1) < .3) continue; const lx = sx * (S.w / 2 - .14), ly = S.wr, X = lx * c - ly * s, Y = lx * s + ly * c, Z = sz * S.wb; for (const ch in W) sgeo(W[ch], KM[ch], x + X * Math.cos(yaw) + Z * Math.sin(yaw), y + Y, z - X * Math.sin(yaw) + Z * Math.cos(yaw), 0, yaw, roll, S.wr); }
  const a = Math.abs(Math.sin(yaw)) > .7, hl = S.l / 2, hw = how === 1 ? roof / 2 + .1 : S.w / 2; solid(x - (a ? hl : hw), 0, z - (a ? hw : hl), x + (a ? hl : hw), [1.35, S.w, 1.35][how], z + (a ? hw : hl), { cover: true }); return burnt;
}
/* a heap of broken concrete with bars sticking out */
function rubbleHeap(x, z, w, d, h, r) { const conc = [MAT.concrete, MAT.precast || MAT.concrete, MAT.brick || MAT.concrete]; for (let i = 0; i < 16; i++) { const u = r(-.5, .5), v = r(-.5, .5), k = 1 - Math.max(Math.abs(u), Math.abs(v)) * 1.7, g = new THREE.BoxGeometry(r(.8, 2.6), r(.25, .7), r(.7, 2.2)); sgeo(g, pick(conc), x + u * w, Math.max(.1, h * k * .8), z + v * d, r(-.5, .5), r(0, 3), r(-.5, .5)); } for (let i = 0; i < 7; i++) sgeo(new THREE.CylinderGeometry(.018, .018, r(1, 2.4), 4), MAT.dark || MAT.steel, x + r(-.35, .35) * w, h * .7, z + r(-.35, .35) * d, r(-.8, .8), 0, r(-.8, .8)); solid(x - w * .42, 0, z - d * .42, x + w * .42, h * .8, z + d * .42, { cover: true }); }
/* a real building from the city's own set, down on its side along the kerb, half sunk in its own rubble */
function fallenBuilding(p, side, r) {
  const L = [].concat(BLIB.sets.midcity || [], BLIB.sets.brownstone || []).filter(e => e.h > 9 && e.h < 26 && e.d < 22); const yaw = Math.atan2(p.ux, p.uz); /* local z runs along the road */ let len = 15, high = 5;
  if (L.length) { const e = L[Math.floor(r(0, L.length - .01))], k = clamp(9.5 / Math.max(e.w, e.d * .7), .5, 1), lat = side * 9.6; len = e.h * k; high = Math.min(6, e.d * k * .55); const M = new THREE.Matrix4().makeTranslation(p.x + p.nx * lat, -e.d * k * .22, p.z + p.nz * lat).multiply(new THREE.Matrix4().makeRotationY(yaw + r(-.07, .07))).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - r(.03, .1))).multiply(new THREE.Matrix4().makeTranslation(0, -e.h * k / 2, e.d * k / 2 - e.d * k * .5)).multiply(new THREE.Matrix4().makeScale(k, k, k)); for (const q of e.parts) batchGeo(q.geo, q.mat, M); }
  const ax = Math.abs(p.ux) > .5, hx = ax ? len / 2 : 4.6, hz = ax ? 4.6 : len / 2, cx = p.x + p.nx * side * 9.4, cz = p.z + p.nz * side * 9.4; solid(cx - hx, 0, cz - hz, cx + hx, high, cz + hz, { cover: true });
  for (const e of [-1, 1]) rubbleHeap(p.x + p.ux * e * (len / 2 + 1) + p.nx * side * 7.4, p.z + p.uz * e * (len / 2 + 1) + p.nz * side * 7.4, 6, 5, 2.2, r); for (let i = 0; i < 9; i++) { const u = r(-.6, .6) * len, l = side * r(2.4, 5); sgeo(new THREE.BoxGeometry(r(.4, 1.3), r(.15, .4), r(.4, 1.2)), MAT.concrete, p.x + p.ux * u + p.nx * l, .12, p.z + p.uz * u + p.nz * l, r(-.2, .2), r(0, 3), r(-.2, .2)); }
}
function buildRoute() {
  if (ROUTE.built) return; ROUTE.built = true; const rnd = seeded(8842), r = (a, b) => a + (b - a) * rnd(), keep = Math.random; Math.random = rnd; const g = new THREE.Group(), prev = scene; g.name = 'route'; scene = g; const N = ROUTE.n = { cars: 0, side: 0, roof: 0, buildings: 0, heaps: 0, posts: 0, spikes: 0 };
  try {
    let side = 1, k = 0; for (let s = 24; s < ROUTE_LEN - 14; s += r(9, 13), k++) { const p = routeAt(s); if (!p) break; if (p.corner < 11) continue; side = -side; /* what blocks one side leaves the other open, at least 5 m */
      const at = (l, u) => [p.x + p.nx * l + p.ux * (u || 0), p.z + p.nz * l + p.uz * (u || 0)], yaw = Math.atan2(p.ux, p.uz), kind = k % 7;
      if (kind === 3 && p.corner > 20) { fallenBuilding(p, side, r); N.buildings++; s += 9; }
      else if (kind === 1 || kind === 5) { const [x, z] = at(side * r(4.6, 5.8)); rubbleHeap(x, z, r(4, 6), r(4, 6), r(1.2, 2.4), r); N.heaps++; }
      else { const how = kind === 0 ? 2 : kind === 2 ? 1 : r(0, 1) < .3 ? 0 : r(0, 1) < .5 ? 1 : 2, [x, z] = at(side * r(3.9, 5.4)), quarter = r(0, 1) < .5 ? 0 : Math.PI / 2; const burnt = wreckCar(x, z, yaw + quarter + r(-.25, .25), how, r, pick(['sedan', 'sedan', 'suv', 'van'])); N.cars++; if (how === 1) N.side++; if (how === 2) N.roof++;
        if (burnt) { sgeo(new THREE.PlaneGeometry(6.5, 6.5), sootMat(), x, .03, z, -Math.PI / 2, 0, r(0, 3)); if (r(0, 1) < .55) { const gl = new THREE.Sprite(glowMat()); gl.position.set(x, 1.2, z); gl.scale.setScalar(3); g.add(gl); const F = { x, y: 1.2, z, glow: gl, fumes: [], burn: true, barrel: true, t: r(0, 9) }; for (let i = 0; i < 4; i++) { const q = new THREE.Sprite(fumeMat()); q.userData = { k: i / 4 }; q.position.set(x, 1, z); g.add(q); F.fumes.push(q); } (AFTER.fires = AFTER.fires || []).push(F); } } }
      if (k % 4 === 1) { const [x, z] = at(-side * 7.2, 3); sgeo(new THREE.CylinderGeometry(.07, .12, 7.4, 8), MAT.dark || MAT.steel, x - p.nx * -side * 2.4, .16, z - p.nz * -side * 2.4, Math.PI / 2, yaw + Math.PI / 2 + r(-.3, .3), 0); N.posts++; } /* a street lamp across the pavement */
      if (k % 5 === 2) { const l = -side * r(1.5, 3.4), [x, z] = at(l, 4); ROUTE.spikes.push([x, z, 1.3]); for (let i = 0; i < 26; i++) { const q = r(0, TAU), d = Math.sqrt(r(0, 1)) * 1.4; sgeo(new THREE.BoxGeometry(r(.04, .16), .015, r(.03, .12)), i % 3 ? (MAT.chrome || MAT.steel) : (MAT.dark || MAT.steel), x + Math.cos(q) * d, .03, z + Math.sin(q) * d, 0, r(0, 3), 0); } N.spikes++; } /* broken glass and nails: bad for tires */
      for (let i = 0; i < 5; i++) { const [x, z] = at(r(-7.5, 7.5), r(-5, 5)); sgeo(new THREE.BoxGeometry(r(.2, .9), r(.08, .28), r(.2, .8)), pick([MAT.concrete, MAT.brick || MAT.concrete]), x, .08, z, r(-.2, .2), r(0, 3), r(-.2, .2)); }
      if (k % 2) { const [x, z] = at(r(-6, 6), r(-4, 4)); sgeo(new THREE.PlaneGeometry(r(4, 9), r(.5, 1.4)), crackMat(), x, -.03, z, -Math.PI / 2, 0, r(0, 3)); } if (k % 3 === 0) { const [x, z] = at(r(-5, 5), r(-4, 4)); sgeo(new THREE.PlaneGeometry(r(1, 2.6), r(1, 2.6)), bloodMat(), x, -.028, z, -Math.PI / 2, 0, r(0, 3)); }
      if (k % 9 === 4) { const [x, z] = at(side * 2.2, -5), c = new THREE.CircleGeometry(2.1, 18); sgeo(c, holeMat(), x, -.027, z, -Math.PI / 2, 0, 0); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; sgeo(new THREE.BoxGeometry(r(.4, .9), r(.12, .3), r(.3, .7)), MAT.asphalt || MAT.concrete, x + Math.cos(q) * 2.3, .08, z + Math.sin(q) * 2.3, r(-.3, .3), q, r(-.3, .3)); } } } /* a crater */
    /* painted arrows at the turns */
    for (const [x, z, ry, t] of [[441, 441.5, -Math.PI / 2, '← HELIX INSTITUTE'], [441.5, 216, 0, 'HELIX INSTITUTE →'], [54, 216.5, Math.PI / 2, 'HELIX →']]) { sbox(x, 0, z, .12, 2.2, .12, MAT.dark || MAT.steel, false); sign(t, x, 1.9, z, ry, 3.2, .6, '#c9551c', '#ffffff'); }
    flushBatches(g);
  } finally { scene = prev; Math.random = keep; }
  scene.add(g); ROUTE.g = g;
}

// ---------- the golf cart ----------
VSPEC.golf = { w: 1.24, l: 2.5, wr: .24, wb: .84, prof: [[-1.2, .3], [1.2, .3], [1.22, .45], [1.1, .62], [-1.1, .62], [-1.22, .45]], cab: [[.75, .62], [.6, 1.85], [-.7, 1.85], [-.8, .62]] };
const CART = { V: null };
/* how fast you can sprint right now, with what you carry */
const sprintSpeed = () => 4.3 * mobility() * (1 + SPRINT * (P.sprintMul || 1));
function buildCart(x, z, h) {
  const sv = ASSETS.veh; ASSETS.veh = null; let V; try { V = makeVehicle('golf', 0xe9ece6); } finally { ASSETS.veh = sv; } for (const o of V.g.children.slice()) if (!V.wheels.includes(o)) o.visible = false, o.userData.keepHidden = true;
  const B = new THREE.Group(), cream = new THREE.MeshStandardMaterial({ color: lin(0xe9e6da), roughness: .35, metalness: .1 }), green = new THREE.MeshStandardMaterial({ color: lin(0x2f5d3a), roughness: .4, metalness: .15 }), seat = new THREE.MeshStandardMaterial({ color: lin(0x6b4a30), roughness: .7 }), dk = new THREE.MeshStandardMaterial({ color: lin(0x23262a), roughness: .6, metalness: .3 });
  const add = (geo, m, px, py, pz, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; o.userData.cart = true; B.add(o); return o; }, bx = (w, hh, d) => new THREE.BoxGeometry(w, hh, d);
  add(bx(1.14, .1, 2.3), dk, 0, .34, 0); add(bx(1.18, .42, .5), green, 0, .58, .98, -.22); add(bx(1.12, .5, .08), green, 0, .68, .72, .2); add(bx(1.18, .34, 1.05), green, 0, .52, -.66); /* floor, nose, dash, rear body */
  add(bx(1.08, .13, .5), seat, 0, .77, -.28); add(bx(1.08, .46, .1), seat, 0, 1.06, -.56, -.15); add(bx(1.0, .06, .55), dk, 0, .74, -.95); for (const s of [-1, 1]) { add(bx(.04, .24, .5), dk, s * .5, .86, -.95); add(bx(.05, .05, .34), dk, s * .54, .9, -.3); } add(bx(1.0, .24, .04), dk, 0, .86, -1.2); /* bench, back rest, bag rack */
  for (const s of [-1, 1]) { const P0 = (z0, z1, y0, y1) => { const L = Math.hypot(z1 - z0, y1 - y0); add(new THREE.CylinderGeometry(.018, .018, L, 7), dk, s * .54, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0)); }; P0(.78, .52, .8, 1.86); P0(-.78, -.66, .7, 1.86); add(new THREE.CylinderGeometry(.075, .075, .05, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.9), toneMapped: false }), s * .4, .62, 1.24, Math.PI / 2 - .2); add(bx(.09, .05, .03), MAT.redglow || dk, s * .46, .58, -1.2); }
  add(bx(1.26, .05, 1.6), cream, 0, 1.89, -.08); add(bx(1.2, .03, 1.5), dk, 0, 1.85, -.08); { const w = add(bx(1.06, .72, .02), (MAT.glass || dk).clone(), 0, 1.34, .66, -.24); w.castShadow = false; } /* roof, windscreen */
  const wheel = add(new THREE.TorusGeometry(.17, .017, 7, 20), dk, .27, 1.0, .4, -.95); add(new THREE.CylinderGeometry(.02, .02, .42, 7), dk, .27, .86, .55, .62); V.g.add(B); V.wheelMesh = wheel;
  Object.assign(V, { x, z, h, golf: true, owned: true, hudName: 'Golf cart', dmg: 0, flats: 0, y: 0, _eye: { y: 1.42, z: -.2, x: .27 } }); for (const t of V.tires) t.flat = false; placeVehicle(V); VEH.push(V); CART.V = V; return V;
}
/* a tire goes: it sags, the cart pulls to that side and gets slower with every one */
function popTire(V, t) { if (!V || !V.golf) return false; t = t || pick(V.tires.filter(q => !q.flat)); if (!t || t.flat) return false; t.flat = true; V.flats++; t.m.scale.y = t.m.scale.x * .62; t.m.position.y = V.g.userData.wy = .24 * .66; AU.at(V.x, .3, V.z, () => { AU.tone(180, .16, 'square', .35); AU.tone(70, .3, 'sawtooth', .2); }); emit('dust', V.x, .2, V.z, 8, 0, .8, 0, 1.4); debris('chip', V.x, .3, V.z, 6, .05, 3, 0, .6, 0, [0x161616, 0x222222]); V.v *= .7; toast(V.flats >= 4 ? 'All four tires are gone. It barely crawls.' : `A tire bursts! (${4 - V.flats} left) Torres can fix it at the checkpoint.`, 3); return true; }
function cartRepair() { const V = CART.V; for (const t of V.tires) { t.flat = false; t.m.scale.y = t.m.scale.x; t.m.position.y = .24; } V.flats = 0; V.dmg = 0; AU.at(V.x, .5, V.z, () => { for (let i = 0; i < 5; i++) AU.tone(rand(500, 900), .06, 'square', .08, i * .13); }); toast('Four new tires. Try not to waste them.', 2.5); }
const cartMax = V => Math.max(2.2, sprintSpeed() * 1.3 * Math.pow(.72, V.flats)); /* 30% faster than you, 28% less for each flat */
function cartTick(dt) {
  const V = CART.V; if (!V || V.gone) return; const on = P.inCar === V; if (V.wheelMesh) V.wheelMesh.rotation.y = (V.steer || 0) * 2.2; if (!on) return; const v = Math.abs(V.v || 0);
  if (V.flats && v > .5) { let pull = 0; for (const t of V.tires) if (t.flat) pull += Math.sign(t.lx); V.h += pull * .05 * Math.min(1, v / 5) * dt * 2; P.kick = (P.kick || 0) + Math.sin(G.time * 26) * .0012 * V.flats; if (v > 3 && Math.random() < dt * 9) emit('spark', V.x + rand(-.5, .5), .06, V.z + rand(-.8, .8), 2, -Math.sin(V.h) * 2, 1, -Math.cos(V.h) * 2, .7); }
  if (v > 2.5 && !(V.spikeT > G.time)) for (const [x, z, R] of ROUTE.spikes) if (Math.hypot(V.x - x, V.z - z) < R + .5) { V.spikeT = G.time + 1.2; if (Math.random() < .7) popTire(V); break; }
}
/* anything on wheels hitting the infected; a cart is too light to go through many of them */
function runOverTick(dt) {
  if (!P.inCar || !PCAR || !AFTER.inf.length) return; const V = PCAR, v = V.v || 0; if (Math.abs(v) < 2.5) return; const s = Math.sin(V.h), c = Math.cos(V.h), hl = (V.l || 4.6) / 2 + .35, hw = (V.w || 1.9) / 2 + .3;
  for (const q of AFTER.inf) { if (!q.alive || q.hitT > G.time) continue; const dx = q.x - V.x, dz = q.z - V.z, a = dx * s + dz * c, o = dx * c - dz * s; if (Math.abs(a) > hl || Math.abs(o) > hw) continue; q.hitT = G.time + .8; q.hp -= Math.abs(v) * (V.golf ? 11 : 22); q.x += s * Math.sign(v) * 1.3 + c * Math.sign(o || 1) * .9; q.z += c * Math.sign(v) * 1.3 - s * Math.sign(o || 1) * .9; V.v *= V.golf ? .62 : .9; V.dmg = (V.dmg || 0) + 1; P.kick = (P.kick || 0) + .08; sfx('punch', q.x, q.z, 1, 40); bloodBurst(q.x, 1, q.z, s * v, .4, c * v, 1.4, 0); if (q.grab) endGrab(q); if (q.hp <= 0) killInfected(q); else { q.state = 'chase'; q.alerted = 8; } }
}

// ---------- hook-up ----------
buildCheckpoint = function () { if (AFTER.cp) return; buildCamp(); castPeople(); buildRoute(); buildCart(AFTER_CP.x - 8.5, AFTER_CP.z + 3.6, Math.PI / 2); addInteract(CPG.desk[0], 1.3, CPG.desk[1] + .9, '', () => castTalk(AFTER.sgt), { r: 2.8, cond: () => !AFTER.kit, dyn: () => 'Talk to Sgt. Okafor — get suited up' }); };
AFTER.nearRoute = (x, z) => nearRoute(x, z, 10.5);
{ const _at = aftermathTick; aftermathTick = function (dt) { _at(dt); if (!AFTER.dead) return; gateTick(dt); guardTick(dt); campTalkTick(); cartTick(dt); runOverTick(dt); };
  const _ia = infAttack; infAttack = function (z_) { if (P.inCar && PCAR && PCAR.golf && Math.random() < .3) { popTire(PCAR); return; } _ia(z_); }; /* they claw at the wheels too */
  const _is = infShoot; infShoot = function (z_, d) { _is(z_, d); if (P.inCar && PCAR && PCAR.golf && Math.random() < .22) popTire(PCAR); };
  const _dc = deformCar; deformCar = function (V, dx, dz, k, hy) { if (V && V.golf) { if (hy == null && k > 5) { V.dmg = Math.min(60, (V.dmg || 0) + k); if (k > 7 && Math.random() < .5) popTire(V); } return; } _dc(V, dx, dz, k, hy); };
  const _sg = startGrab; startGrab = function (z_) { if (P.inCar) { biteHit(z_.T.dmg, 'They dragged you out of the cart.', true); return; } _sg(z_); }; }
