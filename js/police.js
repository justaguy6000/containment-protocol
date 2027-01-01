'use strict';
// ======================================================================
//  Phase 3: police and SWAT only come from real places, with limits:
//    Helix Institute: 15 officers, 15 cars, 3 SWAT
//    Precinct 1 (Civic District): 40 officers, 40 cars, 25 SWAT, 25 SWAT trucks
//  Units drive from their depot along the roads. At ≤3 stars officers
//  try to take you alive: tasers, batons, and shots at arms and legs.
// ======================================================================
const DEPOTS = {
  lab: { name: 'Helix Institute', x: 26, z: 30, officers: 15, cars: 15, swat: 3, swatCars: 0 },
  station: { name: 'Precinct 1', x: 34, z: 458, officers: 40, cars: 40, swat: 25, swatCars: 25 },
};
// where each depot's cars are parked, and the way out of the lot onto the street
// (the station's lot is behind the building and opens onto the road at z 540; the institute's cars pull out through the main gate)
const DEPOT_LOTS = {
  lab: { spots: [[19, 30.2], [22.5, 30.2], [26, 30.2], [29.5, 30.2], [19, 27.4], [26, 27.4]], exit: [[8, 30.2], [0, 36], [0, 45.5]] },
  station: { spots: [[-28, 511], [-21, 511], [-14, 511], [-7, 511], [0, 511], [7, 511], [14, 511], [21, 511], [28, 511], [-24, 523], [-12, 523], [0, 523], [12, 523]], exit: [] },
};
const DISPATCH_DELAY = 30; // seconds between the call and the car pulling out of the lot (crews have to get to their cars)
// pick a parked cruiser in the depot's lot: if that lot is loaded, the actual parked car pulls out
function depotLotStart(k, swat) {
  const lot = DEPOT_LOTS[k], i = (lot.next = ((lot.next || 0) + 1) % lot.spots.length), [x, z] = lot.spots[i];
  if (!swat) { const s = STATIC_CARS.find(c => !c.taken && c.type === 'police' && Math.hypot(c.x - x, c.z - z) < 4) || STATIC_CARS.find(c => !c.taken && c.type === 'police' && (k === 'station' ? unitDistrict(c.dist) === 'commerce' && Math.abs(c.z - 517) < 10 : Math.hypot(c.x - DEPOTS.lab.x, c.z - DEPOTS.lab.z) < 30));
    if (s) { s.taken = true; hideTagged(s); for (const b of s.cols) b.off = true; STATIC_CARS.splice(STATIC_CARS.indexOf(s), 1); return [s.x, s.z]; } }
  return [x, z];
}
/* cars stay on the street: a call from inside a building ends at the kerb outside it (they used to drive through the walls to your exact position) */
function kerbFor(x, z) {
  if (Math.abs(x) < 38 && z > -38 && z < 42) return [clamp(x, -26, 26), 41.4]; /* the institute: out front */
  const lx = nearestLine(ALL_X, x), lz = nearestLine(ALL_Z, z), dx = x - lx, dz = z - lz, W = 5.4; if (Math.abs(dx) <= W || Math.abs(dz) <= W) return [x, z];
  return Math.abs(dz) <= Math.abs(dx) ? [x, lz + Math.sign(dz) * W] : [lx + Math.sign(dx) * W, z];
}
/* and each car gets its own stretch of kerb, a car's length from the next */
const KERBS = [];
function kerbSlot(x, z) {
  [x, z] = kerbFor(x, z); const alongX = Math.abs(z - nearestLine(ALL_Z, z)) <= Math.abs(x - nearestLine(ALL_X, x)); while (KERBS.length && G.time - KERBS[0][2] > 60 || KERBS.length && KERBS[0][2] > G.time) KERBS.shift();
  for (const o of [0, 6.5, -6.5, 13, -13, 19.5, -19.5]) { const X = x + (alongX ? o : 0), Z = z + (alongX ? 0 : o); if (KERBS.some(q => Math.hypot(q[0] - X, q[1] - Z) < 6) || VEH.some(V => !V.gone && V !== PCAR && Math.abs(V.v || 0) < .5 && Math.hypot(V.x - X, V.z - Z) < 5)) continue; x = X; z = Z; break; }
  KERBS.push([x, z, G.time]); return [x, z];
}
function lotRoute(k, tx, tz) { [tx, tz] = kerbSlot(tx, tz); const [sx, sz] = depotLotStart(k, false), ex = DEPOT_LOTS[k].exit, last = ex.length ? ex[ex.length - 1] : [sx, sz]; return [[sx, sz], ...ex, ...roadRoute(last[0], last[1], tx, tz).slice(1)]; }
function dispatchRadio(k) { if (G.time - (dispatchRadio.t || -99) < 20) return; dispatchRadio.t = G.time; say('Dispatch', `Units from ${DEPOTS[k].name} are rolling. ETA about ${DISPATCH_DELAY + 20} seconds.`, false, 3.5); }
const DEPOT_MAX = JSON.parse(JSON.stringify(DEPOTS));
function depotReset() { for (const k in DEPOTS) Object.assign(DEPOTS[k], { officers: DEPOT_MAX[k].officers, cars: DEPOT_MAX[k].cars, swat: DEPOT_MAX[k].swat, swatCars: DEPOT_MAX[k].swatCars }); }
// take a car with its crew from the best depot; returns the depot or null if nothing is left
function depotTakeCar(swat, crew, prefer) {
  // the institute's security never leaves the campus for a crime in the city: those calls go to Precinct 1 only
  const order = prefer === 'lab' ? ['lab', 'station'] : ['station'];
  for (const k of order) { const D = DEPOTS[k];
    if (swat ? (D.swatCars > 0 && D.swat >= crew) : (D.cars > 0 && D.officers >= crew)) { if (swat) { D.swatCars--; D.swat -= crew; } else { D.cars--; D.officers -= crew; } return k; } }
  return null;
}
function depotReturn(k, swat, crew, car) { const D = DEPOTS[k]; if (!D) return; if (swat) { D.swat = Math.min(DEPOT_MAX[k].swat, D.swat + crew); if (car) D.swatCars = Math.min(DEPOT_MAX[k].swatCars, D.swatCars + 1); } else { D.officers = Math.min(DEPOT_MAX[k].officers, D.officers + crew); if (car) D.cars = Math.min(DEPOT_MAX[k].cars, D.cars + 1); } }
const nearestLine = (arr, v) => arr.reduce((b, r) => Math.abs(r - v) < Math.abs(b - v) ? r : b, arr[0]);
// a route along the street grid: from the depot onto its road, across, then up the target's road
function roadRoute(ax, az, bx, bz) {
  const rz = nearestLine(ALL_Z, az), rx = nearestLine(ALL_X, bx);
  const pts = [[ax, az], [ax + Math.sign(rx - ax) * 6, rz + 2.6], [rx - 2.6 * Math.sign(rx - ax || 1), rz + 2.6], [rx + 2.6, rz + Math.sign(bz - rz) * 8], [rx + 2.6, bz - Math.sign(bz - rz) * 4], [bx, bz]];
  return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 2);
}
// send one car from a depot to (tx,tz); its crew gets out there
function dispatchCar(tx, tz, { swat = false, crew = 2, hunt = false, prefer = null, type = null } = {}) {
  const k = depotTakeCar(swat, crew, prefer); if (!k) return null; dispatchRadio(k); const g0 = G;
  // the crew needs time to get to the lot; then a parked cruiser pulls out and drives over
  later(DISPATCH_DELAY + Math.random() * 4, () => {
    if (G !== g0 || G.ended) return;
    const V = makeVehicle(type || (swat ? 'swat' : Math.random() < .5 ? 'police' : 'interceptor')); V.lightsOn = true;
    V.arr = new Path(lotRoute(k, tx, tz), 8); V.s = 0; V.crewN = crew; V.swat = swat; V.hunt = hunt; V.depot = k;
    const p = V.arr.at(0); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); ARRIVALS.push(V);
  });
  return k;
}
function depotHUD() { const L = DEPOTS.lab, S = DEPOTS.station; return `Helix: ${L.officers} officers · ${L.cars} cars · ${L.swat} SWAT   Precinct 1: ${S.officers} officers · ${S.cars} cars · ${S.swat} SWAT · ${S.swatCars} trucks`; }

// ---------- non-lethal policing at ≤3 stars ----------
// at ≤3 stars officers only tase, baton and chase; they draw guns only once you shoot (at or near them) — for 60 s after
const nonLethal = () => (G.lenientUntil > G.time && WANTED.stars > 0 && !G.copKilled) || WANTED.stars > 0 && WANTED.stars <= 4 && !G.copKilled && !(G.firedOnCops != null && G.time - G.firedOnCops < 20); /* up to 4 stars the police want you alive: arrest and taser first (unless you've killed an officer or are shooting at them) */
function firedNearCops() {
  for (const a of ACTORS) if (a.alive && !a.gone && !a.downed && (a.team === 'police' || a.team === 'guard') && a.role !== 'staff' && Math.hypot(a.x - P.x, a.z - P.z) < 45) {
    if (G.firedOnCops == null || G.time - G.firedOnCops > 60) { say('Dispatch', 'Shots fired at officers! Weapons free!', true, 3); }
    G.firedOnCops = G.time; return;
  }
}
function copNonLethal(a, t) {
  if (t !== P || !(a.team === 'police' || a.team === 'guard') || !nonLethal()) return false;
  const d = Math.hypot(a.x - P.x, a.z - P.z); a.nlT = (a.nlT || 0);
  if (d < 2.2) { // baton
    if (G.time < a.nlT) return true; a.nlT = G.time + 1.1; a.pose = null;
    if (Math.random() < .55) { AU.tone(90, .08, 'square', .2); P.stam = Math.max(0, P.stam - 30); P.stunT = Math.max(P.stunT || 0, .9); limbHit(6); say(shortName(a), pick(['Get down!', 'Stop resisting!', 'On the ground!']), false, 1.5); }
    return true;
  }
  if (d < 9) { // taser
    if (G.time < a.nlT) return true; a.nlT = G.time + 3.2;
    const ey = eyeY(a), hit = Math.random() < (P.moving ? .45 : .7);
    tracer(a.x, ey - .2, a.z, P.x + (hit ? 0 : rand(-1, 1)), (P.y || 0) + 1.1, P.z + (hit ? 0 : rand(-1, 1)), 0x9fd8ff); AU.tone(3200, .25, 'sawtooth', .05);
    if (hit) { P.stunT = 3.2; P.hp = Math.max(15, P.hp - 4); toast('TASED! You can\'t move!', 2); say(shortName(a), 'Taser, taser, taser!', false, 1.5); }
    return true;
  }
  // further out: no shooting at all — they close the distance (see copChase) and shout
  if (G.time >= (a.shoutT || 0)) { a.shoutT = G.time + rand(4, 7); if (d < 30) say(shortName(a), pick(['Police! Stop right there!', 'Get on the ground!', 'Stop! You\'re under arrest!', 'Don\'t make me tase you!']), false, 1.8); }
  return true;
}
// a limb hit from a non-lethal officer can't take you below 15 HP
function limbHit(dmg) { if (CHEAT.god) return; const reg = pick(['armL', 'armR', 'legL', 'legR', 'legL', 'legR']); addWound(reg); P.hp = Math.max(15, P.hp - dmg); P.lastHurt = G.time; AU.hurt(); }
// stunned or crippled and an officer gets to you: you're cuffed
function policeArrestTick() {
  if (!G || G.arrest || !WANTED.hot || !nonLethal()) return;
  if (!((P.stunT || 0) > 0 || P.hp <= 25 || P.legInjured)) return;
  const cop = ACTORS.find(a => a.alive && !a.gone && !a.downed && (a.team === 'police' || a.team === 'guard') && a.role !== 'staff' && Math.hypot(a.x - P.x, a.z - P.z) < 2.4);
  if (cop) { toast('An officer pins you down…', 2); surrenderTo([cop]); }
}
