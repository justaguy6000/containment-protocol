'use strict';
// ======================================================================
//  Core systems: game-time scheduler, wanted stars (crimes, search,
//  losing the police), vehicles blocking bullets, money/stars HUD,
//  manual saves.
// ======================================================================

// ---------- scheduler: like setTimeout, but on game time, so it pauses with the game ----------
const TIMERS = [];
function later(sec, fn) { const T = { t: (G ? G.time : 0) + sec, fn }; TIMERS.push(T); return T; }
function laterCancel(T) { const i = T ? TIMERS.indexOf(T) : -1; if (i >= 0) TIMERS.splice(i, 1); }
function runTimers() {
  if (!G) return;
  let due = null; for (const T of TIMERS) if (G.time >= T.t) (due = due || []).push(T);
  if (!due) return; due.sort((a, b) => a.t - b.t); /* earliest first: two lines due in the same frame keep their order */
  for (const T of due) { const i = TIMERS.indexOf(T); if (i < 0) continue; /* cancelled by an earlier one */ TIMERS.splice(i, 1); try { T.fn(); } catch (e) { console.error(e); } }
}

// ---------- vehicles block bullets and sight ----------
const vehHeight = V => (V.type === 'swat' || V.type === 'van') ? 2.7 : V.type === 'suv' ? 1.9 : 1.5;
// distance along the ray (ox,oy,oz)+(dx,dy,dz)·t to the nearest vehicle body, or Infinity
function vehicleBlockT(ox, oy, oz, dx, dy, dz, maxT, skip) {
  let best = Infinity; vehicleBlockT.V = null;
  for (const V of VEH) {
    if (V === skip || !V.g.visible || V.gone) continue;
    const cx = V.x - ox, cz = V.z - oz, R = V.l / 2 + 1; if (cx * cx + cz * cz > (maxT + R) * (maxT + R)) continue;
    const c = Math.cos(V.h), s = Math.sin(V.h);
    // into the vehicle's frame: x across, z along, y up from the ground
    const px = -cx * c + cz * s, pz = -cx * s - cz * c, py = oy - 0.1;
    const vx = dx * c - dz * s, vz = dx * s + dz * c, vy = dy;
    const hw = V.w / 2, hl = V.l / 2, hh = vehHeight(V);
    let t0 = 0, t1 = maxT, ok = true;
    for (const [p, v, lo, hi] of [[px, vx, -hw, hw], [pz, vz, -hl, hl], [py, vy, 0, hh]]) {
      if (Math.abs(v) < 1e-6) { if (p < lo || p > hi) { ok = false; break; } continue; }
      let a = (lo - p) / v, b = (hi - p) / v; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) { best = t0; vehicleBlockT.V = V; }
  }
  return best;
}
// line of sight that also respects vehicles
function losVeh(ax, ay, az, bx, by, bz) {
  if (!los(ax, ay, az, bx, by, bz)) return false;
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
  return vehicleBlockT(ax, ay, az, dx / L, dy / L, dz / L, L - .3, P.inCar ? PCAR : null) === Infinity;
}

// ---------- wanted stars ----------
//  6: everyone (helicopter, SWAT, police, other stations) hunts you and shoots on sight, no surrender
//  5: everyone hunts you, surrender accepted     4: no helicopter     3: no other police stations
//  2: no SWAT                                     1: just regular police / facility security
const WANTED = { stars: 0, hot: false, cold: false, lastSeen: 0, crime: '', seenT: 0, seen: false, heliOn: false };
const SEARCH_TIME = 180;
// where the player is on the city map (inside a tower, that's its front door)
function playerWorldPos() { if (typeof INTERIOR !== 'undefined' && INTERIOR.on) { const o = INTERIOR.tower.out || INTERIOR.tower.door; return [o[0], o[1], 0]; } return [P.inCar ? PCAR.x : P.x, P.inCar ? PCAR.z : P.z, P.y || 0]; }
function crime(level, desc) {
  if (!G || G.ended || (CHEAT.nowanted && desc !== 'cheat menu')) return;
  const W = WANTED, prev = W.stars;
  if (level > W.stars) { W.stars = level; W.crime = desc; }
  if (typeof currentLook === 'function') W.knownLook = currentLook(); // what you looked like when you did it
  const wasHot = W.hot; W.hot = true; W.cold = false; W.lastSeen = G.time; W.seenT = 0; W.lastPos = playerWorldPos(); // the crime scene; a real sighting is checked next tick
  if (W.stars > prev) { toast(`WANTED ${'★'.repeat(W.stars)}${'☆'.repeat(6 - W.stars)} — ${desc}`, 4); AU.tone(520, .12, 'square', .08); AU.tone(390, .18, 'square', .08, .12); }
  if (!wasHot || W.stars > prev) wantedDispatch(prev);
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on && typeof buildingResponse === 'function') buildingResponse();
}
function wantedDispatch(prev) {
  const W = WANTED, s = W.stars, N = G.name;
  const msg = s >= 6 ? `All units, all agencies: ${N} is wanted for ${W.crime}. Air support is up. Lethal force authorised — do not attempt an arrest.`
    : s === 5 ? `All units: ${N}, wanted for ${W.crime}. Air support and tactical units responding.`
    : s === 4 ? `Units from neighbouring stations responding to Helix. Suspect ${N}, ${W.crime}.`
    : s === 3 ? `SWAT is rolling. Suspect ${N}, wanted for ${W.crime}.`
    : `Patrol units, be advised: ${N} is wanted for ${W.crime}.`;
  later(.8, () => G && !G.ended && say('Dispatch', msg, true, 6));
  // facility security turns on you inside the institute; outside, the police pursuit starts
  if (!G.rogue) goRogue('wanted');
  if (s >= 4 && !G.rogueCops && inNavArea(P.x, P.z)) { G.rogueCops = true; later(20, () => G && WANTED.hot && arriveRogueCops()); }
}
// who is hunting you right now (used for "did anyone see you?")
function huntersSeeRaw() { return huntersSee(true); }
function huntersSee(raw) {
  const disg = !raw && typeof isDisguised === 'function' && isDisguised();
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.downed || (a.team !== 'guard' && a.team !== 'police')) continue;
    if (a.role === 'staff' && WANTED.hot) continue;
    const d = dist2(a.x, a.z, P.x, P.z); if (d > 55) continue;
    if (disg && d > 4) continue; // a fresh outfit fools them unless they are right in your face
    if (canSee(a, P)) return true;
  }
  for (const V of PURSUERS) { if (V.leaving) continue; const tx = P.inCar ? PCAR.x : P.x, tz = P.inCar ? PCAR.z : P.z, d = dist2(V.x, V.z, tx, tz); if (d < 65 && losVeh(V.x, 1.6, V.z, tx, 1.2, tz) && !(disg && !P.inCar)) return true; }
  if (HELI && !HELI.leaving && WANTED.stars >= 5 && !inBuilding(P.x, P.z, P.y)) { const d = dist2(HELI.x, HELI.z, P.x, P.z); if (d < 70 && !(disg && !P.inCar)) return true; }
  return false;
}
function updateWanted(dt) {
  const W = WANTED; if (!W.stars || G.arrest) return;
  W.seenT -= dt;
  if (W.seenT <= 0) {
    W.seenT = .5; W.seen = huntersSee();
    if (W.seen) {
      if (typeof currentLook === 'function') W.knownLook = currentLook();
      W.lastSeen = G.time; W.lastPos = playerWorldPos();
      if (W.cold) { W.cold = false; W.hot = true; toast('They recognised you — the chase is back on!', 3); say('Dispatch', `Suspect ${G.name} spotted! All units converge!`, true, 4); if (!G.rogue) goRogue('wanted'); }
    }
  }
  if (W.hot && G.time - W.lastSeen > SEARCH_TIME) loseThem();
  // the helicopter only flies at 5+ stars
  if (W.hot && W.stars >= 5 && !inNavArea(P.x, P.z) && !HELI) { const L = W.lastPos || [P.x, P.z]; HELI = makeHeli(); HELI.x = DEPOTS.station.x; HELI.z = DEPOTS.station.z + 40; HELI.y = 40; } // Air-1 lifts off from Precinct 1's roof // launched toward the last sighting
  if (HELI && (W.stars < 5 || !W.hot) && !HELI.leaving) HELI.leaving = true;
}
// nobody has seen you for 3 minutes: the chase is called off (they still know your face)
function loseThem() {
  const W = WANTED; W.hot = false; W.cold = true;
  say('Dispatch', 'All units, we have lost the suspect. Resume patrol and keep your eyes open.', true, 5);
  toast('You lost them. The search has been called off — but they will still recognise you.', 5);
  G.rogue = false; G.caught = null; AU.alarm(false); AU.sirenSet(false);
  if (G.phase === 'rogue' || G.phase === 'manhunt') G.phase = G.raidDone ? 'free' : (G.prePhase || 'shift');
  for (const a of ACTORS) {
    if (!a.alive || a.gone) continue;
    if (a.role === 'hunt' || a.role === 'defend') { if (a.spawned) { a.role = 'leave'; a.leaveT = 0; } else { a.role = 'staff'; a.path.length = 0; } }
  }
  for (const V of PURSUERS) V.leaving = true;
  if (G.rb) removeRoadblock();
  setObj(G.raidDone ? 'Lie low. Police will arrest you if they recognise you.' : 'Back to your shift — and stay out of trouble.');
}
// spawned responders who are told to stand down walk away and disappear out of sight
function leaveTick(a, dt) {
  a.leaveT += dt; a.aiming = false;
  const far = dist2(a.x, a.z, P.x, P.z) > 30 && !los(camera.position.x, camera.position.y, camera.position.z, a.x, (a.y || 0) + 1.2, a.z);
  if (a.leaveT > 4 && far) { if (a.depot) depotReturn(a.depot, a.look === 'swat', 1, false); removeActor(a); return; }
  if (!a.path.length) { const e = nearestEntry(); setGoal(a, e[0], e[1] + 20); }
  followPath(a, 2.2, dt); if (a.leaveT > 60) removeActor(a);
}
function wantedHUD() {
  const el = $('stars'); if (!el) return; const W = WANTED;
  if (!W.stars) { el.hidden = true; return; }
  el.hidden = false; const left = Math.max(0, SEARCH_TIME - (G.time - W.lastSeen));
  el.innerHTML = `<b>${'★'.repeat(W.stars)}<i>${'★'.repeat(6 - W.stars)}</i></b><span>${W.cold ? 'Lying low — they still know your face' : W.seen ? 'SPOTTED' : `Searching — ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} until they give up`}</span>`;
  el.className = W.cold ? 'cold' : W.seen ? 'hot' : 'search';
}
function moneyHUD() { const el = $('money'); if (el && G) el.textContent = money(G.money); }

// ---------- manual saves (this browser only) ----------
function canSave() { if (G && G.phase === 'after') return !G.ended && P.alive && typeof AFTER !== 'undefined' && ['hospital', 'mission'].includes(AFTER.phase) && !AFTER.grabbed; /* the Aftermath: any time you're not being grabbed */
  return G && !G.ended && !G.arrest && !P.inCar && P.alive && !WANTED.hot && ['shift', 'free'].includes(G.phase) && !ACTORS.some(a => a.team === 'robber' && a.alive && !a.gone); }
function saveGame(auto) { /* auto: 'preblast' (checkpoint before the bomb) or 'auto' (Aftermath checkpoints) — saved without the usual checks */
  if (!auto && !canSave()) { toast('You can only save when nobody is hunting you and no fight is going on.', 3); return false; }
  const S = { v: 1, at: new Date().toISOString(), name: G.name, dk: G.dk, time: G.time, phase: G.phase, raidDone: !!G.raidDone, raidAt: G.raidAt, money: G.money, spent: G.spent,
    owned: [...G.owned], ownedArmor: [...G.ownedArmor], ownedHelm: [...G.ownedHelm], armor: G.armor, helmet: G.helmet, prim: G.prim, side: G.side, ammo: G.ammo, ifak: G.ifak,
    p: typeof INTERIOR !== 'undefined' && INTERIOR.on ? { x: (INTERIOR.tower.out || INTERIOR.tower.door)[0], y: 0, z: (INTERIOR.tower.out || INTERIOR.tower.door)[1], yaw: INTERIOR.tower.outYaw || 0, hp: P.hp } : { x: P.x, y: P.y, z: P.z, yaw: P.yaw, hp: P.hp }, wanted: { stars: WANTED.stars, cold: WANTED.cold, crime: WANTED.crime, knownLook: WANTED.knownLook }, kills: G.kills, shots: G.shots, hits: G.hits,
    inv: typeof INV !== 'undefined' ? INV.save() : null, hotelRoom: G.hotelRoom || null, rooms: typeof ROOMSTATE !== 'undefined' ? ROOMSTATE : null, mags: G.mags,
    pre: auto === 'preblast' ? { hideT: (() => { const [x, z] = playerXZ(); return Math.hypot(x - AFTER.blast[0], z - AFTER.blast[1]) < 520 ? 75 : Math.max(5, G.hideT || 30); })() } : null, /* close to it: long enough to get clear */
    after: typeof AFTER !== 'undefined' && ['hospital', 'mission'].includes(AFTER.phase) ? { phase: AFTER.phase, drop: AFTER.vialDrop || null, briefed: !!AFTER.briefed, kit: AFTER.kit, bites: AFTER.bites || 0, infected: !!AFTER.infected, infT: AFTER.infT || 0, vial: !!AFTER.vial, rubble: [...AFTER.rubble], shieldHp: AFTER.shield ? AFTER.shield.hp : null } : null };
  if (S.pre && P.inCar) { const [x, z] = playerXZ(); S.p = { x, y: 0, z, yaw: P.yaw, hp: P.hp }; } /* in a car: on the street where you are (in a building, S.p is already its door) */
  if (typeof BANK !== 'undefined') S.bank = { opened: BANK.opened, taken: [...BANK.taken], heistT: BANK.heistT };
  if (typeof saveExtras === 'function') saveExtras(S); /* garage, car upgrades, jobs */
  try { localStorage.setItem('cp_save', JSON.stringify(S)); } catch (e) { toast('Could not save — this browser is blocking storage.', 3); return false; }
  toast(auto ? 'Checkpoint saved.' : 'Game saved.', 2); if (!auto) AU.ok(); return true;
}
function readSave() { try { return JSON.parse(localStorage.getItem('cp_save') || 'null'); } catch (e) { return null; } }
function applySave(S) {
  { const jump = S.time - G.time; for (const T of TIMERS) T.t += jump; } /* the clock jumps to the saved time: what startGame queued keeps its delay instead of all going off at once */
  if (typeof loadExtras === 'function') later(.5, () => loadExtras(S));
  Object.assign(G, { time: S.time, phase: S.phase, raidDone: S.raidDone, raidAt: S.raidAt, money: S.money, spent: S.spent || 0, armor: S.armor, helmet: S.helmet, prim: S.prim, side: S.side, ammo: S.ammo, ifak: S.ifak, kills: S.kills || 0, shots: S.shots || 0, hits: S.hits || 0 });
  G.owned = new Set(S.owned); G.ownedArmor = new Set(S.ownedArmor); G.ownedHelm = new Set(S.ownedHelm);
  Object.assign(P, { x: S.p.x, y: S.p.y, z: S.p.z, yaw: S.p.yaw, hp: S.p.hp });
  if (S.wanted && S.wanted.stars) Object.assign(WANTED, { stars: S.wanted.stars, cold: true, hot: false, crime: S.wanted.crime, lastSeen: G.time });
  if (S.inv && typeof INV !== 'undefined') INV.load(S.inv);
  if (S.hotelRoom) G.hotelRoom = S.hotelRoom; if (S.rooms && typeof ROOMSTATE !== 'undefined') Object.assign(ROOMSTATE, S.rooms);
  if (S.wanted && S.wanted.knownLook) WANTED.knownLook = S.wanted.knownLook;
  if (S.mags) G.mags = S.mags;
  if (S.bank && typeof BANK !== 'undefined') { BANK.opened = !!S.bank.opened; BANK.taken = new Set(S.bank.taken || []); BANK.heistT = S.bank.heistT || 0; }
  setViewWeapon(curId()); toast('Save loaded.', 2);
  setObj(G.raidDone ? 'Free roam. Stay out of trouble — or don\'t.' : 'Your shift continues. Patrol the institute.');
  if (S.pre) { /* the checkpoint before the bomb: the clock is still running */
    G.raidDone = true; G.phase = 'free'; G.hideT = null; G.preBlastT = S.pre.hideT; setObj('Something is about to happen downtown. Get clear — or get indoors, away from the windows.');
    later(1.5, () => say('Dispatch', 'All units: credible bomb threat downtown. Get off the streets and away from windows — NOW.', true, 5)); }
  if (S.after && typeof aftRestore === 'function') aftRestore(S);
}

// ---------- searching: hunters head for where you were last seen, then fan out around it ----------
function searchSpot(a) {
  const W = WANTED, L = W.lastPos || [P.x, P.z, P.y || 0];
  if (!a.srch || G.time > a.srch.t || dist2(a.x, a.z, a.srch.x, a.srch.z) < 2.5) {
    const r = Math.min(45, 6 + (G.time - W.lastSeen) * .35), ang = rand(0, TAU);
    a.srch = { x: L[0] + Math.cos(ang) * r * Math.random(), z: L[1] + Math.sin(ang) * r * Math.random(), y: L[2] || 0, t: G.time + rand(8, 15) };
    if (!inNavArea(L[0], L[1]) && a.team) { a.srch.x = clamp(a.srch.x, L[0] - 60, L[0] + 60); a.srch.z = clamp(a.srch.z, L[1] - 60, L[1] + 60); }
  }
  return [a.srch.x, a.srch.z, a.srch.y];
}
// pursuit cars that are called off drive away and vanish out of sight
function pursuerLeave(V, dt) {
  V.v = lerp(V.v, 14, Math.min(1, dt)); V.x += Math.sin(V.h) * V.v * dt; V.z += Math.cos(V.h) * V.v * dt;
  const r = collideCircle(V, 1.2, 0, 1.4); if (r.hit) V.h += dt * 2;
  placeVehicle(V); spinWheels(V, dt);
  const far = dist2(V.x, V.z, P.x, P.z) > 90; if (far || (V.leaveT = (V.leaveT || 0) + dt) > 40) { if (V.depot) depotReturn(V.depot, V.type === 'swat', 0, true); V.g.visible = false; V.gone = true; const i = PURSUERS.indexOf(V); if (i >= 0) PURSUERS.splice(i, 1); if (V !== PCAR) { scene.remove(V.g); later(0, () => { const j = VEH.indexOf(V); if (j >= 0) VEH.splice(j, 1); }); } }
}
// once the robbers reach their hideout, a 4-minute clock runs; if they are still out there when it hits zero…
function updateHideout(dt) {
  if (G.preBlastT != null && !G.ended && !CUT.on) { G.preBlastT -= dt; if (G.preBlastT <= 0) { G.preBlastT = null; truckEnding(typeof aftermathStart === 'function' ? 'after' : null); } } /* loaded from the pre-blast checkpoint */
  if (G.hideT == null || G.ended || CUT.on) return;
  const left = ACTORS.filter(a => a.team === 'robber' && a.alive && !a.gone && !a.arrested).length;
  if (!left && G.phase !== 'track') { G.hideT = null; return; } /* while you trace them on the CCTV they're in the SUVs, not on foot: the clock keeps running */
  G.hideT -= dt;
  if (G.hideT <= 30 && !G.preSaved) { G.preSaved = true; saveGame('preblast'); say('Dispatch', 'All units: credible bomb threat downtown. Get off the streets and away from windows — NOW.', true, 5); } /* checkpoint + the warning */
  if (G.hideT <= 60 && !G.hideWarn) { G.hideWarn = true; say('Dispatch', 'Intercepted chatter from the suspects. Something about "the delivery" in one minute. Move now!', true, 5); }
  if (G.hideT <= 0) { G.hideT = null; truckEnding(typeof aftermathStart === 'function' ? 'after' : null); } // the truck cutscene, then the blast reaches you in the real city (js/aftermath.js)
}

// ---------- cheat menu ( ` key ) ----------
const CHEAT = { god: false, oneshot: false, ammo: false, nowanted: false, speed: 1, mapTp: false };
const TP_SPOTS = [['Front desk', 5, 17.4, 0], ['Helix Café', -15, 18, 0], ['Armory', -26, 15, 0], ['Vault', 0, -28.5, 0], ['SWAT floor', 2, 17.5, FLOOR2], ['Front lot', 0, 31, 0], ['Main gate', 0, 41, 0], ['Helix town centre', 180, 90, 0], ['Kessler Ave', 230, -235, 0], ['Safehouse door', -270, -257, 0], ['Market District', 495, 36, 0], ['Police station', 6, 459.5, 0], ['Hospital', 186, 459.5, 0], ['Gun store & clothes', -84, 459.5, 0], ['Downtown — Grand Helix Hotel', 495, 459.5, 0], ['Downtown — Meridian Tower', 675, 459.5, 0], ['Downtown — Harbor Point Apartments', 585, 549.5, 0], ['Downtown — Aster Residences', 765, 639.5, 0], ['Downtown — One Kessler Plaza', 495, 729.5, 0], ['Downtown — Skyline Lofts', 855, 819.5, 0]];
// a teleport (or a map click) that lands inside a building or a wall is moved to the nearest open spot outside it
function freeSpot(p) {
  const hit = (x, z) => { for (const dy of [.4, 1.2]) if (pointSolid(x, dy, z)) return true; return false; };
  if (!hit(p.x, p.z)) return;
  for (let r = 1; r < 90; r += 1) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (!hit(x, z) && !hit(x + .4, z) && !hit(x - .4, z) && !hit(x, z + .4) && !hit(x, z - .4)) { p.x = x; p.z = z; return; } }
}
function openCheats() {
  if (!G || G.ended) return; openUI('cheats'); let el = $('cheats');
  if (!el) { el = document.createElement('div'); el.id = 'cheats'; el.className = 'panel'; document.body.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) cheatCmd(b.dataset.c); }); }
  el.hidden = false; drawCheats();
}
function drawCheats() {
  const el = $('cheats'); if (!el) return; const on = k => CHEAT[k] ? ' class="on"' : '';
  el.innerHTML = `<h2>Cheats <small>(press \` or Esc to close)</small></h2>
  <div class="cg"><button data-c="god"${on('god')}>God mode</button><button data-c="oneshot"${on('oneshot')}>One-shot kills</button><button data-c="ammo"${on('ammo')}>Infinite ammo</button><button data-c="nowanted"${on('nowanted')}>Never wanted</button></div>
  <h3>Time — ${CHEAT.speed}×</h3><div class="cg">${[.25, .5, 1, 2, 4, 8].map(s => `<button data-c="speed:${s}"${CHEAT.speed === s ? ' class="on"' : ''}>${s}×</button>`).join('')}<button data-c="raid">Start the raid now</button><button data-c="skip60">Skip 1 minute</button></div>
  <h3>Teleport</h3><div class="cg">${TP_SPOTS.map((t, i) => `<button data-c="tp:${i}">${t[0]}</button>`).join('')}<button data-c="maptp"${on('mapTp')}>Click the map (M) to teleport</button></div>
  <h3>Player &amp; world</h3><div class="cg"><button data-c="money">+ $10,000</button><button data-c="heal">Full heal</button>${[0, 1, 2, 3, 4, 5, 6].map(n => `<button data-c="stars:${n}">${n}★</button>`).join('')}<button data-c="after">Aftermath: cutscene + bomb</button><button data-c="afternow">Aftermath: bomb now (skip cutscene)</button><button data-c="afterwake">Aftermath: wake in hospital</button><button data-c="afterkit">Aftermath: start the mission</button><button data-c="cut">Play the ending cutscene</button></div>
  <p class="credit">Time: ${Math.floor(G.time / 60)}:${String(Math.floor(G.time % 60)).padStart(2, '0')} · raid at ${Math.floor(G.raidAt / 60)}:00 · phase ${G.phase}</p>`;
}
function cheatCmd(c) {
  AU.click(); const [k, v] = c.split(':');
  if (['god', 'oneshot', 'ammo', 'nowanted', 'mapTp'].includes(k)) CHEAT[k] = !CHEAT[k];
  if (k === 'maptp') CHEAT.mapTp = !CHEAT.mapTp;
  if (k === 'speed') CHEAT.speed = +v;
  if (k === 'raid' && G.phase === 'shift') G.time = Math.max(G.time, G.raidAt - .1);
  if (k === 'skip60') { G.time += 60; for (const t of TIMERS) t.t = Math.max(G.time, t.t - 60); if (G.hideT != null) G.hideT -= 60; }
  if (k === 'tp') { const t = TP_SPOTS[+v]; if (P.inCar) { PCAR.v = 0; exitCar(); } exitInteriorNow(); P.x = t[1]; P.z = t[2]; P.y = t[3]; P.vy = 0; freeSpot(P); closeUI(); toast('Teleported: ' + t[0], 1.5); return; }
  if (k === 'money') G.money += 10000;
  if (k === 'heal') { P.hp = 100; P.legInjured = false; if (P.wounds) for (const z in P.wounds) P.wounds[z] = []; }
  if (k === 'stars') { const n = +v; if (!n) { Object.assign(WANTED, { stars: 0, hot: false, cold: false }); if (G.rogue) loseThem(); WANTED.cold = false; } else { WANTED.stars = 0; crime(n, 'cheat menu'); } }
  if (k === 'cut') { closeUI(); truckEnding(); return; }
  if (k === 'after') { closeUI(); truckEnding('after'); return; }
  if (k === 'afternow') { closeUI(); aftermathStart(); return; }
  if (k === 'afterwake') { closeUI(); AFTER.phase = 'blast'; aftermathWake(); return; }
  if (k === 'afterkit') { closeUI(); AFTER.phase = 'blast'; aftermathWake(); later(2, () => { closeUI(); AFTER.briefed = true; exitInteriorNow(); P.x = AFTER_CP.x - 6; P.z = AFTER_CP.z - 8; P.y = 0; giveKit('mp5', 'g17', 6, {}); P.x = AFTER_CP.x + 12; }); return; }
  drawCheats();
}
// map click → teleport (when enabled in the cheat menu)
function mapTeleport(e) {
  if (!CHEAT.mapTp || G.ui !== 'mapov') return; const c = $('bigmap'), r = c.getBoundingClientRect(), k = r.width / MAPSPAN;
  const wx0 = 0; const wx = (e.clientX - r.left) / (r.width / MAPSPAN) - MAPOFF, wz = (e.clientY - r.top) / k - MAPOFF;
  if (P.inCar) { PCAR.v = 0; exitCar(); } exitInteriorNow(); P.x = wx; P.z = wz; P.y = 0; P.vy = 0; freeSpot(P); closeUI(); toast(`Teleported to ${Math.round(wx)}, ${Math.round(wz)}`, 1.5);
}
