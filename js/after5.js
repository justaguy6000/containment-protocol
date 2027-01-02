'use strict';
// ======================================================================
//  Aftermath, part five: the checkpoint holds, and noise brings them.
//   - CAMP: the soldiers, the people and the golf cart are always there. Starting the Aftermath a second time in one
//     session used to clear everybody out of the city and never put them back; now they're checked every second.
//   - The gate is a line the infected don't cross: they're shot on the way in, and nothing can hurt you inside.
//   - The yellow marker goes away once you've arrived, and comes back when you've left.
//   - NOISE: how loud you've been lately. It sets how many infected there are and how fast more come.
// ======================================================================
const CAMP = { t: 0, off: false };
const cartSpot = () => [AFTER_CP.x - 8.5, AFTER_CP.z + 3.6, Math.PI / 2];
const inCampNow = () => { const [x, z] = playerXZ(); return !INTERIOR.on && inCamp(x, z); };
function campCheck() {
  if (!AFTER.dead || !AFTER.cp || CURE.on) return;
  if (CPG.people.length < Object.keys(CAST_POS).length || CPG.people.some(a => a.gone || !a.alive || !a.m.g.parent)) { for (const a of CPG.people) if (!a.gone) removeActor(a); CPG.people.length = 0; CPG.guards.length = 0; castPeople(); }
  const V = CART.V, [cx, cz, ch] = cartSpot(); if (P.inCar && PCAR === V) return;
  if (!V || V.gone || !V.g.parent || !VEH.includes(V)) { if (V) { V.gone = true; scene.remove(V.g); } const n = buildCart(cx, cz, ch); n.g.visible = !INTERIOR.on; return; }
  if (!INTERIOR.on && !V.g.visible) V.g.visible = true;
  if (inCampNow() && !inCamp(V.x, V.z) && Math.hypot(V.x - AFTER_CP.x, V.z - AFTER_CP.z) > 25) { Object.assign(V, { x: cx, z: cz, h: ch, v: 0 }); placeVehicle(V); cartRepair(); toast('Cpl. Torres fetched the golf cart.', 2.5); }
}
/* the Aftermath begun again from the start: a clean slate, but the camp keeps its lights, its people and its cart */
{ const _dc = deadCitySwitch; deadCitySwitch = function () { const again = AFTER.dead && AFTER.cp, keep = again ? (AFTER.fires || []).filter(f => (f.lamp || f.barrel) && Math.hypot(f.x - AFTER_CP.x, f.z - AFTER_CP.z) < 60) : null;
    if (again) { infClear(); AFTER.kit = null; AFTER.vial = false; AFTER.vialDrop = null; AFTER.bites = 0; AFTER.infected = false; AFTER.infT = 0; AFTER.briefed = false; DOOM.on = null; for (let i = 0; i < INV.slots.length; i++) if (INV.slots[i] && INV.slots[i].vial) INV.slots[i] = null; }
    _dc(); if (again) { for (const f of keep) if (!AFTER.fires.includes(f)) AFTER.fires.push(f); } CAMP.off = false; NOISE.lvl = 0; campCheck(); }; }

// ---------------------------------------------------------------- the marker
function campMark() { const [x, z] = playerXZ(), d = Math.hypot(x - AFTER_CP.x, z - AFTER_CP.z); if (inCampNow()) CAMP.off = true; else if (d > 60 || INTERIOR.on || AFTER.vial) CAMP.off = false; if (CAMP.off && CPMARK.g) CPMARK.g.visible = false; }
{ const _om = objectiveMarks; objectiveMarks = function () { const m = _om(); return CAMP.off && G && G.phase === 'after' ? m.filter(q => !/checkpoint/i.test(q[2])) : m; }; }

// ---------------------------------------------------------------- nothing gets through the gate
function gateLine() { for (const q of AFTER.inf) if (q.alive && Math.abs(q.z - AFTER_CP.z) < 14 && q.x < AFTER_CP.x + .7 && q.x > AFTER_CP.x - 3) { q.x = AFTER_CP.x + .7; q.g.position.x = q.x; } }
{ const _ia = infAttack; infAttack = function (q) { if (!inCampNow()) _ia(q); }; const _is = infShoot; infShoot = function (q, d) { if (!inCampNow()) _is(q, d); }; const _sg = startGrab; startGrab = function (q) { if (!inCampNow()) _sg(q); }; }

// ---------------------------------------------------------------- noise
/* 0 = silent, 1 = a firefight. Shots, collapses and forced doors add to it; running and engines hold it up; it takes about 20 seconds of quiet to fade */
const NOISE = { lvl: 0, hold: 0, shot: 0, shove: 0 };
function makeNoise(k) { NOISE.lvl = Math.min(1, NOISE.lvl + k); NOISE.hold = Math.max(NOISE.hold, 3); }
function noiseTick(dt) {
  const s = G.lastShot; if (s && s[2] !== NOISE.shot) { NOISE.shot = s[2]; const w = curW(), [x, z] = playerXZ(); if (Math.hypot(s[0] - x, s[1] - z) < 4) makeNoise(w && w.type === 'Shotgun' ? .25 : w && w.type === 'Pistol' ? .12 : .1); }
  if (SHOVE.on) { if (SHOVE.n > NOISE.shove) makeNoise(.06); NOISE.shove = SHOVE.n; } else NOISE.shove = 0;
  const V = P.inCar && PCAR, v = V ? Math.min(1, Math.abs(V.v || 0) / 5) : 0, base = V ? (V.golf ? .22 * v : .2 + .4 * v) : P.sprinting && P.moving ? .35 : P.moving && P.crouch < .5 ? .08 : 0;
  NOISE.hold -= dt; if (NOISE.lvl < base) NOISE.lvl = Math.min(base, NOISE.lvl + dt * .12); else if (NOISE.hold <= 0) NOISE.lvl = Math.max(base, NOISE.lvl - dt * .05);
}
/* how many there may be right now, and how long until the next: quiet, a few stragglers; loud, as many as the setting allows (half as many again on a fast machine) */
const noiseNow = () => inCampNow() ? 0 : NOISE.lvl;
const noiseCap = n => Math.max(2, Math.round(n * lerp(.25, QUALITY.tier === 'low' ? 1 : 1.5, noiseNow())));
const noiseGap = () => lerp(5, .3, Math.sqrt(noiseNow()));
/* when it goes quiet again the extra ones drift off, out of your sight */
function noiseThin(dt) { NOISE.thin = (NOISE.thin || 0) - dt; if (NOISE.thin > 0) return; NOISE.thin = 1.5; const L = AFTER.inf.filter(q => q.alive && !q.roomSt); if (L.length <= noiseCap(infectedCap()) + 1 || NOISE.lvl > .4) return;
  const q = L.filter(o => o.state === 'wander' && !(o.alerted > 0) && !o.grab && Math.hypot(o.x - P.x, o.z - P.z) > 30 && !los(o.x, 1.6, o.z, P.x, (P.y || 0) + 1.5, P.z))[0]; if (q) { scene.remove(q.g); AFTER.inf.splice(AFTER.inf.indexOf(q), 1); } }
{ const near = (x, z, k) => { const [px, pz] = playerXZ(), d = Math.hypot(x - px, z - pz); if (d < 130) makeNoise(k * (1 - d / 200)); }; const _cb = collapseBuilding; collapseBuilding = function (r) { const was = r.down; _cb(r); if (!was && r.down) near(r.x, r.z, .6); }; const _rs = razeShop; razeShop = function (s) { const was = s.razed; _rs(s); if (!was && s.razed) near(s.cx, s.cz, .5); }; }

{ const _at = aftermathTick; aftermathTick = function (dt) { _at(dt); if (!AFTER.dead || !G || G.ended) return; gateLine(); campMark(); noiseTick(dt); noiseThin(dt); CAMP.t -= dt; if (CAMP.t <= 0) { CAMP.t = 1; campCheck(); } }; }
