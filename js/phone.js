'use strict';
// ======================================================================
//  Your phone (J, or from the inventory), and names on the map.
//  - Jobs: pick one and it is marked on the map and on your screen. If you are too far from where the work
//    is, you are sent there first and the job starts by itself when you arrive.
//  - Garage: find the lot downtown, or buy it on the spot.
//  - Ambulance: it drives to you, a medic gets out, walks over and treats you. The price follows your injuries.
//  - Taxi: a cab drives to you. T gets you in the back; pick the destination on the phone's map. You ride
//    there for real (Space skips ahead, T gets you out early). Fare by distance.
//  - The places people look for (police, hospital, gun store, lab…) are named on both maps.
// ======================================================================
/* name on the big map, short name for the small one, colour; x, z is the front door */
const PLACES = [
  [0, 30, 'Helix Institute', 'Helix lab', '#8fe3c8'], [0, 459, 'Police — Precinct 1', 'Police', '#7fb2ff'], [180, 459, 'Mercy General Hospital', 'Hospital', '#ff8d86'],
  [-95, 459, 'Liberty Arms — guns', 'Gun store', '#ffc27a'], [72, 459, 'Lucky Pawn', 'Pawn shop', '#d9c6ff'], [-198, 459, 'DriveEasy Rentals', 'Car rental', '#d9c6ff'], [90, 549, 'First City Bank', 'Bank', '#ffe28a'],
  [675, 54, 'BEH supermarket', 'BEH market', '#a9e58c'], [495, -216, 'Gas station', 'Gas', '#ffb0d0'], [270, 639, 'Gas station', 'Gas', '#ffb0d0'],
  [495, 459, 'Grand Helix Hotel', 'Hotel', '#d8dde2'], [675, 459, 'Meridian Tower', 'Meridian', '#d8dde2'], [585, 549, 'Harbor Point Apartments', 'Harbor Point', '#d8dde2'], [765, 639, 'Aster Residences', 'Aster', '#d8dde2'], [495, 729, 'One Kessler Plaza', 'Kessler Plaza', '#d8dde2'], [855, 819, 'Skyline Lofts', 'Skyline', '#d8dde2'],
];
const phoneDead = () => typeof AFTER !== 'undefined' && !!AFTER.phase;

// ---------- names on the maps ----------
/* draws a name unless it would cover one that is already there */
function mapName(x, used, t, px, py, font, col, W) {
  x.font = font; const w = x.measureText(t).width, h = parseInt(font.match(/(\d+)px/)[1], 10), l = clamp(px - w / 2, 3, Math.max(3, W - w - 3)), b = [l - 2, py - h, l + w + 2, py + 2]; if (b[1] < 0 || b[3] > W) return false;
  for (const u of used) if (b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]) return false; used.push(b);
  x.lineJoin = 'round'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.82)'; x.strokeText(t, l, py); x.fillStyle = col; x.fillText(t, l, py); return true;
}
function pin(x, px, py, r, col) { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,.75)'; x.stroke(); }
{ const _dm = drawMini; drawMini = function () { _dm(); if (typeof INTERIOR !== 'undefined' && INTERIOR.on) return; const c = $('mini'), x = c.getContext('2d'), W = c.width, sc = P.inCar ? .7 : inNavArea(P.x, P.z) ? 3 : 1.4, used = [[W / 2 - 9, W / 2 - 9, W / 2 + 9, W / 2 + 9]], on = (wx, wz) => { const px = W / 2 + (wx - P.x) * sc, py = W / 2 + (wz - P.z) * sc; return px > 4 && py > 4 && px < W - 4 && py < W - 4 ? [px, py] : null; }; x.save();
    for (const q of PLACES) { const a = on(q[0], q[1]); if (!a) continue; pin(x, a[0], a[1], 4, q[4]); mapName(x, used, q[3], a[0], a[1] + (a[1] > W - 18 ? -7 : 15), '700 11px Barlow, Arial', '#fff', W); }
    if (GARAGE.owned) { const a = on(GARAGE.x, GARAGE.z - 30); if (a) mapName(x, used, 'Garage', a[0], a[1] + 16, '700 11px Barlow, Arial', '#f2c230', W); }
    /* the ordinary shops, when you are walking and there is room */
    if (!P.inCar && !phoneDead()) for (const s of SHOPLIST) { if (s.svc || !s.name) continue; const a = on(s.cx, s.cz); if (a) mapName(x, used, s.name.length > 18 ? s.name.slice(0, 17) + '…' : s.name, a[0], a[1] + 4, '500 10px Barlow, Arial', '#cfd6dc', W); }
    x.restore(); };
  const _bm = drawBigMap; drawBigMap = function () { _bm(); const c = $('bigmap'); mapNames(c.getContext('2d'), c.width, [], 14); }; }
function mapNames(x, S, used, px) { const k = S / MAPSPAN; x.save(); for (const q of PLACES) { const a = (q[0] + MAPOFF) * k, b = (q[1] + MAPOFF) * k; pin(x, a, b, px > 12 ? 5 : 4, q[4]); } for (const q of PLACES) { const a = (q[0] + MAPOFF) * k, b = (q[1] + MAPOFF) * k; const t = px > 12 ? q[2] : q[3], f = `600 ${px}px Barlow, Arial`; mapName(x, used, t, a, b - 8, f, '#fff', S) || mapName(x, used, t, a, b + px + 7, f, '#fff', S); } x.restore(); }

// ---------- a car that drives itself along the streets, in its own lane ----------
/* corners on the street grid from a to b; then every leg is moved to the right-hand lane */
function streetRoute(ax, az, bx, bz) {
  const nx = v => nearestLine(ALL_X, v), nz = v => nearestLine(ALL_Z, v), sH = Math.abs(az - nz(az)) <= Math.abs(ax - nx(ax)), eH = Math.abs(bz - nz(bz)) <= Math.abs(bx - nx(bx)), A = sH ? [ax, nz(az)] : [nx(ax), az], B = eH ? [bx, nz(bz)] : [nx(bx), bz], pts = [A];
  if (sH && eH) { if (A[1] !== B[1]) { const m = nx((ax + bx) / 2); pts.push([m, A[1]], [m, B[1]]); } } else if (sH) pts.push([B[0], A[1]]); else if (eH) pts.push([A[0], B[1]]); else if (A[0] !== B[0]) { const m = nz((az + bz) / 2); pts.push([A[0], m], [B[0], m]); } pts.push(B);
  const q = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1), out = q.map(p => p.slice()), L = 2.6;
  for (let i = 0; i < q.length - 1; i++) { const dx = Math.sign(q[i + 1][0] - q[i][0]), dz = Math.sign(q[i + 1][1] - q[i][1]); if (Math.abs(q[i + 1][0] - q[i][0]) > Math.abs(q[i + 1][1] - q[i][1])) { out[i][1] = q[i][1] + dx * L; out[i + 1][1] = q[i + 1][1] + dx * L; } else { out[i][0] = q[i][0] - dz * L; out[i + 1][0] = q[i + 1][0] - dz * L; } }
  if (out.length < 2) out.push([out[0][0] + 1.5, out[0][1]]); return out;
}
function chauffeur(type, model, tx, tz) {
  /* it comes from down the street you are on, from the side you are not looking at if there is a choice */
  const z0 = nearestLine(ALL_Z, tz), x0 = nearestLine(ALL_X, tx), H_ = Math.abs(tz - z0) <= Math.abs(tx - x0), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let s = (H_ ? fx : fz) > 0 ? -1 : 1, a = H_ ? [tx + s * 150, z0] : [x0, tz + s * 150]; if (a[0] < -370 || a[0] > 930 || a[1] < -370 || a[1] > 930) { s = -s; a = H_ ? [tx + s * 150, z0] : [x0, tz + s * 150]; }
  if (typeof pickVehicleModel === 'function') pickVehicleModel.force = model; const V = makeVehicle(type, model === 'taxi' ? 0xe0b020 : 0xf2f2f2); if (typeof pickVehicleModel === 'function') pickVehicleModel.force = null;
  V.chauf = true; V.hudName = model === 'taxi' ? 'Taxi' : 'Ambulance'; const D = { V, wait: 0, free: 0 }; driveTo(D, tx, tz, a); VEH.push(V); return D;
}
function driveTo(D, x, z, from) { const V = D.V, pts = streetRoute(from ? from[0] : V.x, from ? from[1] : V.z, x, z); if (!from) pts[0] = [V.x, V.z]; D.path = new Path(pts, 9); D.s = 0; D.done = false; if (from) { const p = D.path.at(0); V.x = p.x; V.z = p.z; V.h = p.h; V.v = 0; placeVehicle(V); } }
const _chA = { x: 0, z: 0, h: 0 };
function chaufTick(D, dt, top) {
  const V = D.V; if (D.done || V.gone) { V.v = 0; return true; } const left = D.path.len - D.s, turn = Math.abs(angWrap(D.path.at(D.s + 9 + (V.v || 0) * .5).h - V.h)); let want = Math.min(top, turn > .25 ? 6.5 : 99, 1 + left * .55);
  /* whoever is in the way: wait for them, but not for ever */
  const fx = Math.sin(V.h), fz = Math.cos(V.h), see = 7 + (V.v || 0) * .9; let stop = false; const ahead = (x, z, half) => { const dx = x - V.x, dz = z - V.z, f = dx * fx + dz * fz; return f > 1 && f < see + half && Math.abs(dx * fz - dz * fx) < 1.7; };
  if (D.free > 0) D.free -= dt; else { for (const U of VEH) if (U !== V && !U.gone && U.g.visible && ahead(U.x, U.z, 2.3)) { stop = true; break; } if (!stop && typeof AMB !== 'undefined' && AMB.cars && AMB.group && AMB.group.visible) for (const c of AMB.cars) if (!c.V && !c.dead && Math.abs(c.x - V.x) < 30 && Math.abs(c.z - V.z) < 30 && ahead(c.x, c.z, 2.3)) { stop = true; break; } if (!stop) for (const a of ACTORS) if (a.alive && !a.gone && ahead(a.x, a.z, .5)) { stop = true; break; } }
  /* you are never 'in the way for too long': it pulls up short of you, and that counts as having arrived */
  if (P.inCar !== V && ahead(P.x, P.z, V.l / 2 + 1)) { stop = true; D.free = 0; D.wait = 0; if (V.v < .3 && left < 20) { D.done = true; V.v = 0; return true; } }
  if (stop) { want = 0; if (V.v < .5 && (D.wait += dt) > 4) { D.wait = 0; D.free = 3; } } else D.wait = 0;
  V.v = (V.v || 0) + clamp(want - (V.v || 0), -11 * dt, 4.5 * dt); D.s += V.v * dt; const p = D.path.at(D.s), h0 = V.h; V.x = p.x; V.z = p.z; V.h += angWrap(p.h - V.h) * Math.min(1, dt * 9); V.steer = clamp(angWrap(V.h - h0) / Math.max(dt, .004) * .5, -.6, .6); placeVehicle(V); spinWheels(V, dt);
  if (left < .6) { D.done = true; V.v = 0; V.steer = 0; } return D.done;
}
function chaufGone(D) { const V = D.V; if (V === PCAR || P.inCar === V) return; V.gone = true; V.g.visible = false; scene.remove(V.g); const i = VEH.indexOf(V); if (i >= 0) VEH.splice(i, 1); }
/* drive off, and vanish once nobody can see it */
const CHAUF_OUT = [];
function chaufLeave(D) { const V = D.V, s = Math.random() < .5 ? -1 : 1, x = clamp(V.x + s * 260, -360, 920); driveTo(D, x, clamp(V.z - s * 120, -360, 920)); D.outT = 0; CHAUF_OUT.push(D); }

// ---------- the ambulance ----------
const MEDIC = { on: null };
const woundsN = () => P.wounds ? Object.values(P.wounds).reduce((s, w) => s + w.length, 0) : 0;
const medicPrice = () => Math.round(80 + Math.max(0, 100 - P.hp) * 4 + (P.legInjured ? 90 : 0) + Math.min(6, woundsN()) * 15);
const medicNeeded = () => P.hp < 99.5 || P.legInjured || woundsN() > 0;
function callMedic() {
  if (MEDIC.on) { toast('An ambulance is already on its way.', 2); return; } const c = medicPrice(); if (G.money < c) { toast(`Treatment costs ${money(c)} right now. You have ${money(G.money)}.`, 3); return; }
  const p = playerWorldPos(); MEDIC.on = { st: 'drive', t: 0, D: chauffeur('van', 'ambulance', p[0], p[1]), a: null }; MEDIC.on.D.V.lightsOn = true; say('Dispatch', 'An ambulance is on its way to you. Stay where you are, near the street.', true, 3.5);
}
callAmbulance = function () { callMedic(); }; /* the payphone too */
function medicWalk(a, x, z, dt, stop) { const d = Math.hypot(x - a.x, z - a.z); if (d <= stop) return true; const sp = d > 6 ? 3.4 : 1.6; a.h = Math.atan2(x - a.x, z - a.z); a.x += (x - a.x) / d * Math.min(d, sp * dt); a.z += (z - a.z) / d * Math.min(d, sp * dt); collideCircle(a, .3, a.y || 0, (a.y || 0) + 1.7); a.extSpd = sp; a.extT = G.time + .2; return false; }
function medicEnd(msg) { const M = MEDIC.on; if (!M) return; if (M.a && !M.a.gone) removeActor(M.a); M.D.V.lightsOn = false; chaufLeave(M.D); MEDIC.on = null; if (msg) say('Paramedic', msg, true, 3); }
function medicTick(dt) {
  const M = MEDIC.on; if (!M) return; M.t += dt; const V = M.D.V, a = M.a; if (V.gone || PCAR === V) { if (a && !a.gone) removeActor(a); MEDIC.on = null; return; } if (a && (!a.alive || a.gone)) { chaufLeave(M.D); MEDIC.on = null; return; }
  const out = playerWorldPos(), inside = typeof INTERIOR !== 'undefined' && INTERIOR.on, far = Math.hypot(out[0] - V.x, out[1] - V.z);
  if (M.st === 'drive') { if (chaufTick(M.D, dt, 19)) { /* out of the back doors */
      const fx = Math.sin(V.h), fz = Math.cos(V.h), b = V.l / 2 + .7; M.a = spawnActor({ look: 'civilian', name: 'Paramedic', team: 'civ', role: 'idle', x: V.x - fx * b, z: V.z - fz * b, h: V.h, app: { avatar: Math.random() < .5 ? 'Medical_Male_01' : 'Medical_Female_01' } }); M.a.home = null; M.a.medic = true; M.st = 'walk'; M.t = 0; AU.at(V.x, 1, V.z, () => AU.tone(150, .12, 'square', .08)); say('Paramedic', far > 30 || inside ? 'We\'re outside. Can you come to us?' : 'Hey! Stay there, I\'m coming to you.', false, 3); } return; }
  if (M.st === 'walk') { if (M.t > 75) { medicEnd('Nobody here. Heading back to Mercy General.'); return; } if (inside || !P.alive || P.inCar || far > 45 || Math.abs(P.y || 0) > 1.2) return; if (!medicNeeded()) { medicEnd('You look fine to me. Call if that changes.'); return; } if (medicWalk(a, P.x, P.z, dt, 1.15)) { M.st = 'treat'; M.t = 0; M.hp0 = P.hp; M.cost = medicPrice(); a.pose = 'work'; say('Paramedic', pick(['Okay, let me see. Hold still.', 'This might sting a little. Hold still.']), false, 3); } return; }
  if (M.st === 'treat') { a.h = Math.atan2(P.x - a.x, P.z - a.z); if (!P.alive) { medicEnd(); return; } if (Math.hypot(P.x - a.x, P.z - a.z) > 2.6) { a.pose = null; M.st = 'walk'; M.t = 0; say('Paramedic', 'Hey, I need you to stand still.', false, 2.5); return; }
    P.hp = Math.max(P.hp, lerp(M.hp0, 100, Math.min(1, M.t / 3.5))); if (M.t < 3.5) return;
    const c = Math.min(G.money, M.cost); G.money -= c; P.hp = 100; P.legInjured = false; P.armWound = 0; if (P.wounds) for (const z in P.wounds) P.wounds[z] = []; a.pose = null; M.st = 'back'; M.t = 0; toast(`Treated by the paramedic: full health. ${money(c)}.`, 4); say('Paramedic', 'There. You\'re good to go. Take it easy, okay?', false, 3); return; }
  if (M.st === 'back') { const b = V.l / 2 + .7; if (medicWalk(a, V.x - Math.sin(V.h) * b, V.z - Math.cos(V.h) * b, dt, .7) || M.t > 25) medicEnd(); }
}

// ---------- the taxi ----------
const CAB = { on: null, ride: false, mine: null };
const cabFare = m => Math.round(6 + m * .035);
/* they come even with police about, up to three stars; not at four or more, nor in the middle of chasing the getaway car */
const cabBusy = () => WANTED.stars >= 4 || ['escape', 'chase', 'jam', 'safehouse', 'raid'].includes(G.phase);
function callTaxi() {
  if (CAB.on) { toast('Your taxi is already on its way.', 2); return; } if (cabBusy()) { say('City Cab', WANTED.stars >= 4 ? 'Your face is all over the news. No driver will take you.' : 'Sorry, no cars can get through to you right now.', true, 3); return; } if (G.money < 10) { toast('You need at least $10 for a taxi.', 2.5); return; }
  const p = playerWorldPos(); if (p[0] > 940 || p[1] > 940 || p[0] < -390 || p[1] < -390) { toast('No taxis out here. Go back into the city.', 3); return; }
  CAB.on = { st: 'come', t: 0, D: chauffeur('sedan', 'taxi', p[0], p[1]), to: null }; say('City Cab', 'Your taxi is on its way. Meet it at the curb.', true, 3);
}
callCab = function () { callTaxi(); };
const cabNear = () => { const C = CAB.on; return !!C && C.st === 'wait' && !CAB.ride && !P.inCar && P.alive && !G.arrest && Math.hypot(P.x - C.D.V.x, P.z - C.D.V.z) < 4.6; };
function cabIn() {
  const C = CAB.on, V = C.D.V; CAB.mine = PCAR; CAB.ride = true; PCAR = V; P.inCar = V; P.y = 0; P.lookOff = 0; P.pitch = 0; CAB.cam = camMode; camMode = 1; C.st = 'ask'; C.t = 0; C.from = [V.x, V.z]; AU.tone(140, .1, 'square', .08); VM.visible = false; say('Cab driver', pick(['Hey. Where to?', 'Hop in. Where are we going?']), false, 2.5); openPhone('taximap');
}
/* out on the kerb side; early means you pay for the part you rode */
function cabOut(how) {
  const C = CAB.on, V = C.D.V, rode = C.to ? Math.max(0, C.rode || 0) : 0, fare = !C.to ? 0 : Math.min(G.money, how === 'there' ? C.fare : Math.min(C.fare, cabFare(rode)));
  if (P.inCar === V) P.inCar = null; PCAR = CAB.mine && !CAB.mine.gone ? CAB.mine : null; CAB.mine = null; CAB.ride = false; camMode = CAB.cam; AU.engineSet(false); AU.sirenSet(false);
  if (how !== 'lost') { P.x = V.x - Math.cos(V.h) * 2; P.z = V.z + Math.sin(V.h) * 2; P.y = floorY(P.x, P.z, .3); P.vy = 0; P.yaw = V.h + Math.PI - .5 * 0; P.pitch = 0; collideCircle(P, .34, P.y, P.y + 1.75); if (fare) { G.money -= fare; toast(`Taxi: ${money(fare)}.`, 3); } say('Cab driver', how === 'there' ? pick(['Here we are. Have a good one.', 'That\'s us. Take care.']) : 'Okay, here\'s fine.', false, 2.5); }
  camera.fov = VIDEO.fov; camera.updateProjectionMatrix(); camera.rotation.z = 0; if (G.ui === 'phone') closeUI(); chaufLeave(C.D); CAB.on = null;
}
function cabGo(x, z, name) {
  const C = CAB.on; if (!C || !CAB.ride) return; const r = new Path(streetRoute(C.D.V.x, C.D.V.z, x, z), 9).len, fare = cabFare((C.rode || 0) + r); if (fare > G.money) { toast(`That ride is ${money(fare)}. You have ${money(G.money)}.`, 3); return; }
  driveTo(C.D, x, z); C.to = { x, z, name }; C.fare = fare; C.st = 'ride'; closeUI(); say('Cab driver', pick([`${name}. Got it.`, `${name}, sure.`]), false, 2.5); toast(`${name}: ${money(fare)}. Space: skip ahead · T: get out`, 5);
}
function cabSkip() { const C = CAB.on; if (!C || C.st !== 'ride' || C.skip) return; C.skip = true; $('fade').style.opacity = 1; later(1.1, () => { if (CAB.on === C && CAB.ride) { const D = C.D, s = Math.max(D.s, D.path.len - 14); C.rode = (C.rode || 0) + s - D.s; D.s = s; const p = D.path.at(s); D.V.x = p.x; D.V.z = p.z; D.V.h = p.h; D.V.v = 4; D.free = 6; placeVehicle(D.V); } }); later(2.2, () => { $('fade').style.opacity = 0; }); }
function cabTick(dt) {
  const C = CAB.on; if (!C) return; const V = C.D.V; C.t += dt;
  if (CAB.ride) { if (P.inCar !== V || !P.alive) cabOut('lost'); return; } if (V.gone || PCAR === V || V.owned) { CAB.on = null; V.chauf = false; return; }
  const p = playerWorldPos(); if (C.st === 'come') { if (chaufTick(C.D, dt, 17)) { C.st = 'wait'; C.t = 0; AU.at(V.x, 1, V.z, () => { AU.tone(410, .16, 'square', .12); AU.tone(415, .16, 'square', .12, .24); }); toast('Your taxi is here. Go to it and press T to get in the back.', 4); } }
  else if (C.st === 'wait' && (C.t > 90 || cabBusy() || Math.hypot(p[0] - V.x, p[1] - V.z) > 140)) { say('City Cab', 'Your driver couldn\'t wait any longer. Call again if you need us.', true, 3); chaufLeave(C.D); CAB.on = null; }
}
/* riding in the back: the cab drives, you look around */
{ const _uc = updatePlayerCar; updatePlayerCar = function (dt) {
    const C = CAB.on; if (!CAB.ride || !C || P.inCar !== C.D.V) return _uc(dt); const V = C.D.V, s0 = C.D.s; INPUT.clicked = false; if (C.st === 'ride' && chaufTick(C.D, dt, 17)) { cabOut('there'); return; } if (C.st === 'ride') C.rode = (C.rode || 0) + Math.max(0, C.D.s - s0); else V.v = 0;
    P.x = V.x; P.z = V.z; P.moving = false; P.crouch = 0; AU.engineSet(true, V.v); const E = driverEye(V), fx = Math.sin(V.h), fz = Math.cos(V.h), ex = -Math.abs(E.x != null ? E.x : .4) * .9, ez = E.z - .88, bump = Math.sin(G.time * 21) * Math.min(.005, V.v * .0002);
    camera.position.set(V.x + fx * ez + Math.cos(V.h) * ex, E.y + bump + (V.y || 0), V.z + fz * ez - Math.sin(V.h) * ex); camera.rotation.set(-.04 + P.pitch * .5, V.h + Math.PI + (P.lookOff || 0), 0); camera.fov = VIDEO.fov - 5; camera.updateProjectionMatrix(); VM.visible = false; P.kick = 0; };
  const _ec = exitCar; exitCar = function () { if (CAB.ride) { if (CAB.on.D.V.v > 6) { CAB.on.D.V.v = 2; } cabOut('early'); return; } _ec(); };
  const _dt = driveTick; driveTick = function (dt) { if (!CAB.ride) return _dt(dt); const c = P.inCar; P.inCar = null; _dt(dt); P.inCar = c; }; /* no wheel in your hands back there */
  const _fi = findInteract; findInteract = function () { return CAB.ride ? null : _fi(); };
  const _cn = carNear; carNear = function () { const V = _cn(); return V && V.chauf ? null : V; }; /* nobody steals the cab they ordered by mistake */
  const _se = saveExtras; saveExtras = function (S) { const c = PCAR; if (CAB.ride) PCAR = CAB.mine; _se(S); PCAR = c; }; }

// ---------- jobs that start somewhere else ----------
function jobGoto(label, x, z, name, ready, start) { JOB.cur = { type: 'goto', label, mark: x == null ? null : [x, z, name], hint: `Go to ${name}.`, ready, start }; setObj(x == null ? `${label}: ${name}.` : `${label}: go to ${name} (marked on your map).`); }
function phoneJob(k) {
  closeUI(); if (k === 'food') { const near = SHOPLIST.some(s => s.type === 'fastfood' && (!s.dist || DIST.built[s.dist])); if (near) startDelivery(); if (!JOB.cur) jobGoto('Food delivery', 600, -5, 'the Market District', () => SHOPLIST.some(s => s.type === 'fastfood') && Math.hypot(playerXZ()[0] - 600, playerXZ()[1] + 5) < 130, startDelivery); }
  if (k === 'taxi') { if (P.inCar && !CAB.ride) startTaxi(); if (!JOB.cur) { const own = PCAR && !PCAR.gone && !CAB.ride; jobGoto('Taxi driver', own ? PCAR.x : null, own ? PCAR.z : null, own ? 'your car' : 'get into any car to start', () => P.inCar && !CAB.ride, startTaxi); } }
  if (k === 'cashier') { if (typeof BEH !== 'undefined' && BEH.shops[0]) startCashier(); if (!JOB.cur) jobGoto('Cashier', 675, 54, 'the BEH supermarket', () => typeof BEH !== 'undefined' && BEH.shops[0], startCashier); }
  if (JOB.cur) toast('Marked on your map.', 2);
}
function gotoTick() { const C = JOB.cur; if (!C || C.type !== 'goto' || G.ui) return; if (C.label === 'Taxi driver' && C.mark && PCAR) { C.mark[0] = PCAR.x; C.mark[1] = PCAR.z; } if (C.ready()) { const go = C.start; JOB.cur = null; go(); if (!JOB.cur) JOB.cur = C; C.ready = (r => { const t = G.time + 5; return () => G.time > t && r(); })(C.ready); } }

// ---------- the phone itself ----------
const PHONE = { page: 'home', garage: false, pick: null };
const PH_ICON = { jobs: '<path d="M4 9h16v10H4zM9 9V6h6v3M4 13h16"/>', garage: '<path d="M3 11l9-6 9 6v9H3zM7 20v-6h10v6M7 17h10"/>', medic: '<path d="M12 5v14M5 12h14"/>', taxi: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M10 7V4h4v3M7 16v2M17 16v2"/>', map: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>' };
function openPhone(page) {
  if (!G || G.ended || !P.alive || G.arrest || (G.ui && G.ui !== 'phone')) return; if (!$('phone')) { const st = document.createElement('style'); st.textContent = `#phone{position:fixed;right:5vw;bottom:3vh;width:320px;height:min(600px,92vh);background:#0d1014;border:9px solid #1b1e23;border-radius:40px;box-shadow:0 20px 60px #000b,0 0 0 2px #3a3f46;z-index:46;color:#eef1f4;font:500 15px/1.35 Barlow,Arial,sans-serif;display:flex;flex-direction:column;overflow:hidden;transition:width .15s}#phone.wide{width:min(560px,92vw);height:min(660px,94vh)}#phone[hidden]{display:none}
#phone .phtop{flex:none;display:flex;justify-content:space-between;padding:12px 22px 6px;font-size:13px;font-weight:600;color:#c8ced5}#phone .bd{flex:1;overflow:auto;padding:6px 16px 14px}#phone h2{margin:6px 0 10px;font-size:21px}#phone p{margin:6px 0;color:#b9c1c9}#phone button{font:inherit;color:inherit;cursor:pointer}#phone .apps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 10px;padding-top:22px}#phone .app{background:none;border:0;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:13px}#phone .app i{width:62px;height:62px;border-radius:16px;display:grid;place-items:center}#phone .app svg{width:34px;height:34px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
#phone .row{display:block;width:100%;text-align:left;background:#1b2026;border:1px solid #2b323a;border-radius:12px;padding:11px 13px;margin:8px 0}#phone .row:hover,#phone .row:focus-visible{border-color:#6f7c89}#phone .row small{display:block;color:#a8b1ba;font-size:13px}#phone .row[disabled]{opacity:.45;cursor:default}#phone .go{background:#1f6f4a;border-color:#2c9564;font-weight:600}#phone .no{background:#3a2022;border-color:#6b3438}#phone .hm{display:flex;justify-content:center;padding:8px 0 10px}#phone .hm button{background:#2a3037;border:0;border-radius:20px;padding:7px 26px;font-size:13px}#phone.wide canvas{width:min(100%,calc(94vh - 235px));margin:0 auto}#phone canvas{width:100%;border-radius:12px;display:block;cursor:crosshair}#cabhint{position:fixed;left:50%;top:60%;transform:translateX(-50%);font:600 17px Barlow,Arial;color:#fff;text-shadow:0 1px 4px #000;z-index:12;pointer-events:none}#cabhint kbd{background:#f2c230;color:#111;padding:1px 8px;border-radius:4px;font:inherit}`; document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'phone'; d.innerHTML = '<div class="phtop"><span id="phtime"></span><span id="phcash"></span></div><div class="bd" id="phbd"></div><div class="hm"><button data-p="home">Home</button></div>'; document.body.appendChild(d); d.addEventListener('click', phoneClick); }
  if (G.ui !== 'phone') openUI('phone'); $('phone').hidden = false; PHONE.page = page || 'home'; PHONE.pick = null; drawPhone(); AU.tone(1250, .02, 'sine', .04);
}
{ const _cu = closeUI; closeUI = function () { if ($('phone')) $('phone').hidden = true; _cu(); }; }
function drawPhone() {
  const b = $('phbd'), pg = PHONE.page, row = (k, t, s, cls, off) => `<button class="row ${cls || ''}" data-k="${k}"${off ? ' disabled' : ''}>${t}${s ? `<small>${s}</small>` : ''}</button>`; $('phone').classList.toggle('wide', pg === 'taximap' || pg === 'map'); const h = typeof SKY !== 'undefined' ? SKY.h || 12 : 12; $('phtime').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; $('phcash').textContent = phoneDead() ? 'No service' : money(G.money);
  if (pg === 'home') { b.innerHTML = '<div class="apps">' + [['jobs', 'Jobs', '#3566c9'], ['garage', 'Garage', '#8a5a2b'], ['medic', 'Ambulance', '#c23b35'], ['taxi', 'Taxi', '#b98a10'], ['map', 'Map', '#2f8158']].map(([k, n, c]) => `<button class="app" data-p="${k}"><i style="background:${c}"><svg viewBox="0 0 24 24">${PH_ICON[k]}</svg></i>${n}</button>`).join('') + '</div>'; return; }
  if (phoneDead() && pg !== 'map') { b.innerHTML = '<h2>No service</h2><p>The network went down with the city. Only the map still works.</p>'; return; }
  if (pg === 'jobs') { const C = JOB.cur; b.innerHTML = '<h2>Jobs</h2>' + (C ? `<p>Current job: <b>${esc(C.label)}</b><br>${esc(C.hint || '')}</p>` + row('jobx', 'Cancel this job', '', 'no') : `<p>Earned so far: ${money(JOB.earned)} from ${JOB.done} job${JOB.done === 1 ? '' : 's'}. The job is marked on your map and your screen.</p>` + row('job:food', 'Food delivery', 'Pick up an order, take it to the customer') + row('job:taxi', 'Taxi driver', 'Pick someone up and drive them. Needs a car') + row('job:cashier', 'Cashier at BEH', 'Scan the shopping, say the total. 8 customers')); }
  if (pg === 'garage') { const o = GARAGE.owned, C = GARAGE.car; b.innerHTML = '<h2>Garage</h2>' + (o ? `<p>It's yours, downtown, and it's marked on your map. ${C ? `Inside: your ${esc(C.type)}.` : 'Nothing is parked inside.'} Drive up to the door and press E to park, take out or upgrade a car.</p>` : `<p>A lot downtown with a garage for one car. What you park there stays yours, and you can upgrade it there.</p>` + row('gmark', PHONE.garage ? 'Take it off the map' : 'Show it on the map', 'Downtown') + row('gbuy', `Buy it for ${money(GARAGE.price)}`, G.money < GARAGE.price ? `You have ${money(G.money)}` : 'It gets marked on your map', 'go', G.money < GARAGE.price)); }
  if (pg === 'medic') { const c = medicPrice(), n = medicNeeded(); b.innerHTML = `<h2>Ambulance</h2><p>Health: <b>${Math.round(P.hp)}</b> of 100${P.legInjured ? ', leg injured' : ''}.<br>A medic comes to you and patches you up. The worse you're hurt, the more it costs.</p>` + (MEDIC.on ? '<p><b>On its way.</b> Stay near the street.</p>' : row('medic', n ? `Call an ambulance: ${money(c)}` : 'You don\'t need one', n && G.money < c ? `You have ${money(G.money)}` : n ? 'You pay after the treatment' : '', 'go', !n || G.money < c)); }
  if (pg === 'taxi') { const C = CAB.on; if (CAB.ride) { PHONE.page = 'taximap'; return drawPhone(); } b.innerHTML = '<h2>City Cab</h2>' + (C ? `<p><b>${C.st === 'come' ? 'Your taxi is on its way.' : 'Your taxi is waiting.'}</b> Press T next to it to get in the back.</p>` + row('cabx', 'Cancel the taxi', '', 'no') : '<p>$6, plus about $3.50 for every 100 metres. Get in the back, then pick where to go on the map.</p>' + row('cab', 'Order a taxi here', '', 'go')); }
  if (pg === 'taximap' || pg === 'map') { const t = pg === 'taximap', K = PHONE.pick; let f = ''; if (t && K && CAB.ride) { const V = CAB.on.D.V, n = cabFare((CAB.on.rode || 0) + new Path(streetRoute(V.x, V.z, K.x, K.z), 9).len); f = row('cabgo', `Go to ${esc(K.name)}: ${money(n)}`, n > G.money ? `You have ${money(G.money)}` : '', 'go', n > G.money); } b.innerHTML = `<h2>${t ? 'Where to?' : 'Map'}</h2><canvas id="phmap" width="1000" height="1000"></canvas>` + (t ? f || '<p>Click a place on the map.</p>' : ''); phoneMap(); }
}
function phoneMap() { const c = $('phmap'); if (!c) return; const x = c.getContext('2d'), S = c.width, k = S / MAPSPAN, tp = (a, b) => [(a + MAPOFF) * k, (b + MAPOFF) * k]; x.drawImage(MAPCANVAS, 0, 0, S, S); const used = []; for (const m of objectiveMarks()) { const [a, b] = tp(m[0], m[1]); pin(x, a, b, 10, m[3] ? '#ff4a3a' : '#f2c230'); mapName(x, used, m[2], a, b - 14, '700 22px Barlow, Arial', '#f2c230', S); } mapNames(x, S, used, 22);
  const [px, py] = tp(...playerWorldPos()); pin(x, px, py, 10, '#fff'); mapName(x, [], 'You', px, py + 30, '700 22px Barlow, Arial', '#fff', S); const K = PHONE.pick; if (K) { const [a, b] = tp(K.x, K.z); x.strokeStyle = '#3ee08f'; x.lineWidth = 6; x.beginPath(); x.arc(a, b, 20, 0, TAU); x.stroke(); pin(x, a, b, 9, '#3ee08f'); } }
/* a click near a named place means that place */
function phonePick(x, z) { let n = null, d = 48; for (const q of PLACES) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; n = q; } } if (GARAGE.owned && Math.hypot(GARAGE.x - x, GARAGE.z - 30 - z) < d) n = [GARAGE.x, GARAGE.z - 36, 'your garage']; for (const m of objectiveMarks()) { const e = Math.hypot(m[0] - x, m[1] - z); if (e < d * .7) { d = e; n = m; } } const D = districtAt(x, z); PHONE.pick = n ? { x: n[0], z: n[1], name: n[2] } : { x: clamp(x, -360, 920), z: clamp(z, -360, 920), name: `that spot in ${D === 'lab' ? 'the Helix District' : DISTRICTS[D].name === 'Downtown' ? 'Downtown' : 'the ' + DISTRICTS[D].name}` }; }
function phoneClick(e) {
  const m = e.target.closest('#phmap'); if (m) { if (PHONE.page !== 'taximap') return; const r = m.getBoundingClientRect(); phonePick((e.clientX - r.left) / r.width * MAPSPAN - MAPOFF, (e.clientY - r.top) / r.height * MAPSPAN - MAPOFF); AU.click(); drawPhone(); return; }
  const b = e.target.closest('button'); if (!b || b.disabled) return; AU.click(); if (b.dataset.p) { PHONE.page = b.dataset.p; PHONE.pick = null; drawPhone(); return; } const k = b.dataset.k || '';
  if (k.startsWith('job:')) return phoneJob(k.slice(4)); if (k === 'jobx') { jobEnd(false, 'You cancelled the job.'); return drawPhone(); }
  if (k === 'gmark') { PHONE.garage = !PHONE.garage; return drawPhone(); } if (k === 'gbuy') { if (GARAGE.owned || G.money < GARAGE.price) return; G.money -= GARAGE.price; GARAGE.owned = true; PHONE.garage = false; garageShow(); toast('The garage is yours. It\'s marked on your map.', 4); if (typeof saveGame === 'function') saveGame(); return drawPhone(); }
  if (k === 'medic') { closeUI(); return callMedic(); } if (k === 'cab') { closeUI(); return callTaxi(); } if (k === 'cabx') { if (CAB.on && !CAB.ride) { chaufLeave(CAB.on.D); CAB.on = null; } return drawPhone(); } if (k === 'cabgo' && PHONE.pick) return cabGo(PHONE.pick.x, PHONE.pick.z, PHONE.pick.name);
}
{ const _om = objectiveMarks; objectiveMarks = function () { const m = _om(); if (phoneDead()) return m; if (PHONE.garage && !GARAGE.owned && !m.some(q => q[2] === 'Lot for sale')) m.push([GARAGE.x, GARAGE.z - 36, 'Garage for sale']); if (CAB.on && !CAB.ride) m.push([CAB.on.D.V.x, CAB.on.D.V.z, 'Taxi']); if (CAB.ride && CAB.on.to) m.push([CAB.on.to.x, CAB.on.to.z, CAB.on.to.name]); if (MEDIC.on) m.push([MEDIC.on.D.V.x, MEDIC.on.D.V.z, 'Ambulance']); return m; }; }
/* E beside your waiting taxi gets you in too, rather than dragging its driver out */
addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && G && !G.ended && !G.paused && !G.ui && cabNear()) { e.stopImmediatePropagation(); e.preventDefault(); cabIn(); } }, true);
addEventListener('keydown', e => {
  if (!G || G.ended || e.repeat || G.paused || (e.target && e.target.tagName === 'INPUT')) return;
  if (e.code === 'KeyJ') { if (G.ui === 'phone') closeUI(); else if (!G.ui) openPhone(CAB.ride ? 'taximap' : 'home'); return; }
  if (G.ui) return; if (e.code === 'KeyT') { if (CAB.ride) exitCar(); else if (cabNear()) cabIn(); } if (e.code === 'Space' && CAB.ride) cabSkip();
});
{ const _jt = jobsTick; jobsTick = function (dt) { _jt(dt); if (!G || G.ended) return; dt = Math.min(dt, .05); if (phoneDead()) { if (CAB.ride) cabOut('lost'); if (CAB.on) { chaufGone(CAB.on.D); CAB.on = null; } if (MEDIC.on) { if (MEDIC.on.a && !MEDIC.on.a.gone) removeActor(MEDIC.on.a); chaufGone(MEDIC.on.D); MEDIC.on = null; } return; }
    gotoTick(); medicTick(dt); cabTick(dt); for (let i = CHAUF_OUT.length - 1; i >= 0; i--) { const D = CHAUF_OUT[i]; if (D.V === PCAR || D.V.gone) { CHAUF_OUT.splice(i, 1); continue; } D.outT += dt; chaufTick(D, dt, 15); const p = playerXZ(); if (Math.hypot(D.V.x - p[0], D.V.z - p[1]) > 130 || D.outT > 60) { chaufGone(D); CHAUF_OUT.splice(i, 1); } }
    const near = !G.ui && cabNear(); let h = $('cabhint'); if (near && !h) { h = document.createElement('div'); h.id = 'cabhint'; h.innerHTML = '<kbd>T</kbd> or <kbd>E</kbd> Get in the back'; document.body.appendChild(h); } if (h) h.hidden = !near; }; }
