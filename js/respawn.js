'use strict';
// ======================================================================
//  Dying or getting arrested doesn't end the game any more:
//  - Dead in the Aftermath (once you are out of the blast): you come round at the army checkpoint.
//  - Dead: fade out, wake up outside Mercy General, patched up — and handed the hospital bill.
//  - Arrested: a short non-playable scene of you walking out of the county jail's release gate days later,
//    90% of your money gone (fines, bail, a lawyer) and everything you were carrying confiscated.
//  Either way the police stop looking for you.
// ======================================================================
const RESPAWN = { hospital: [180, 456.5, 0], jail: [-14, 456.5, 0] };
function respawnable(o) { return o && ((o.mode === 'dead' && !P.alive) || o.mode === 'arrested') && !(typeof AFTER !== 'undefined' && AFTER.phase); }
/* in the Aftermath: shot, bitten, crashed or turned, the soldiers bring you back to the gate */
function campRespawnable(o) { return !!o && typeof AFTER !== 'undefined' && ['hospital', 'mission'].includes(AFTER.phase) && AFTER.dead && (o.mode === 'dead' || o.infection) && !P.alive; }
{ const _eg = endGame; endGame = function (kind, o, delay) {
  if (kind === 'lose' && campRespawnable(o) && G && !G.ended) { if (G.respawning) return; G.respawning = true; G.pendingEnd = null; later(delay || 0, () => campRespawn(o)); return; }
  if (kind === 'lose' && respawnable(o) && G && !G.ended) { if (G.respawning) return; G.respawning = true; G.pendingEnd = null; later(delay || 0, () => o.mode === 'dead' ? hospitalRespawn(o) : jailRelease(o)); return; }
  return _eg(kind, o, delay); }; }
function respawnReset() {
  if (P.inCar) { P.inCar = null; AU.engineSet(false); AU.sirenSet(false); } if (typeof FLY !== 'undefined' && FLY.on) { FLY.on = false; FLY.P = null; if (typeof flyHud === 'function') flyHud(false); }
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on && typeof exitInteriorNow === 'function') try { exitInteriorNow(); } catch (e) {}
  P.alive = true; P.hp = 100; P.legInjured = false; P.stunT = 0; P.crouch = 0; P.ads = 0; P.pitch = 0; P.y = 0; P.vy = 0; if (P.wounds) for (const z in P.wounds) P.wounds[z] = [];
  G.arrest = null; G.surrendered = false; G.graceT = 4; if (typeof HANDSUP !== 'undefined' && HANDSUP) HANDSUP.visible = false; if (typeof CUFFS !== 'undefined' && CUFFS) CUFFS.visible = false; $('qte') && $('qte').classList.remove('on');
  clearRecord();
  for (const a of ACTORS) if (a.alive && !a.gone && (a.team === 'police') && a.role === 'hunt') a.role = 'patrol';
  for (const V of VEH) if (V.pursuer) { V.pursuer = false; V.lightsOn = false; }
  camera.fov = VIDEO.fov; camera.updateProjectionMatrix(); camera.rotation.set(0, 0, 0, 'YXZ'); G.respawning = false;
}
function respawnCard(title, sub) { let d = $('respawnCard'); if (!d) { d = document.createElement('div'); d.id = 'respawnCard'; d.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;color:#fff;font:800 clamp(30px,5vw,64px) "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.04em;text-shadow:0 3px 20px #000;opacity:0;transition:opacity .8s'; document.body.appendChild(d); }
  d.innerHTML = `<div>${title}</div><div style="font:500 clamp(14px,1.6vw,20px) Barlow,sans-serif;letter-spacing:.12em;opacity:.85;margin-top:8px">${sub}</div>`; d.style.opacity = 1; later(3.2, () => { d.style.opacity = 0; }); }
function hospitalRespawn(o) {
  $('fade').style.opacity = 1;
  later(1.4, () => { respawnReset(); const [x, z, yaw] = RESPAWN.hospital; P.x = x; P.z = z; P.yaw = yaw;
    const bill = Math.min(G.money, Math.round(450 + G.money * .08)); G.money -= bill; G.hospitalBills = (G.hospitalBills || 0) + bill;
    respawnCard('Mercy General Hospital', 'later that day'); later(2.2, () => { $('fade').style.opacity = 0; say('Nurse', 'Take it easy out there, okay? You were lucky.', false, 3.5); toast(`You were patched up at Mercy General. Hospital bill: ${money(bill)}.`, 5); }); });
}
function campRespawn(o) {
  $('fade').style.opacity = 1; const o_ = INTERIOR.on && (INTERIOR.tower.out || INTERIOR.tower.door), at = AFTER.dropAt || (o_ ? { x: o_[0], y: 0, z: o_[1] } : { x: P.x, y: P.y || 0, z: P.z }); AFTER.dropAt = null; /* indoors, the vial is left outside the street door */
  later(1.4, () => { respawnReset(); if (AFTER.grabbed) endGrab(AFTER.grabbed); AFTER.squeeze = null; AFTER.lying = 0; AFTER.throw = null; G.searching = null; G.doorPick = null; P.forceCrouch = false; camera.rotation.z = 0;
    /* the medics treat the bites too, or the fever would only take you again */
    AFTER.bites = 0; AFTER.infected = false; AFTER.infT = 0; P.spdMul = 1; P.sprintMul = 1; const c = $('aftcrack'); if (c) { c.style.opacity = 0; c.hidden = true; }
    /* the vial stays where you fell: being carried back through the gate must not win the mission */
    if (AFTER.vial) { AFTER.vial = false; for (let i = 0; i < INV.slots.length; i++) if (INV.slots[i] && INV.slots[i].vial) INV.slots[i] = null; dropVial(at); }
    const K = AFTER.kit; if (K) { for (const [id, n] of [[G.prim, K.mags], [G.side, 3]]) if (id && WMAP[id]) { refill(id); G.mags[id] = Math.max(G.mags[id] || 0, n); } G.ifak = Math.max(G.ifak || 0, 3); if (K.shield && AFTER.shield) { AFTER.shield.hp = 20; AFTER.shield.cd = 0; } }
    const V = CART.V; if (V && !V.gone && !inCamp(V.x, V.z)) { V.x = AFTER_CP.x - 8.5; V.z = AFTER_CP.z + 3.6; V.h = Math.PI / 2; V.v = 0; placeVehicle(V); cartRepair(); }
    AFTER.briefed = true; placePlayer(AFTER_CP.x - 6, AFTER_CP.z, 0); P.yaw = -Math.PI / 2; AFTER.deaths = (AFTER.deaths || 0) + 1;
    setObj(!K ? 'Talk to Sgt. Okafor at the checkpoint — get suited up.' : AFTER.vialDrop ? 'Get the vial back from where you fell, and bring it to the checkpoint.' : 'Get the vial from the vault in the basement of the Helix Institute.');
    respawnCard('Army checkpoint', 'some hours later'); later(2.2, () => { $('fade').style.opacity = 0; say('Sgt. Okafor', AFTER.vialDrop ? '"A patrol dragged you back. The vial\'s still out there, where you went down. Your radio has the spot."' : '"A patrol dragged you back. The medics patched you up. Ready when you are."', false, 4.5); if (!G.ended) saveGame('auto'); }); });
}
function dropVial(p) { AFTER.vialDrop = { x: p.x, y: p.y, z: p.z }; if (!dropVial.it) dropVial.it = addInteract(p.x, p.y + .4, p.z, '', () => { if (!AFTER.vialDrop) return; takeVial(); if (AFTER.vial) AFTER.vialDrop = null; }, { r: 2.2, cond: () => AFTER.phase === 'mission' && !!AFTER.vialDrop && !AFTER.vial, dyn: () => 'Pick up the vial' }); Object.assign(dropVial.it, { x: p.x, y: p.y + .4, z: p.z }); }
/* ---------------------------------------------------------------- the jail release scene (its own little stage) */
const JAIL = { on: false };
function jailRelease(o) {
  $('fade').style.opacity = 1;
  later(1.2, () => {
    const lost = Math.round(G.money * .9); G.money -= lost; G.jailFines = (G.jailFines || 0) + lost;
    let n = 0; if (typeof INV !== 'undefined') for (let i = 0; i < INV.slots.length; i++) if (INV.slots[i]) { INV.slots[i] = null; n++; }
    const guns = (G.prim ? 1 : 0) + (G.side ? 1 : 0); G.prim = null; G.side = null; G.cur = 'none'; if (G.owned) G.owned.clear(); G.armor = 'none'; G.helmet = 'none'; G.ifak = 0; setViewWeapon(null);
    respawnReset(); jailStage(); JAIL.lost = lost; JAIL.items = n + guns;
    respawnCard('Helix County Jail', 'three days later'); later(1.6, () => { $('fade').style.opacity = 0; });
  });
}
function jailStage() {
  const S = new THREE.Scene(); S.background = new THREE.Color(0x9aa3ab); S.fog = new THREE.Fog(0x9aa3ab, 20, 70);
  S.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4540, 1.0)); const sun = new THREE.DirectionalLight(0xfff0dd, 1.2); sun.position.set(6, 12, 8); S.add(sun);
  const conc = new THREE.MeshStandardMaterial({ color: 0x8c8c88, roughness: .95 }), wall = new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: .9 }), steel = new THREE.MeshStandardMaterial({ color: 0x55595e, metalness: .7, roughness: .4 }), wire = new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: .8, roughness: .5 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); S.add(b); return b; };
  box(60, .1, 60, conc, 0, -.1, 0); box(40, 7, 1, wall, 0, 0, -8); /* the jail wall */
  for (let x = -18; x <= 18; x += 3) box(.12, 4, .12, steel, x, 0, -3); box(36, .08, .08, wire, 0, 4, -3); box(36, .08, .08, wire, 0, 2, -3); /* fence */
  const coil = new THREE.Mesh(new THREE.TorusGeometry(.35, .03, 6, 24), wire); for (let x = -17; x <= 17; x += .7) { const c = coil.clone(); c.position.set(x, 4.3, -3); c.rotation.y = Math.PI / 2; S.add(c); }
  const gate = box(3, 3.6, .08, steel, 0, 0, -3); /* the gate slides open */
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(4, .7), new THREE.MeshBasicMaterial({ map: signTex('COUNTY JAIL · RELEASE', '#1e2a38', '#ffffff', 512, 90) })); sg.position.set(0, 5.4, -7.45); S.add(sg);
  let me = null; try { me = makeAvatar(P.outfitAvatar || 'Male_Adult_05', LOOKS.civilian); S.add(me.g); me.g.position.set(0, 0, -6.5); if (me.acts && me.acts.walk) me.acts.walk.play(); } catch (e) {}
  const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 200); cam.position.set(3.5, 1.7, 6);
  Object.assign(JAIL, { on: true, t: 0, sp: 0, S, cam, gate, me });
}
function jailTick(dt) {
  if (!JAIL.on) return false; const J = JAIL; J.t += dt;
  J.gate.position.x = Math.min(3.2, Math.max(0, (J.t - 1) * 1.6)); /* gate slides open */
  if (J.me) { if (J.t > 2) J.me.g.position.z = Math.min(4, -6.5 + (J.t - 2) * 1.25); J.me.g.rotation.y = 0; J.me.mixer.update(J.t > 2 && J.me.g.position.z < 4 ? dt : 0); }
  J.cam.position.x = 3.5 - J.t * .2; J.cam.lookAt(0, 1.3, J.me ? J.me.g.position.z - 1 : 0);
  if (J.t > 1 && !J.sp) { J.sp = 1; say('Guard', 'Go on. Try not to come back.', false, 3); AU.tone(110, .4, 'square', .05); }
  renderer.render(J.S, J.cam);
  if (J.t > 9.5) { J.on = false; $('fade').style.opacity = 1; later(.9, () => { const [x, z, yaw] = RESPAWN.jail; P.x = x; P.z = z; P.yaw = yaw; clearRecord(); $('fade').style.opacity = 0;
      toast(`Released. Fines, bail and a lawyer cost you ${money(J.lost)} (90%), and ${J.items ? J.items + ' confiscated item' + (J.items > 1 ? 's' : '') : 'nothing was left to confiscate'}.`, 6);
      J.S.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }); }
  return true;
}
/* the old "you lost" screen is gone: anything that isn't a respawn (fired, the gunmen getting away, taken by the
   gunmen, the Aftermath) plays its cutscene as before, then fades to black and starts again — from the last
   Aftermath checkpoint if there is one, otherwise from the beginning. */
{ const _se = showEnding; showEnding = function (kind, o) {
  if (kind !== 'lose' || (o && o.mode === 'fired' && !o.afterCut)) return _se(kind, o); /* wins, and the fired → truck cutscene, go through as before */
  if (G.ended) return; G.ended = true; G.pendingEnd = null; try { AU.stopAll(); } catch (e) {} try { document.exitPointerLock(); } catch (e) {}
  const S = typeof readSave === 'function' ? readSave() : null, cp = o && o.mode === 'after' && S && (S.pre || S.after) && S.name === G.name;
  $('fade').style.opacity = 1;
  if (typeof respawnCard === 'function') setTimeout(() => respawnCard(cp ? 'Back to the last checkpoint' : 'Starting over', (o && o.reason ? String(o.reason) : '').slice(0, 140)), 600);
  if (/\/out\//.test(location.pathname)) { console.log('T ending: ' + (o && o.mode) + ' (restart skipped under tests)'); return; }
  setTimeout(() => { try { if (cp) sessionStorage.setItem('cp_load', '1'); sessionStorage.setItem('cp_menu', JSON.stringify({ name: G.name, dk: G.dk })); } catch (e) {} location.reload(); }, 4200);
}; }

/* a clean slate (served your time, or woke up in hospital): no stars, nobody hunting you, no witness still on the phone,
   no half-finished report landing a few seconds later, and the police no longer know your face */
function clearRecord() {
  Object.assign(WANTED, { stars: 0, hot: false, cold: false, lastSeen: 0, crime: '', seenT: 0, seen: false, lastPos: null, knownLook: null });
  G.firedOnCops = null; G.copKilled = false; G.robT = null; G.pubShotT = null; G.caught = null; G.rb = null; G.spiked = false;
  if (G.rogue) { G.rogue = false; if (G.phase === 'rogue' || G.phase === 'manhunt') G.phase = G.raidDone ? 'free' : (G.prePhase || 'free'); }
  try { AU.alarm(false); AU.sirenSet(false); } catch (e) {}
  if (typeof CALLS !== 'undefined') { for (const a of CALLS) { if (a.call && a.call.mesh) scene.remove(a.call.mesh); a.call = null; } CALLS.length = 0; }
  if (typeof BRAWL !== 'undefined') BRAWL.length = 0;
  for (const a of ACTORS) { if (!a.alive || a.gone) continue; if (a.team === 'owner') { a.team = 'civ'; a.drawn = false; a.weapon = null; a.wpn = null; a.role = 'idle'; }
    if ((a.team === 'police' || a.team === 'guard') && (a.role === 'hunt' || a.role === 'defend')) { if (a.spawned) { a.role = 'leave'; a.leaveT = 0; } else { a.role = a.team === 'police' ? 'patrol' : 'staff'; a.path.length = 0; } } a.target = null; }
  for (const V of VEH) if (V.pursuer) { V.pursuer = false; V.lightsOn = false; }
  G.cleanUntil = G.time + 12;
}
/* reports already on their way when you were released don't count: a short grace after the slate is wiped (not for anything serious) */
{ const _cr = crime; crime = function (level, desc) { if (G && G.cleanUntil > G.time && level < 5 && desc !== 'cheat menu') return; return _cr(level, desc); }; }

/* the bomb always leads to the ward (unless it kills you itself):
   - every way into it (fired, the cheat menu, the clock running out) leaves a fresh checkpoint, so a retry never loads an old
     save from the vial mission and drops you at the lab's doorstep
   - shot, arrested or sacked while the blast has you on the ground: you wake up in hospital all the same */
{ const _te = truckEnding; truckEnding = function (then) { if (then === 'after' && G && !G.ended && !CUT.on && !AFTER.phase && P.alive) { if (!G.preSaved) { G.preSaved = true; saveGame('preblast'); } } return _te(then); };
  const _as = aftermathStart; aftermathStart = function () { if (AFTER.phase || !G || G.ended) return; if (!G.preSaved && P.alive) { G.preSaved = true; saveGame('preblast'); } G.arrest = null; G.surrendered = false; G.respawning = false; G.pendingEnd = null; $('qte') && $('qte').classList.remove('on'); Object.assign(WANTED, { stars: 0, hot: false, cold: false }); return _as(); };
  const _aw = aftermathWake; aftermathWake = function () { JAIL.on = false; G.arrest = null; G.surrendered = false; G.pendingEnd = null; return _aw(); };
  const _eg = endGame; endGame = function (kind, o, delay) { if (kind === 'lose' && AFTER.phase === 'blast' && !(o && o.mode === 'after')) { P.alive = true; P.hp = Math.max(P.hp, 1); G.arrest = null; $('fade').style.opacity = 1; later(2, () => aftermathWake()); return; } return _eg(kind, o, delay); }; }
