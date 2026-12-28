'use strict';
// ======================================================================
//  Phase 4: the six downtown towers have interiors. Nothing inside a
//  tower exists until you walk in: the lobby is generated behind a
//  loading screen, each floor is generated when the elevator or stairs
//  take you there, and the previous one is deleted. Rooms are one of 30
//  variations (50% occupied, 30% of occupants armed, 30% good loot) and
//  remember being broken into. The Grand Helix Hotel rents rooms.
// ======================================================================
const TOWER_KIND = ['hotel', 'offices', 'apartments', 'apartments', 'offices', 'apartments'];
const TOWER_DEF = TOWERS.map(([x, z, name, h], i) => ({ i, x, z, name, short: name, h, hotel: i === 0, kind: TOWER_KIND[i], w: 52, floors: Math.max(12, Math.floor(h / 3.6) - 3), door: [x, z - 30.5], out: [x, z - 32], outYaw: 0 }));
const INTERIOR = { on: false, tower: null, floor: 0, ox: 3200, oz: 0, enteredT: 0, raidDone: false };
const ROOMSTATE = {};
const HOTEL_RATES = [['Standard king room', 189, [4, 18]], ['Deluxe room, city view', 289, [19, 38]], ['Corner suite', 649, [39, 55]]];
// 30 room variations: layout × who is home × what is there
const ROOM_VARIANTS = (() => {
  const out = [], r = seeded(4242);
  for (let i = 0; i < 30; i++) { const occupied = r() < .5, armed = occupied && r() < .3, loot = r() < .3 ? 'good' : r() < .75 ? 'minor' : 'none'; out.push({ layout: i % 3, occupied, armed, loot, decor: Math.floor(r() * 4) }); }
  return out;
})();
DISTRICTS.interior = { name: 'Interior', seed: 1 };

// ---------- going in and out ----------
function enterTower(i) { enterBuilding(TOWER_DEF[i]); }
function leaveTower() { leaveBuilding(); }
// leave an interior at once, without the walk out (teleports, loading a save): the city must never stay hidden
function exitInteriorNow() {
  if (G) G.doorPick = null;
  if (!INTERIOR.on && !INTERIOR.tower) { hideCity(false); return; }
  unloadDistrict('interior'); freeInteriorProps(); freeInteriorTex(); INTERIOR.on = false; INTERIOR.tower = null; hideCity(false); loadScreen(false); if (G) G.kickDoor = null; ELEVS = []; STAIRS = []; STREETDOOR = null;
}
function hideCity(on) {
  for (const k in DIST.built) if (k !== 'interior') DIST.built[k].group.visible = !on;
  for (const V of VEH) if (V !== PCAR) V.g.visible = !on;
  if (WORLD.propGroup) WORLD.propGroup.visible = !on; if (WORLD.lodGroup) WORLD.lodGroup.visible = !on;
  if (!on) WORLD.t = 0; // let the world pass re-apply render-distance visibility straight away
}
function placePlayer(x, z, y) { P.x = x; P.z = z; P.y = y; P.vy = 0; }
function goFloor(f) {
  closeUI(); const stairs = goFloor.stairs; goFloor.stairs = false;
  if (!stairs && ELEVS.length && !goFloor.riding) { goFloor.riding = true; liftDepart(f, () => { goFloor.riding = false; goFloorNow(f, false); }); return; }
  goFloorNow(f, stairs);
}
function goFloorNow(f, stairs) {
  const T = INTERIOR.tower;
  loadScreen(true, f ? `${stairs ? 'Climbing the stairs' : 'Elevator'} — floor ${f}` : 'Lobby');
  setTimeout(() => { unloadDistrict('interior'); INTERIOR.floor = f; buildInterior(f); const K = T.kind;
    if (!stairs && liftArrive()) {} else if (stairs && STAIRS[0]) { const S = STAIRS[0]; placePlayer(S.x, S.z, 0); P.yaw = Math.atan2(-S.nx, -S.nz); }
    else if (f) { if (K === 'offices') { placePlayer(INTERIOR.ox, INTERIOR.oz - 9.6, 0); P.yaw = Math.PI; } else { placePlayer(INTERIOR.ox, INTERIOR.oz, 0); P.yaw = Math.PI; } }
    else if (K === 'hotel') { placePlayer(INTERIOR.ox, INTERIOR.oz + 9, 0); P.yaw = 0; } else if (K === 'offices') { placePlayer(INTERIOR.ox, INTERIOR.oz + 5.8, 0); P.yaw = 0; } else { placePlayer(INTERIOR.ox, INTERIOR.oz + 3.6, 0); P.yaw = 0; }
    INTERIOR.enteredT = G.time; loadScreen(false); }, stairs ? 900 : 120);
}
function floorMenu(stairs) {
  const T = INTERIOR.tower, list = [];
  if (typeof AFTER !== 'undefined' && AFTER.trapped) { if (!stairs) { toast('The lift is dead. Find the stairs!', 2); return; } const f0 = INTERIOR.floor, opts = [1, 3, 6, 12].filter(n => f0 - n >= 0).map(n => [`Run down ${n} floor${n > 1 ? 's' : ''}${f0 - n === 0 ? ' — to the lobby' : ''}`, () => { AFTER.trapped.deadline -= n * 2.4; goFloor.stairs = true; goFloor(f0 - n); }]); if (f0 > 0 && !opts.some(o => /lobby/.test(o[0]))) opts.push([`Keep running — all ${f0} floors to the lobby`, () => { AFTER.trapped.deadline -= f0 * 2.4; goFloor.stairs = true; goFloor(0); }]); dlg('Stairwell', `Dust is pouring down the stairwell. ${Math.max(0, Math.ceil(AFTER.trapped.deadline - G.time))} seconds.`, opts); return; }
  if (INTERIOR.floor !== 0) list.push(0);
  if (stairs) { for (const f of [INTERIOR.floor + 1, INTERIOR.floor - 1]) if (f > 0 && f <= T.floors && !list.includes(f)) list.push(f); } /* the stairs go one floor at a time too */
  const mine = G.hotelRoom && G.hotelRoom.tower === T.i ? G.hotelRoom.floor : null;
  if (mine && mine !== INTERIOR.floor) list.push(mine);
  if (T.floors <= 9) { for (let f = 1; f <= T.floors; f++) if (f !== INTERIOR.floor && f !== mine && !list.includes(f)) list.push(f); }
  else for (let f = 3; f <= T.floors && list.length < 9; f += Math.max(2, Math.floor(T.floors / 7))) if (f !== INTERIOR.floor && f !== mine) list.push(f);
  if (!list.includes(T.floors) && list.length < 10) list.push(T.floors);
  goFloor.stairs = !!stairs;
  dlg(stairs ? 'Stairwell' : 'Elevator', stairs ? 'It\'s a long climb. Which floor?' : 'Which floor?', list.map(f => [f === 0 ? 'Lobby' : f === mine ? `Floor ${f} — your room` : f === T.floors ? `Floor ${f} (top)` : `Floor ${f}`, () => goFloor(f)]).concat([['Stay here.', closeUI]]));
}
// ---------- generating the interiors ----------
function buildInterior(f) {
  const T = INTERIOR.tower; DISTRICTS.interior.seed = 1000 + (typeof T.i === 'number' ? T.i : strHash(T.i) % 100000) * 997 + f * 31;
  ELEVS = []; STAIRS = []; STREETDOOR = null;
  const rec = beginBuild('interior'); interiorMats();
  try {
    if (f === 0) { if (T.kind === 'hotel') buildLobby(T, rec); else if (T.kind === 'offices') buildOfficeLobby(T, rec); else buildAptLobby(T, rec); }
    else if (T.kind === 'offices') buildOfficeFloor(T, f, rec); else buildFloor(T, f, rec);
  } finally { endBuild('interior', rec); }
  if (typeof onInteriorBuilt === 'function') onInteriorBuilt();
}
function cityWindowTex() { return cityWindowTex.t || (cityWindowTex.t = ctex(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fa6cf'); g.addColorStop(1, '#d9e2e8'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const bw = rand(20, 50), bh = rand(60, 230), bx = rand(0, w); x.fillStyle = `hsl(210,10%,${rand(35, 60)}%)`; x.fillRect(bx, h - bh, bw, bh); x.fillStyle = 'rgba(255,240,200,.5)'; for (let k = 0; k < 20; k++) x.fillRect(bx + rand(2, bw - 4), h - rand(10, bh), 2, 3); } })); }
function buildLobby(T, rec) {
  const ox = INTERIOR.ox, oz = INTERIOR.oz, W = 30, Dp = 24, x0 = ox - W / 2, x1 = ox + W / 2, z0 = oz - Dp / 2, z1 = oz + Dp / 2;
  sbox(ox, -.1, oz, W, .1, Dp, IM ? IM.marble : MAT.granite, false, 3); sbox(ox, 3.6, oz, W, .2, Dp, MAT.ceil, false, 1.2);
  const lw = IM.wallp; wall('x', z0, x0, x1, [{ c: ox, w: 1.1, h: H }], lw); wall('x', z1, x0, x1, [{ c: ox + 5, w: 4.4, h: H }, { c: x1 - 2.5, w: 3.0, h: H }], lw); wallSeg(x0, z0, x0, z1, lw, 0, 3.8, true, .3); wallSeg(x1, z0, x1, z1, lw, 0, 3.8, true, .3);
  streetDoor(ox, z0, 0, 1, 'glass'); for (const e of [-1, 1]) plane(cityWindowTex(), ox + e * 8, 1.8, z0 + .2, 0, 12, 3, true).material.color.setHex(0x8a96a4); // glass frontage onto the street
  liftBank(ox + 5, z1, 0, -1, 2, rec, { wall: lw, wallH: 3.7 }); stairwell(x1 - 2.5, z1, 0, -1, rec, 3.7);
  lightsAt(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 5, 3.6);
  // reception / concierge
  sbox(ox - 6, 0, oz + 4, 6, 1.1, 1, MAT.wood, { cover: true }); sbox(ox - 6, 1.1, oz + 4, 6.2, .06, 1.2, MAT.granite || MAT.black, false); sign(T.hotel ? 'RECEPTION' : 'CONCIERGE', ox - 6, 3.4, z1 - .2, Math.PI, 4, .5, '#13202b', '#f2c230');
  sign(T.name.toUpperCase(), ox, 4.1, z1 - .2, Math.PI, 10, .7, '#13202b', '#f1efe6');
  const clerk = spawnActor({ look: T.hotel ? 'reception' : 'guard', name: T.hotel ? 'Front desk' : 'Concierge', team: 'civ', role: 'civ', x: ox - 6, z: oz + 5.2, h: Math.PI, hp: 60, pose: 'cross' }); clerk.home = [ox - 6, oz + 5.2, Math.PI]; rec.actors.push(clerk);
  addInteract(ox - 6, 1.3, oz + 3.4, T.hotel ? 'Front desk — book a room' : 'Concierge', () => T.hotel ? hotelDesk(T) : leaseDesk(T, 'Concierge'), { r: 2.5, dyn: () => T.hotel ? 'Front desk — book a room' : 'Talk to the concierge', follow: clerk });
  // elevators and stairs on the back wall
  // seating groups: a sofa facing two armchairs across a coffee table, under a chandelier (real models)
  const sofaK = T.hotel || T.i % 2 ? 'sofa1' : 'sofa3';
  for (const s of [-1, 1]) {
    const gx = ox + s * 8.5, gz = oz - 4;
    if (!placeProp(sofaK, gx + s * 1.6, 0, gz, s > 0 ? -Math.PI / 2 : Math.PI / 2)) placeProp('sofa', gx + s * 1.6, 0, gz, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    solid(gx + s * 1.6 - .5, 0, gz - 1, gx + s * 1.6 + .5, .7, gz + 1, { cover: true });
    placeProp('ctable', gx, 0, gz, Math.PI / 2); for (const dz of [-.8, .8]) placeProp(T.hotel ? 'armchair2' : 'lounge', gx - s * 1.5, 0, gz + dz, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    placeProp('plant3', ox + s * 13, 0, z0 + 1.5, 0);
    if (ASSETS.props.chandelier) placeProp('chandelier', gx, 3.6 - ASSETS.props.chandelier.size.y, gz, 0);
    placeProp('frame', s > 0 ? x1 - .2 : x0 + .2, 1.6, oz + 2, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  if (ASSETS.props.chandelier) placeProp('chandelier', ox, 3.6 - ASSETS.props.chandelier.size.y * 1.1, oz + 1, 0, 1.1);
  if (T.hotel) placeProp('coffeecart', ox - 10.5, 0, oz + 6, Math.PI);
  placeProp('mirror', ox + 11, 1.2, z1 - .2, Math.PI);
  for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { const a = spawnActor({ look: 'civilian', name: T.hotel ? 'Guest' : 'Resident', team: 'civ', role: 'civ', x: ox + rand(-10, 10), z: oz + rand(-8, 2), h: rand(0, TAU), hp: 60, pose: Math.random() < .5 ? 'cross' : null, app: { fem: Math.random() < .5 } }); a.home = [a.x, a.z, a.h]; rec.actors.push(a); }
}
// a corridor of rooms: hotel rooms (with en-suite bathrooms) or flats (kitchen, living room, bedroom, bathroom)
function buildFloor(T, f, rec) {
  const I = IM, D = doorMats(), hotel = T.kind === 'hotel', ox = INTERIOR.ox, oz = INTERIOR.oz;
  const nSide = hotel ? 6 : clamp(Math.round((T.w || 40) / 12), 2, 6), rw = hotel ? 9.6 : 10.4, rd = hotel ? 7 : 8.4, cw = hotel ? 3.2 : 2.6;
  const L = 4 + nSide * (rw + 1.2) + 2.4, x0 = ox - L / 2, x1 = ox + L / 2;
  sbox(ox, -.1, oz, L, .1, cw, hotel ? I.carpetR : pick([I.carpet, I.lam]), false, 2); sbox(ox, -.11, oz, L, .1, cw + 2 * rd, I.lam, false, 2); sbox(ox, 3, oz, L, .12, cw + 2 * rd, I.ceil, false, 2);
  lightsAt(x0, oz - cw / 2, x1, oz + cw / 2, hotel ? 5 : 6, 3);
  const cwall = hotel ? I.wallp : I.wall;
  wallSeg(x0, oz - cw / 2 - rd, x1, oz - cw / 2 - rd, cwall, 0, 3, true, .3); wallSeg(x0, oz + cw / 2 + rd, x1, oz + cw / 2 + rd, cwall, 0, 3, true, .3);
  wallSeg(x0, oz - cw / 2 - rd, x0, oz + cw / 2 + rd, cwall, 0, 3, true, .3); wall('z', x1, oz - cw / 2 - rd, oz + cw / 2 + rd, [{ c: oz, w: 3.0, h: H }], cwall);
  // lifts in the middle of one side, stairwell at the east end, exit signs, extinguisher, art
  const lift = T.floors > 4 || hotel, hi = Math.ceil(nSide / 2), gapC = x0 + 2 + (hi - 1) * (rw + 1.2) + rw + 1.8;
  if (lift) liftBank(gapC, oz - cw / 2, 0, 1, 1, rec, { wall: cwall }); else wallSeg(gapC - 1.2, oz - cw / 2, gapC + 1.2, oz - cw / 2, cwall, 0, 3, true, .3);
  wallSeg(gapC - 1.2, oz + cw / 2, gapC + 1.2, oz + cw / 2, cwall, 0, 3, true, .3);
  stairwell(x1, oz, -1, 0, rec, 3.1); sign('EXIT', x1 - .2, 2.75, oz + 1.1, -Math.PI / 2, .5, .16, '#12a350', '#fff');
  sign(`FLOOR ${f}`, ox + 2.6, 2.2, oz - cw / 2 + .17, 0, 1.4, .3, '#13202b', hotel ? '#f2c230' : '#f1efe6');
  placeProp('ext', x0 + .4, 0, oz + cw / 2 - .3, Math.PI); placeProp('pullstation', x0 + .2, 1.2, oz, Math.PI / 2);
  // rooms
  for (let k = 0; k < nSide * 2; k++) {
    const side = k < nSide ? -1 : 1, idx = k % nSide, rx0 = x0 + 2 + idx * (rw + 1.2) + (idx >= nSide / 2 ? 2.4 : 0), rx1 = rx0 + rw, wallZ = oz + side * cw / 2, backZ = oz + side * (cw / 2 + rd);
    const num = f * 100 + k + 1, key = `${T.i}-${f}-${k}`, st = ROOMSTATE[key] || (ROOMSTATE[key] = { broken: false, searched: {}, at: 0 }), mine = G.hotelRoom && G.hotelRoom.tower === T.i && G.hotelRoom.floor === f && G.hotelRoom.room === k;
    const du = hotel ? 2.9 : 1.3, dc = rx0 + du;
    const door = hotel ? { name: `${num}`, style: 'flush', mat: 'wood', card: true, locked: !st.broken && !mine, lockable: true, wallH: 3, h: 2.1 }
      : { name: `${num}`, style: 'panel', mat: pick(['white', 'navy', 'oxblood', 'forest', 'charcoal', 'cream']), peep: true, deadbolt: true, locked: !st.broken && !mine, lockable: true, wallH: 3, h: 2.1 };
    wall('x', wallZ, rx0 - .6, rx1 + .6, [{ c: dc, w: 1.0, door }], cwall);
    const d = DOORS[DOORS.length - 1]; if (d && d.name === `${num}`) { d.room = { key, st, num, mine, T, f, k }; if (st.broken) d.locked = false; }
    for (const rx of [rx0 - .6, rx1 + .6]) wallSeg(rx, wallZ, rx, backZ, I.wall, 0, 3, true, .2);
    // number plaque beside the door, a wall light, a picture between doors
    const pz = wallZ - side * .17; sign(`${num}`, dc + .75, 1.6, pz, side < 0 ? 0 : Math.PI, .26, .14, hotel ? '#2a2016' : '#1d2226', '#e9d8a6');
    sbox(rx1 - .4, 2.1, pz + (side < 0 ? .02 : -.02), .14, .22, .08, D.brass, false); sbox(rx1 - .4, 2.12, pz + (side < 0 ? .05 : -.05), .1, .14, .04, MAT.lamp, false);
    if (idx % 2 === 0) placeProp('frameF', rx0 + rw * .7, 1.6, pz, side < 0 ? 0 : Math.PI, .8);
    const variant = ROOM_VARIANTS[Math.floor(seeded(DISTRICTS.interior.seed * 13 + num)() * 30)];
    if (hotel) furnishRoom(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, num, f, T);
    else furnishFlat(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, num, f, T, variant);
    if (!hotel) residentFor(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, variant, 6.5);
    addInteract(dc, 1.2, wallZ - side * .6, '', () => roomDoorMenu(d), { r: 1.8, dyn: () => d.locked ? (mine ? `${hotel ? 'Room' : 'Flat'} ${num} — yours (keycard)` : `${hotel ? 'Room' : 'Flat'} ${num} — locked`) : `${hotel ? 'Room' : 'Flat'} ${num}`, cond: () => d.locked });
  }
  // people in the corridor: guests, residents, housekeeping — witnesses
  for (let i = 0; i < (Math.random() * 3 | 0); i++) { const a = spawnActor({ look: hotel && Math.random() < .3 ? 'reception' : 'civilian', name: hotel && Math.random() < .3 ? 'Housekeeping' : hotel ? 'Guest' : 'Resident', team: 'civ', role: 'civ', x: x0 + rand(6, L - 6), z: oz + rand(-.6, .6), h: rand(0, TAU), hp: 60, app: { fem: Math.random() < .5 } }); a.home = [a.x, a.z, a.h]; rec.actors.push(a); }
  // police search high floors when you are wanted and they had time to follow
  if (WANTED.hot && WANTED.stars >= 4 && Math.random() < .45) later(rand(25, 60), () => { if (!INTERIOR.on || INTERIOR.floor !== f) return; const k = depotTakeCar(WANTED.stars >= 5, 3, 'station'); if (!k) return; const crew = spawnPolice(ox + 1, oz, 3, WANTED.stars >= 5); crew.forEach(o => { o.role = 'hunt'; o.depot = k; o.lastSeen = [ox, oz]; o.lastSeenT = G.time; }); rec.actors.push(...crew); say('SWAT', 'Elevator\'s open — clear this floor!', false, 3); });
}
// who is home: 50% occupied, 30% of occupants armed. Coming back 5+ minutes after a break-in, someone is waiting.
function residentFor(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, v, depthAt) {
  const guarded = st.broken && G.time - st.at > 300, occupied = !mine && (guarded || (!st.broken && v.occupied)), armed = guarded || v.armed;
  if (!occupied) return;
  const a = spawnActor({ look: guarded && Math.random() < .5 ? 'police' : 'civilian', name: guarded ? 'Waiting resident' : 'Resident', team: 'civ', role: 'civ', x: rx0 + rand(5.4, 8.2), z: wallZ + side * depthAt, h: side < 0 ? Math.PI : 0, hp: 60, sit: !armed && Math.random() < .4, app: { fem: Math.random() < .5 } });
  a.home = [a.x, a.z, a.h]; a.resident = { key, armed, room: { rx0, rx1, wallZ, backZ } }; rec.actors.push(a);
}
function furnishRoom(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, num, f, T) {
  const r = seeded(DISTRICTS.interior.seed * 13 + num), v = ROOM_VARIANTS[Math.floor(r() * 30)], cx = (rx0 + rx1) / 2, depth = Math.abs(backZ - wallZ), mz = (wallZ + backZ) / 2, inZ = z => wallZ + side * z;
  windowView(cx + 1, 1.6, backZ - side * .17, side < 0 ? 0 : Math.PI, rx1 - rx0 - 3, 1.7, IM.curtain);
  // en-suite: a tiled bathroom beside the door (shower, toilet, vanity, towels)
  { const I = IM, X = u => rx0 + u, Zf = w => wallZ + side * w, wm = I.wallp, fc = (du, dw) => Math.atan2(du, dw * side);
    sbox(X(.7), .012, Zf(1.5), 2.4, .006, 2.6, I.tileF, false, 1); sbox(cx, -.005, mz, rx1 - rx0 + 1.2, .012, depth, IM.carpet, false, 2);
    wall('z', X(1.9), Math.min(Zf(.15), Zf(2.8)), Math.max(Zf(.15), Zf(2.8)), [{ c: Zf(1.45), w: .8, door: { style: 'flush', mat: 'white', wallT: .3, wallH: 3, h: 2.05 } }], wm);
    wall('x', Zf(2.8), X(-.5), X(1.9), [], wm);
    for (const [a, b, c, d] of [[-.48, 1.73, 2.62, 2.63], [-.48, -.47, .3, 2.63]]) sbox(X((a + b) / 2), 0, Zf((c + d) / 2), Math.abs(b - a), 2.1, Math.abs(d - c), I.tileW, false, 1);
    shower(X(-.05), Zf(2.2), fc(0, -1), .9, .9); toilet(X(1.3), Zf(2.8 - .45), fc(0, -1)); vanity(X(.55), Zf(.62), fc(0, 1), .8);
    sbox(X(1.6), 1.1, Zf(1.0), .03, .6, .5, I.towel, false); placeProp('cleaner', X(1.6), 0, Zf(.45), 0); LIGHTPTS.push([X(.7), Zf(1.5)]); }
  // bed, nightstand, dresser, wardrobe, desk / sofa / kitchenette depending on the layout
  // furniture: real Poly Haven models (bed, nightstand, dresser/sideboard, sofa, coffee table, armchair, lamp, pictures),
  // with simple boxes as the fallback if a model didn't load. Models face +z, so faceDoor turns them toward the door.
  const faceDoor = side < 0 ? 0 : Math.PI, faceBack = faceDoor + Math.PI, lux = f >= 39 || v.decor === 3, hasP = k => !!ASSETS.props[k];
  const bedX = v.layout === 1 ? rx1 - 2.2 : rx0 + 2.2, bedZ = inZ(depth - 1.3);
  solid(bedX - 1, 0, Math.min(inZ(depth - 2.4), inZ(depth - .1)), bedX + 1, .6, Math.max(inZ(depth - 2.4), inZ(depth - .1)), { cover: true });
  if (!(lux && hasP('bedG') && placeProp('bedG', bedX, 0, bedZ, faceDoor, propFit('bedG', 0, 0, 2.3)))) {
    // a modern hotel bed: dark base, white mattress and duvet, upholstered headboard, real throw pillows
    sbox(bedX, 0, bedZ, 2, .3, 2.2, MAT.dark, false); sbox(bedX, .3, bedZ, 1.96, .26, 2.16, MAT.white, false); sbox(bedX, .56, bedZ + side * -.25, 2.02, .08, 1.5, pick([MAT.offwhite, MAT.white]), false);
    sbox(bedX, 0, inZ(depth - .12), 2.3, 1.3, .14, pick([MAT.dark, MAT.wood, MAT.navy || MAT.dark]), false);
    if (!placeProp('pillows', bedX, .56, inZ(depth - .5), faceDoor, .85)) sbox(bedX, .56, inZ(depth - .45), 1.8, .2, .4, MAT.white, false);
  }
  const ns = [bedX + (v.layout === 1 ? -1.45 : 1.45), inZ(depth - .45)];
  if (!placeProp(v.decor % 2 ? 'nightstand' : 'sidetable', ns[0], 0, ns[1], faceDoor, propFit(v.decor % 2 ? 'nightstand' : 'sidetable', .5, 0, 0))) sbox(ns[0], 0, ns[1], .5, .55, .45, MAT.wood, false);
  if (hasP('frameS')) placeProp('frameS', ns[0], hasP(v.decor % 2 ? 'nightstand' : 'sidetable') ? ASSETS.props[v.decor % 2 ? 'nightstand' : 'sidetable'].size.y * (propFit(v.decor % 2 ? 'nightstand' : 'sidetable', .5, 0, 0)[1] || 1) : .55, ns[1], faceDoor + .3, .8);
  const dr = [v.layout === 1 ? rx0 + .45 : rx1 - .45, inZ(depth * .45)], drFace = v.layout === 1 ? Math.PI / 2 : -Math.PI / 2, drK = lux || v.decor > 1 ? 'sideboard' : 'drawers';
  solid(dr[0] - .3, 0, dr[1] - .75, dr[0] + .3, .9, dr[1] + .75, { cover: true });
  if (placeProp(drK, dr[0], 0, dr[1], drFace, propFit(drK, 1.5, 0, 0))) {
    const top = ASSETS.props[drK].size.y * propFit(drK, 1.5, 0, 0)[1];
    if (drK === 'sideboard') { sbox(dr[0], top, dr[1], .08, .62, 1.05, MAT.black, false); sbox(dr[0] + (v.layout === 1 ? .05 : -.05), top + .05, dr[1], .01, .55, 1, MAT.black, false); } // flat-screen TV
    else placeProp('mirror', v.layout === 1 ? rx0 - .55 : rx1 + .55, top + .15, dr[1], drFace, .8);
    if (v.loot === 'good' && !mine) placeProp('laptop', dr[0], top, dr[1] + .3, drFace);
  } else sbox(dr[0], 0, dr[1], .6, .9, 1.4, MAT.wood, false);
  if (v.layout !== 2) {
    const sk = ['sofa', 'sofa1', 'sofa3', 'sofa'][v.decor]; if (!placeProp(sk, cx + 1.4, 0, inZ(1.4), faceBack, sk === 'sofa' ? .9 : 1)) placeProp('sofa', cx + 1.4, 0, inZ(1.4), faceBack, .9);
    solid(cx + .45, 0, Math.min(inZ(1), inZ(1.9)), cx + 2.35, .7, Math.max(inZ(1), inZ(1.9)), { cover: true });
    placeProp('ctable', cx + 1.4, 0, inZ(2.6), 0, .85); placeProp(lux ? 'lounge' : 'armchair2', cx + (v.layout === 1 ? -2.1 : 2.1), 0, inZ(2.3), faceBack + (v.layout === 1 ? -.9 : .9));
  } else {
    sbox(cx, 0, inZ(1.2), 2.4, .9, .6, MAT.steel, true); sbox(cx, .9, inZ(1.2), 2.5, .04, .65, MAT.granite || MAT.black, false);
    placeProp('stove', cx - 1.65, 0, inZ(1.2), faceBack, propFit('stove', .75, 0, 0)); solid(cx - 2.05, 0, Math.min(inZ(.85), inZ(1.55)), cx - 1.25, .9, Math.max(inZ(.85), inZ(1.55)), { cover: true });
    placeProp('cafetable', cx + .5, 0, inZ(3), 0); placeProp('cafechair', cx + .5, 0, inZ(3.7), faceDoor); placeProp('cafechair', cx + .5, 0, inZ(2.3), faceBack);
  }
  placeProp('frame', v.layout === 1 ? rx1 + .55 : rx0 - .55, 1.35, inZ(depth * .45), v.layout === 1 ? -Math.PI / 2 : Math.PI / 2, .8);
  const lampK = v.decor === 2 && hasP('fan') ? 'fan' : 'pendant'; if (hasP(lampK)) placeProp(lampK, cx, 3 - ASSETS.props[lampK].size.y, inZ(depth * .5), 0);
  if (T.hotel && !mine && v.occupied) placeProp('suitcase', bedX, 0, inZ(depth - 2.8), faceDoor + 1.2, .9);
  if (v.decor % 2) placeProp('plant3', rx1 - .7, 0, inZ(.8), 0, .7);
  // loot containers
  const loot = mine ? 'none' : v.loot;
  for (const [i, [x, z, nm]] of [[0, [ns[0], ns[1], 'nightstand']], [1, [dr[0], dr[1], 'dresser']]]) addInteract(x, .8, z, `Search the ${nm}`, () => searchSpot2(st, i, loot, nm), { r: 1.6, cond: () => !st.searched[i] });
  if (v.loot === 'good' && !mine) { sbox(dr[0], .9, dr[1], .4, .35, .4, MAT.dsteel, false); addInteract(dr[0], 1.1, dr[1], 'Crack the wall safe', () => searchSpot2(st, 2, 'safe', 'safe'), { r: 1.6, cond: () => !st.searched[2] }); }
  residentFor(rx0, rx1, wallZ, backZ, side, st, key, mine, rec, v, depth * .6);
}
// ---------- break-ins ----------
function roomDoorMenu(d) {
  const R = d.room;
  if (R.mine) { d.locked = false; openDoor(d, P.x, P.z, 3); AU.tone(1800, .05, 'sine', .05); toast('Keycard accepted.', 1.2); return; }
  dlg(R.office ? 'Manager\'s office' : `${R.T.kind === 'hotel' ? 'Room' : 'Flat'} ${R.num}`, R.office ? 'Locked. A nameplate, a frosted window, a cheap lock.' : R.T.kind === 'hotel' ? 'Locked. You can hear the air conditioning inside.' : pick(['Locked. A television is on somewhere inside.', 'Locked. A welcome mat, a deadbolt.', 'Locked. It smells like someone is cooking.']), [['Knock', () => { closeUI(); AU.tone(160, .08, 'square', .1); AU.tone(160, .08, 'square', .1, .2); toast(ACTORS.some(a => a.resident && a.resident.key === R.key && a.alive) ? '"Who is it?" Someone is home.' : 'No answer.', 2.5); }],
    ...(typeof hasTool === 'function' && hasTool('crowbar') ? [['Pry it open with the crowbar (3 s, a loud crack)', () => { closeUI(); startPry(d); }]] : []),
    [hasTool && hasTool('lockpicks') ? 'Pick the lock with your pick set (quiet, about 3 s)' : 'Pick the lock (quiet, about 6 s — don\'t move)', () => { closeUI(); startLockpick(d); }],
    ['Kick it in (fast, loud — may take a few kicks)', () => { closeUI(); startKick(d); }], ['Walk away.', closeUI]]);
}
function breakIn(d, loud) {
  if (!d.room) { d.locked = false; d.jammed = false; openDoor(d, P.x, P.z, 999); if (loud) { AU.tone(70, .3, 'square', .35); P.kick += .06; } return; }
  const R = d.room; d.locked = false; openDoor(d, P.x, P.z, 999); R.st.broken = true; R.st.at = G.time;
  if (loud) { AU.tone(70, .3, 'square', .35); AU.tone(140, .1, 'sawtooth', .2); P.kick += .06; }
  const res = ACTORS.find(a => a.resident && a.resident.key === R.key && a.alive && !a.gone);
  if (res) {
    if (res.resident.armed) { res.team = 'owner'; res.weapon = 'pistol'; res.wpn = NPCW.pistol; res.mag = res.wpn.mag; res.role = 'hold'; res.holdPt = [res.x, res.z]; res.drawn = true; res.sit = false; res.fireCd = rand(.5, 1.1); say('Resident', pick(['Get out of my home!', 'I have a gun! GET OUT!', 'Wrong apartment, buddy!']), false, 2.5); }
    else { res.scaredT = 60; res.pose = 'cower'; res.sit = false; say('Resident', pick(['Please! Take whatever you want!', 'Don\'t hurt me!', 'I\'m calling the police!']), false, 2.5); }
    crime(3, 'home invasion');
  } else reportBreakIn(loud, R); // only witnesses or the building's cameras can report it
}
function searchSpot2(st, i, loot, nm) {
  if (st.searched[i] || G.searching) return;
  searchAnim(loot === 'safe' ? 5 : nm === 'desk' || /drawer/.test(nm) ? 2.2 : 2.8, loot === 'safe' ? 'Working the dial…' : `Searching the ${nm}…`, () => searchSpot2Now(st, i, loot, nm), { safe: loot === 'safe' });
}
function searchSpot2Now(st, i, loot, nm) {
  if (st.searched[i]) return; st.searched[i] = true; AU.tone(400, .05, 'square', .04);
  let msg = `Nothing in the ${nm}.`;
  if (loot === 'safe') { const c = Math.round(rand(800, 2500)); G.money += c; msg = `The safe opens: ${money(c)} in cash.`; if (Math.random() < .6) INV.add({ t: 'loot', name: 'Jewellery', value: 180 + Math.round(rand(0, 400)), wt: .1 }); }
  else if (loot === 'good') { const c = Math.round(rand(300, 1200)); G.money += c; const L = pick(['laptop', 'watch', 'jewelry']); INV.add({ t: 'loot', name: LOOT_ITEMS[L][0], value: LOOT_ITEMS[L][1], wt: LOOT_ITEMS[L][2] }); msg = `Jackpot: ${money(c)} and a ${LOOT_ITEMS[L][0].toLowerCase()}.`; }
  else if (loot === 'minor' && Math.random() < .7) { if (Math.random() < .5) { INV.add({ t: 'loot', name: 'Smartphone', value: 120, wt: .2 }); msg = 'An old smartphone. The pawn shop might want it.'; } else { const c = Math.round(rand(20, 80)); G.money += c; msg = `${money(c)} in loose change and bills.`; } }
  toast(msg, 3);
}
// ---------- apartment buildings: the super / concierge rents you a flat ----------
const LEASE_OPEN = ['Ight, you want a flat?', 'You lookin\' for a place? I got a couple flats open.', 'Hey. You here about the apartment?', 'Need a flat? We got vacancies.', 'You a resident? No? You want a flat, then?'];
function leaseDesk(T, who) {
  const top = Math.max(2, T.floors || 6), mine = G.hotelRoom && G.hotelRoom.tower === T.i ? G.hotelRoom : null;
  if (mine) { dlg(who, pick([`Hey, it's you. You're in ${mine.num}, floor ${mine.floor}. Lifts are behind me.`, `Flat ${mine.num}, floor ${mine.floor} — same as yesterday. Rent's paid up.`]), [['Thanks.', closeUI], ['I want to move out.', () => { G.hotelRoom = null; dlg(who, 'Ight. Leave the keys on the counter.', [['Okay.', closeUI]]); }]]); return; }
  const offers = [['A one-bed', 850, [2, Math.min(top, 6)]], ['A two-bed with a balcony', 1250, [Math.min(top, 4), Math.min(top, 14)]]]; if (top >= 10) offers.push(['The penthouse', 3400, [top, top]]);
  const opts = offers.map(([n, price, [f0, f1]]) => { const f = Math.round(rand(f0, f1)), k = Math.floor(rand(0, 4)); return [`${n} on floor ${f} — ${money(price)} a month`, () => {
    if (G.money < price) { dlg(who, pick(['Come back when you got the money.', 'That\'s first month up front, friend.']), [['Fine.', closeUI]]); return; }
    G.money -= price; G.hotelRoom = { tower: T.i, floor: f, room: k, num: f * 100 + k + 1 }; AU.ok();
    dlg(who, `Ight. Flat ${G.hotelRoom.num}, floor ${f}. Here's your keys — don't lose 'em, the locksmith's fifty bucks.`, [['Thanks.', closeUI]]); }]; });
  opts.push(['Just visiting.', () => dlg(who, pick(['Sign in, then. Who you seeing?', 'Ight, don\'t make a mess.', 'Visitors till ten, then you\'re out.']), [['Okay.', closeUI]])]);
  opts.push(['No thanks.', closeUI]);
  dlg(who, pick(LEASE_OPEN) + ` (You have ${money(G.money)}.)`, opts);
}
// ---------- the hotel front desk ----------
function hotelDesk(T) {
  const opts = HOTEL_RATES.map(([n, price, [f0, f1]]) => [`${n} — ${money(price)} / night`, () => {
    if (G.money < price) { toast('Not enough money.', 2); return; } G.money -= price; const f = Math.round(rand(f0, Math.min(f1, T.floors))), k = Math.floor(rand(0, 12));
    G.hotelRoom = { tower: T.i, floor: f, room: k, num: f * 100 + k + 1 }; AU.ok(); dlg('Front desk', `Room ${G.hotelRoom.num}, floor ${f}. Here's your keycard — checkout is at noon. Enjoy your stay.`, [['Thanks.', closeUI]]);
  }]);
  if (G.hotelRoom) opts.unshift([`Where is my room again?`, () => dlg('Front desk', `Room ${G.hotelRoom.num}, on floor ${G.hotelRoom.floor}. The elevators are behind you.`, [['Thanks.', closeUI]])]);
  opts.push(['Just looking.', closeUI]);
  dlg('Grand Helix Hotel — front desk', pick(['Hey there — you need a room tonight?', 'Evening! Checking in, or you want a room?', 'Welcome to the Grand Helix. Looking for a room?', 'Hi, hi. Room for one?']) + ` (You have ${money(G.money)}.)`, opts);
}
// residents with guns open fire once you are inside their room
function towerTick(dt) {
  entranceTick(dt); lockpickTick(dt); kickTick(dt); liftTick(dt); doorwayTick(dt);
  if (!INTERIOR.on) return;
  for (const a of ACTORS) { if (!a.resident || !a.alive || a.gone || a.team === 'owner' || !a.resident.armed) continue; const R = a.resident.room;
    if (P.x > R.rx0 && P.x < R.rx1 && (P.z - R.wallZ) * (R.backZ - R.wallZ) > 0) { a.team = 'owner'; a.weapon = 'pistol'; a.wpn = NPCW.pistol; a.mag = a.wpn.mag; a.role = 'hold'; a.holdPt = [a.x, a.z]; a.drawn = true; a.sit = false; say('Resident', 'Who are you?! Get out!', false, 2); crime(3, 'home invasion'); } }
}
