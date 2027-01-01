'use strict';
// ======================================================================
//  Streets & policing:
//  - Traffic lights at every junction in Market, Civic and Downtown, all on one clock (39 s cycle, green
//    wave). Ordinary traffic stops at red; downtown's packed traffic uses the same lights (ambient.js).
//  - Patrol cars cruise every district (downtown: a share of the lane traffic are police cars). They
//    notice a wanted suspect or a crime in front of them and switch straight into a pursuit.
//  - Reckless driving (speeding, sidewalks, red lights, crashes, hitting people) earns stars, but only if
//    a patrol officer sees it or a civilian witness decides to call it in (a chance per witness).
//  - Vehicles hurt: a moving car that hits you on foot does damage by speed; your car hits people.
// ======================================================================
const SIG_CYCLE = 39;
const sigClock = () => (typeof G !== 'undefined' && G ? G.time : 0);
const sigIdx = v => Math.round((v - 450) / 90);
function sigOff(x, z) { return (((sigIdx(x) + sigIdx(z)) * 4.1) % SIG_CYCLE + SIG_CYCLE) % SIG_CYCLE; }
// 0 green, 1 amber, 2 red for traffic moving along `axis` ('x' east–west, 'z' north–south)
function sigLight(axis, off) {
  const t = (sigClock() + off) % SIG_CYCLE;
  if (axis === 'x') return t < 16 ? 0 : t < 18.5 ? 1 : 2;
  return t >= 19.5 && t < 35.5 ? 0 : t >= 35.5 && t < 38 ? 1 : 2;
}
const SIG_DISTRICTS = ['stores', 'commerce', 'downtown', 'lab'];
function sigJunction(x, z) { // the signalled junction containing (x, z), or null
  const d = districtAt(x, z); if (!SIG_DISTRICTS.includes(d)) return null; const D = d === 'lab' ? { xr: ROADS, zr: ROADS } : DISTRICTS[d];
  const rx = nearestLine(D.xr, x), rz = nearestLine(D.zr, z); if (d === 'lab' && (Math.abs(rx) > 300 || Math.abs(rz) > 300)) return null; /* the Helix District's lights are on its inner junctions */
  return Math.abs(x - rx) < 8.2 && Math.abs(z - rz) < 8.2 ? { x: rx, z: rz, d } : null;
}
// should this (non-ambient) car stop for a light? looks 9 m ahead for a junction it is not yet inside
function trafficRed(V) {
  if (V.lightsOn || V.pursuer || V.amb) return false;
  const fx = Math.sin(V.h), fz = Math.cos(V.h), J = sigJunction(V.x + fx * 9, V.z + fz * 9);
  if (!J || sigJunction(V.x, V.z)) return false;
  const axis = Math.abs(fx) > Math.abs(fz) ? 'x' : 'z', l = sigLight(axis, sigOff(J.x, J.z));
  if (l === 2) return true;
  if (l === 1) { const d = Math.max(Math.abs(V.x - J.x), Math.abs(V.z - J.z)) - 8.2; return d > (V.cur || V.v || 0) * (V.cur || V.v || 0) / 10 + .5; } // amber: stop if you comfortably can
  return false;
}
// the signal heads (downtown's come from ambient.js while it runs): one instanced mesh per district
const SIGNALS = { meshes: {}, t: 0 };
function buildSignals(d) {
  const D = DISTRICTS[d], list = [], g = new THREE.BoxGeometry(.2, .2, .06);
  for (const x of D.xr) for (const z of D.zr) { const off = sigOff(x, z);
    for (const [sx, sz] of [[1, 1], [-1, -1]]) { const px = x + sx * 9.2, pz = z + sz * 9.2;
      list.push({ x: px, y: 4.45, z: pz - sz * .2, ry: 0, axis: 'z', off }); list.push({ x: px - sx * .2, y: 4.45, z: pz, ry: Math.PI / 2, axis: 'x', off }); } }
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ toneMapped: false }), list.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
  const M = new THREE.Matrix4(); list.forEach((s, i) => { M.makeRotationY(s.ry).setPosition(s.x, s.y, s.z); m.setMatrixAt(i, M); }); m.frustumCulled = false;
  scene.add(m); return SIGNALS.meshes[d] = { m, list };
}
function signalsTick(dt) {
  SIGNALS.t -= dt; if (SIGNALS.t > 0) return; SIGNALS.t = .2;
  const hidden = typeof INTERIOR !== 'undefined' && INTERIOR.on;
  for (const d of SIG_DISTRICTS) { if (d === 'lab') continue; /* the Helix District has its own signal heads (world.js) */
    const on = !hidden && !!DIST.built[d + '|base'] && !(d === 'downtown' && typeof AMB !== 'undefined' && AMB.signals && AMB.group && AMB.group.visible);
    let S = SIGNALS.meshes[d]; if (!S && on) S = buildSignals(d); if (!S) continue; S.m.visible = on; if (!on) continue;
    const a = S.m.instanceColor.array; S.list.forEach((s, i) => { const l = sigLight(s.axis, s.off), c = l === 0 ? [.1, 2.6, .5] : l === 1 ? [3, 1.6, .1] : [3, .15, .1]; a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }); S.m.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- patrol cars
const PATROL = { t: 0 };
function spawnPatrols(id, rec, n) {
  const D = DISTRICTS[id]; if (!D.xr) return;
  for (let k = 0; k < n; k++) {
    const i = Math.floor(Math.random() * (D.xr.length - 2)), j = Math.floor(Math.random() * (D.zr.length - 1));
    const c = [[D.xr[i], D.zr[j]], [D.xr[i + 2], D.zr[j]], [D.xr[i + 2], D.zr[j + 1]], [D.xr[i], D.zr[j + 1]]], dirn = Math.random() < .5 ? c : c.slice().reverse();
    const pts = laneOffset([dirn[3], ...dirn, dirn[0]], 3.4).slice(1, 5);
    const V = makeVehicle(Math.random() < .75 ? 'police' : 'interceptor'); V.path = new Path(pts, 10, true); V.s = rand(0, V.path.len); V.spd = rand(8, 10.5); V.cur = V.spd;
    V.traffic = true; V.occupied = true; V.patrol = true; V.lightsOn = false;
    const p = V.path.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); TRAFFIC.push(V); rec.vehicles.push(V);
  }
}
const isPatrol = V => V && V.patrol && !V.pursuer && !V.gone && V !== PCAR;
// a patrol car turns into a pursuit car (lights, siren, follows you like any other pursuer)
function patrolEngage(V, why) {
  if (!isPatrol(V)) return;
  if (V.amb && typeof AMB !== 'undefined') { const c = V.amb; AMB.carProm.delete(c); c.V = null; ambRemoveCar(c); V.amb = null; }
  const i = TRAFFIC.indexOf(V); if (i >= 0) TRAFFIC.splice(i, 1);
  V.traffic = false; V.patrol = false; V.pursuer = true; V.lightsOn = true; V.stuckT = 0; V.idx = PURSUERS.length; V.depot = 'station'; V.v = Math.max(V.v || 0, 6); PURSUERS.push(V);
  if (why) say('Patrol unit', why, true, 3);
}
function patrolCars() { return VEH.filter(isPatrol); }
// can a patrol officer (in a car, or on foot) see this spot?
function copWitness(x, z, r) {
  for (const V of VEH) if (isPatrol(V) && V.g.visible && Math.abs(V.x - x) < r && Math.abs(V.z - z) < r && Math.hypot(V.x - x, V.z - z) < r && los(V.x, 2.1, V.z, x, 1.2, z)) return V;
  for (const a of ACTORS) if (a.alive && !a.gone && !a.downed && a.team === 'police' && Math.hypot(a.x - x, a.z - z) < r && los(a.x, 1.6, a.z, x, 1.2, z)) return a;
  return null;
}
function patrolTick(dt) {
  PATROL.t -= dt; if (PATROL.t > 0) return; PATROL.t = .4;
  if (!G || G.ended || G.arrest || (typeof INTERIOR !== 'undefined' && INTERIOR.on)) return;
  const [px, pz] = playerXZ();
  for (const V of VEH) {
    if (!isPatrol(V) || !V.g.visible) continue; const d = Math.hypot(V.x - px, V.z - pz); if (d > 55) continue;
    if (!los(V.x, 2.1, V.z, px, 1.2, pz)) continue; /* from above its own roof */
    const disg = typeof isDisguised === 'function' && isDisguised() && !P.inCar;
    if (WANTED.hot && !disg) { patrolEngage(V, `Patrol unit has eyes on ${G.name}. In pursuit!`); continue; }
    if (WANTED.cold && !disg && d < 25 && Math.random() < .35) { WANTED.cold = false; WANTED.hot = true; WANTED.lastSeen = G.time; WANTED.lastPos = [px, pz]; toast('A patrol car recognised you!', 3); patrolEngage(V, `That's ${G.name}! Pursuing.`); if (!G.rogue) goRogue('wanted'); }
  }
}

// ---------------------------------------------------------------- reckless driving
const RECK = { cd: 0, speedT: 0, walkT: 0, inJ: null, pend: 0 };
const RECK_DESC = { speed: 'speeding', sidewalk: 'driving on the sidewalk', red: 'running a red light', crash: 'reckless driving', hitped: 'a hit and run', killped: 'vehicular homicide' };
function civWitnesses(x, z, r) {
  let n = 0;
  for (const a of ACTORS) if (a.alive && !a.gone && !a.downed && a.team === 'civ' && Math.abs(a.x - x) < r && Math.abs(a.z - z) < r && Math.hypot(a.x - x, a.z - z) < r && n < 12 && los(a.x, 1.6, a.z, x, 1.2, z)) n++;
  if (typeof AMB !== 'undefined' && AMB.peds) for (const p of AMB.peds) if (!p.dead && !p.a && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) n += .5;
  for (const V of VEH) if (V.traffic && !V.patrol && V !== PCAR && Math.abs(V.x - x) < r * .8 && Math.abs(V.z - z) < r * .8) n += .5; // other drivers
  return Math.min(n, 30);
}
function recklessEvent(kind) {
  if (!G || G.ended || G.arrest || !P.inCar || CHEAT.nowanted) return;
  const sev = kind === 'killped' ? 3 : kind === 'hitped' ? 2 : 1, hard = sev > 1;
  if (!hard && G.time < RECK.cd) return; RECK.cd = G.time + 8;
  const x = PCAR.x, z = PCAR.z, desc = RECK_DESC[kind] || 'reckless driving';
  const cop = copWitness(x, z, hard ? 80 : 65);
  if (cop) { // a patrol officer saw it: on the radio at once, and that car comes after you
    crime(sev, desc); if (cop.patrol) patrolEngage(cop, `Unit in pursuit of a vehicle for ${desc}!`); else say(shortName(cop) || 'Officer', pick(['Pull over!', 'Stop the vehicle!', 'Hey! Stop that car!']), false, 2);
    return;
  }
  // civilians: each witness might call it in (more for hurting someone)
  const n = civWitnesses(x, z, hard ? 50 : 38), per = hard ? .3 : .045, p = Math.min(hard ? .97 : .6, 1 - Math.pow(1 - per, n));
  if (Math.random() >= p) return;
  const g0 = G, district = DISTRICTS[districtAt(x, z)] ? DISTRICTS[districtAt(x, z)].name : 'the city', what = PCAR.model && PCAR.model.name ? PCAR.model.name.replace(/_/g, ' ') : PCAR.type;
  if (hard) toast('Witnesses saw that — someone is calling 911.', 3);
  later(rand(hard ? 5 : 9, hard ? 10 : 18), () => {
    if (G !== g0 || G.ended || G.arrest) return;
    say('Dispatch', `Caller reports ${desc} in ${district} — a ${what}. Units in the area, keep an eye out.`, true, 4.5);
    crime(sev, desc); WANTED.lastPos = [x, z];
  });
}
function onRoadLine(x, z) { // distance to the nearest road centre line
  return Math.min(Math.abs(x - nearestLine(ALL_X, x)), Math.abs(z - nearestLine(ALL_Z, z)));
}
function recklessTick(dt) {
  if (!P.inCar || !PCAR || G.arrest) { RECK.speedT = RECK.walkT = 0; RECK.inJ = null; return; }
  const V = PCAR, sp = Math.abs(V.v), inLab = typeof inNavArea === 'function' && inNavArea(V.x, V.z);
  if (inLab || districtAt(V.x, V.z) === 'lab' && Math.hypot(V.x, V.z) < 60) return;
  RECK.speedT = sp > 26 ? RECK.speedT + dt : 0; if (RECK.speedT > 2.5) { RECK.speedT = -6; recklessEvent('speed'); }
  const off = onRoadLine(V.x, V.z); RECK.walkT = sp > 5 && off > 8.6 && off < 15 ? RECK.walkT + dt : Math.max(0, RECK.walkT - dt); if (RECK.walkT > 1) { RECK.walkT = -4; recklessEvent('sidewalk'); }
  const J = sigJunction(V.x, V.z), key = J ? J.x + ',' + J.z : null;
  if (key && key !== RECK.inJ && sp > 5) { const axis = Math.abs(Math.sin(V.h)) > Math.abs(Math.cos(V.h)) ? 'x' : 'z'; if (sigLight(axis, sigOff(J.x, J.z)) === 2) recklessEvent('red'); }
  RECK.inJ = key;
}

// ---------------------------------------------------------------- vehicles hurt
const inFootprint = (V, x, z, pad) => { const dx = x - V.x, dz = z - V.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7) return null; const fx = Math.sin(V.h), fz = Math.cos(V.h), lz = dx * fx + dz * fz, lx = dx * fz - dz * fx; return Math.abs(lz) < (V.l || 4.6) / 2 + pad && Math.abs(lx) < (V.w || 1.9) / 2 + pad ? { lx, lz, fx, fz } : null; };
// a moving car that hits you on foot
function vehiclesHitPlayer() {
  if (P.inCar || !P.alive || G.arrest || (P.carHitT || 0) > G.time || (typeof INTERIOR !== 'undefined' && INTERIOR.on)) return;
  for (const V of VEH) {
    const sp = Math.abs(V.v || 0); if (sp < 2.5 || V.gone || !V.g.visible || (V === PCAR && !P.inCar && sp < 4) || Math.abs((V.y || 0) - (P.y || 0)) > 2.5) continue; /* a car on the deck above isn't hitting you */
    const f = inFootprint(V, P.x, P.z, .3); if (!f) continue;
    P.carHitT = G.time + 1.2; const kmh = Math.round(sp * 3.6), dmg = clamp((sp - 2) * 5.5, 6, 140);
    // thrown forward and to the side, off your feet for a moment
    const side = f.lx >= 0 ? 1 : -1; P.x += f.fx * Math.min(4, sp * .3) + f.fz * side * 1.2; P.z += f.fz * Math.min(4, sp * .3) - f.fx * side * 1.2; collideCircle(P, .34, P.y || 0, (P.y || 0) + 1.75);
    P.vy = Math.min(5, sp * .25); P.onGround = false; P.stunT = Math.max(P.stunT || 0, .6 + sp * .06); P.kick = (P.kick || 0) + .3; AU.tone(70, .2, 'square', .25);
    damagePlayer(dmg, { reason: `You were hit by a car doing ${kmh} km/h.` }); if (P.alive) toast(`Hit by a car (${kmh} km/h)!`, 2);
    if (V.traffic) { V.cur = 0; V.v = 0; }
    return;
  }
}
// your car hits people
function carHitsPeople() {
  if (!P.inCar || !PCAR) return; const V = PCAR, sp = Math.abs(V.v); if (sp < 3) return;
  if (typeof AMB !== 'undefined' && AMB.peds && AMB.peds.length) for (const p of AMB.peds) { if (p.dead || p.a || Math.abs(p.x - V.x) > 4 || Math.abs(p.z - V.z) > 4) continue; if (inFootprint(V, p.x, p.z, .35)) ambPromotePed(p); } // the crowd sprite becomes a real person first
  for (const a of ACTORS) {
    if (!a.alive || a.gone || (a.carHitT || 0) > G.time || Math.abs((a.y || 0) - (V.y || 0)) > 1.5) continue;
    const f = inFootprint(V, a.x, a.z, .3); if (!f) continue;
    a.carHitT = G.time + 1.5; const side = f.lx >= 0 ? 1 : -1;
    a.x += f.fx * Math.min(5, sp * .35) + f.fz * side * 1.4; a.z += f.fz * Math.min(5, sp * .35) - f.fx * side * 1.4; collideCircle(a, .3, a.y || 0, (a.y || 0) + 1.7, true);
    bloodSplat(a.x, .004, a.z, 0, 1, 0, rand(.3, .6), sp > 10 ? 'big' : 'drip'); AU.tone(80, .15, 'square', .2); V.v *= .85; P.kick = (P.kick || 0) + .08;
    const killed = sp > 15 || (sp > 9 && Math.random() < .4);
    if (killed) damageActor(a, 999, 'car'); else { a.hp = Math.max(1, a.hp - sp * 5); if (sp > 6) downActor(a, 'car'); else { a.fleeing = true; a.panic = 8; } }
    if (a.team === 'police' || a.team === 'guard') crime(Math.max(WANTED.stars, killed ? 5 : 3), killed ? 'killing an officer with a vehicle' : 'assaulting an officer with a vehicle');
    else recklessEvent(killed ? 'killped' : 'hitped');
  }
}
function streetTick(dt) { signalsTick(dt); patrolTick(dt); recklessTick(dt); vehiclesHitPlayer(); carHitsPeople(); vehicleSeparation(dt); knockedTick(dt); driversTick(dt); }
// ---------- someone behind the wheel: a small pool of seated people, moved into the nearest moving cars ----------
const DRIVERS = { pool: [], t: 0 };
const driverKind = V => V.hudName === 'Ambulance' ? 'medic' : !!(V.pursuer || V.patrol || /police|swat|interceptor/.test(V.type));
function driverFor(cop) { /* false: an ordinary driver, true: police, 'medic': an ambulance crew */
  let D = DRIVERS.pool.find(d => !d.V && d.cop === cop); if (D) return D; if (DRIVERS.pool.length >= (QUALITY.tier === 'low' ? 8 : 12) || !ASSETS.avatars) return cop === 'medic' ? DRIVERS.pool.find(d => !d.V && !d.cop) || null : null;
  const medic = cop === 'medic', names = Object.keys(ASSETS.avatars).filter(n => medic ? /^Medical/.test(n) : !/Police|Swat|Soldier|Military|Security|Medical|Chef/i.test(n)), copName = Object.keys(ASSETS.avatars).find(n => /Police/i.test(n)); const look = cop === true ? LOOKS.police : LOOKS.civilian;
  let m = null; try { m = makeAvatar(cop === true && copName ? copName : pick(names), Object.assign({}, look, { gun: null })); } catch (e) { return null; }
  m.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); setAvState(m, 'sit'); scene.add(m.g); m.g.visible = false;
  D = { m, V: null, cop }; DRIVERS.pool.push(D); return D;
}
function driversTick(dt) {
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on) { for (const D of DRIVERS.pool) D.m.g.visible = false; return; }
  DRIVERS.t -= dt; if (DRIVERS.t <= 0) { DRIVERS.t = .3; /* which cars get a driver: the nearest moving ones */
    const [px, pz] = playerXZ(); const want = VEH.filter(V => !V.gone && V.g.visible && (V !== PCAR || V.chauf) && !V.flying && !V.crashed && (V.chauf || V.traffic || V.pursuer || V.patrol || V.arrive || V.amb) && V.model && Math.hypot(V.x - px, V.z - pz) < 55).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)).slice(0, 6);
    for (const D of DRIVERS.pool) if (D.V && !want.includes(D.V)) { D.V.driver = null; D.V = null; D.m.g.visible = false; }
    for (const V of want) if (!V.driver) { const D = driverFor(driverKind(V)); if (D) { D.V = V; V.driver = D; } } }
  for (const D of DRIVERS.pool) { const V = D.V; if (!V) continue; if (V.gone || !V.g.parent) { V.driver = null; D.V = null; D.m.g.visible = false; continue; }
    const e = typeof driverEye === 'function' ? driverEye(V) : { y: 1.3, z: 0 }, c = Math.cos(V.h), s_ = Math.sin(V.h), lx = .37, lz = (e.z || 0) - .05;
    const roof = typeof vehHeight === 'function' ? vehHeight(V) : 1.45, seat = Math.min(e.y - 1.2, roof - 1.42); /* head kept a hand's width under the roof (it used to poke through on low cars) */
    D.m.g.position.set(V.x + lx * c + lz * s_, (V.y || 0) + Math.max(-.2, seat), V.z - lx * s_ + lz * c); D.m.g.scale.setScalar(.95); D.m.g.rotation.y = V.h; D.m.g.visible = !!V.near || Math.hypot(V.x - camera.position.x, V.z - camera.position.z) < 30; D.m.mixer.update(dt); }
}
// ---------- street furniture that a car can take out ----------
/* the prop instance stays in the unit's instanced batch until it's hit; then it's removed there and a loose copy flies off */
function breakable(k, x, z, r, h) { const L = PROP_PLACE[k]; const e = L && L[L.length - 1]; solid(x - r, 0, z - r, x + r, h, z + r, { brk: { k, e, uid: BUILD_DIST } }); }
const KNOCKED = [];
function knockProp(b, C) {
  if (b.off) return; b.off = true; const { k, e, uid } = b.brk, V = C.V, sp = Math.abs(C.v);
  const reg = WORLD.propReg[k], list = reg && reg.get(uid); if (list) { const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); WORLD.propDirty.add(k); }
  const g = typeof propClone === 'function' ? propClone(k) : null; if (!g || !e) return; const s_ = Array.isArray(e[4]) ? e[4] : [e[4], e[4], e[4]];
  g.position.set(e[0], e[1], e[2]); g.rotation.y = e[3]; g.scale.set(s_[0], s_[1], s_[2]); g.traverse(o => { o.userData.sharedGeo = true; }); (DIST.built[uid] ? DIST.built[uid].group : scene).add(g);
  const fx = Math.sin(C.h), fz = Math.cos(C.h), heavy = k === 'lamp';
  KNOCKED.push(heavy ? { g, uid, lamp: true, t: 0, axis: new THREE.Vector3(fz, 0, -fx).normalize(), a: 0, w: Math.min(2.5, sp * .12), q0: g.quaternion.clone() }
    : { g, uid, t: 0, vx: fx * sp * .75 + rand(-1, 1), vy: 2 + sp * .18, vz: fz * sp * .75 + rand(-1, 1), sx: rand(-6, 6), sz: rand(-6, 6) });
  if (V) { V.v *= heavy ? .55 : .88; if (typeof deformCar === 'function') deformCar(V, fx, fz, heavy ? 6 : 2.5); }
  AU.tone(heavy ? 90 : 160, heavy ? .35 : .18, 'square', heavy ? .3 : .18); AU.tone(heavy ? 900 : 1300, .08, 'sawtooth', .08);
  if (k === 'hydrant') for (let i = 0; i < 20; i++) puff(e[0], .5, e[2], 0xbfe0f0, 1, 4); /* a burst main */
}
function knockedTick(dt) {
  for (let i = KNOCKED.length - 1; i >= 0; i--) { const K = KNOCKED[i]; if (!K.g.parent || (K.uid && !DIST.built[K.uid])) { KNOCKED.splice(i, 1); continue; } K.t += dt; if (K.rest) continue;
    if (K.lamp) { K.w += dt * 2.2; K.a = Math.min(Math.PI / 2 - .05, K.a + K.w * dt); K.g.quaternion.setFromAxisAngle(K.axis, K.a).multiply(K.q0); if (K.a >= Math.PI / 2 - .06) { K.rest = true; AU.tone(60, .3, 'square', .2); } continue; } /* the pole topples */
    K.vy -= 14 * dt; K.g.position.x += K.vx * dt; K.g.position.y += K.vy * dt; K.g.position.z += K.vz * dt; K.g.rotation.x += K.sx * dt; K.g.rotation.z += K.sz * dt;
    if (K.g.position.y <= 0 && K.vy < 0) { K.g.position.y = 0; K.vy *= -.3; K.vx *= .5; K.vz *= .5; K.sx *= .4; K.sz *= .4; if (Math.abs(K.vy) < .6 && Math.hypot(K.vx, K.vz) < .5) K.rest = true; } }
}
// ---------- cars don't pass through each other or through you ----------
/* every moving car is two circles along its length; overlaps are pushed apart, the mover slows, a hard hit dents both */
const _sepL = [], _offs = [0, 0], _uoffs = [0, 0];
function vehicleSeparation(dt) {
  const L = _sepL; L.length = 0; for (const V of VEH) if (!V.gone && V.g.visible && V !== PCAR && !V.flying && !(V.traffic && !V.pursuer && !V.patrol) && Math.abs(V.v || 0) > .2) L.push(V); if (!L.length) return; /* no new arrays per frame */
  for (const V of L) { const off = Math.max(.6, (V.l || 4.6) / 2 - 1.1), sv = Math.sin(V.h), cv = Math.cos(V.h); _offs[0] = off; _offs[1] = -off;
    for (const U of VEH) { if (U === V || U.gone || !U.g.visible || U.flying) continue; if (Math.abs(U.x - V.x) > 7 || Math.abs(U.z - V.z) > 7 || Math.abs((U.y || 0) - (V.y || 0)) > 2.5) continue; const uo = Math.max(.6, (U.l || 4.6) / 2 - 1.1), su = Math.sin(U.h), cu = Math.cos(U.h); _uoffs[0] = uo; _uoffs[1] = -uo;
      for (const a of _offs) for (const b of _uoffs) { const ax = V.x + sv * a, az = V.z + cv * a, bx = U.x + su * b, bz = U.z + cu * b, dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz), R = 2.15; if (!(d < R) || d < 1e-4) continue;
        const push = R - d, nx = dx / d, nz = dz / d; V.x += nx * push; V.z += nz * push; const rel = Math.abs((V.v || 0) - (U.v || 0) * Math.cos(U.h - V.h));
        if (rel > 6 && !(V.sepT > G.time)) { V.sepT = G.time + .6; if (typeof deformCar === 'function') { deformCar(V, -nx, -nz, rel * .6); deformCar(U, nx, nz, rel * .5); } AU.tone(70, .25, 'sawtooth', clamp(rel / 30, .05, .3)); }
        V.v *= .6; if (typeof placeVehicle === 'function') placeVehicle(V); } }
    /* you, on foot: a slow car stops against you; a fast one hits you (vehiclesHitPlayer) */
    if (!P.inCar && P.alive && Math.abs(V.v) < 4 && Math.abs((V.y || 0) - (P.y || 0)) < 2.5) for (const a of _offs) { const ax = V.x + sv * a, az = V.z + cv * a, dx = ax - P.x, dz = az - P.z, d = Math.hypot(dx, dz); if (d < 1.45 && d > 1e-4) { V.x += dx / d * (1.45 - d); V.z += dz / d * (1.45 - d); V.v *= .3; placeVehicle(V); } } }
}
