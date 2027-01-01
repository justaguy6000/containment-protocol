'use strict';
// ======================================================================
//  Doors you work with your hands and feet, and bodies you search.
//    - every hinged door is a weight on a damped spring: it gathers speed, knocks softly off its stop, and latches shut
//    - E: your hand goes to the handle and turns it. Run at a closed door: your off hand shoves it without slowing you
//    - B within 1.5 m: one boot, the frame splinters, and whoever stood behind it goes down
//    - picking: turn the pick (mouse or A/D), feel for the spot, and put tension on with W or the mouse button
//    - bodies: you crouch and go through the pockets for real, and what you find is listed at the side
//  A door that isn't moving costs nothing.
// ======================================================================
const DOORU = { on: false, d: null, t: 0, mode: 'handle', went: false }, _doorV = Array.from({ length: 6 }, () => new THREE.Vector3());
const DOOR_MAX = 1.55;
const doorN = (d, x, z) => d.axis === 'x' ? z - d.z : x - d.x, doorL = (d, x, z) => d.axis === 'x' ? x - d.x : z - d.z;

// ---------- the swing ----------
function doorSwing(d, dt) {
  if (d.stuck) return; if (d.ang == null || d._o !== d.open) { const e = d.open * d.open * (3 - 2 * d.open); d.ang = e * DOOR_MAX * d.swingDir; d.vel = 0; d._o = d.open; } const to = d.target ? Math.min(1, d.target) * DOOR_MAX * d.swingDir : 0;
  if (Math.abs(d.vel) < .001 && Math.abs(to - d.ang) < .002) { if (d.vel) d.vel = 0; d.burst = false; d.slow = false; return; } /* asleep */
  dt = Math.min(dt, .05); const w = d.burst ? 3.4 : d.heavy ? 2.1 : d.slow ? 2.6 : d.target ? 5.6 : 4.6, z = d.burst ? .55 : .86, n = Math.ceil(dt / .008), h = dt / n, near = () => Math.hypot(d.x - P.x, d.z - P.z) < 14;
  for (let i = 0; i < n; i++) { d.vel += ((to - d.ang) * w * w - 2 * z * w * d.vel) * h; d.ang += d.vel * h; if (Math.abs(d.ang) > 1.62) { d.ang = 1.62 * Math.sign(d.ang); const v = Math.abs(d.vel); d.vel *= -.26; if (v > 2.5 && near()) AU.at(d.x, 1.2, d.z, () => { AU.tone(85, .1, 'square', clamp(v / 40, .05, .3)); AU.tone(310, .04, 'triangle', .05); }); }
    if (d.ang * d.swingDir < 0) { d.ang = 0; const v = Math.abs(d.vel); d.vel = v < .5 ? 0 : d.vel * -.14; if (v > .25 && !d.target && near()) { AU.at(d.x, 1.1, d.z, () => { AU.tone(140, .05, 'square', .06); AU.tone(1700, .014, 'square', .035, .02); }); } } }
  if (Math.abs(d.vel) < .012 && Math.abs(to - d.ang) < .01) { d.vel = 0; d.ang = to; } d.open = clamp(Math.abs(d.ang) / 1.5, 0, 1); d._o = d.open; updateDoorMesh(d);
}
/* the handle of the leaf nearest you, wherever the door has swung to */
function doorHandleAt(d, out, push) { let best = null, bd = 1e9; for (const p of d.panels) { p.piv.updateWorldMatrix(true, false); const u = p.side * (p.pw - (push ? p.pw * .42 : .1)), s = Math.sign(doorN(d, P.x, P.z)) || 1; _doorV[4].set(d.axis === 'x' ? u : s * .06, push ? 1.28 : 1.02, d.axis === 'x' ? s * .06 : u); p.piv.localToWorld(_doorV[4]); const q = Math.hypot(_doorV[4].x - P.x, _doorV[4].z - P.z); if (q < bd) { bd = q; best = out.copy(_doorV[4]); } } return best; }
function doorFacing(d, far, tight) { const n = doorN(d, P.x, P.z), l = Math.abs(doorL(d, P.x, P.z)), f = d.axis === 'x' ? -Math.cos(P.yaw) : -Math.sin(P.yaw); return Math.abs(n) < far && l < d.w / 2 + (tight ? -.05 : .3) && f * -Math.sign(n) > (tight ? .6 : .45) && Math.abs(P.y || 0) < 1.2; }

// ---------- opening by hand ----------
function doorUse(d, shut) { if (DOORU.on || !d.swing) { if (shut) { d.target = 0; d.hold = 0; } else openDoor(d, P.x, P.z, 6); return; } Object.assign(DOORU, { on: true, d, t: 0, mode: shut ? 'shut' : 'handle', went: false }); SL.hand = null; }
function doorUseTick(dt) {
  const U = DOORU; if (!U.on) return; U.t += dt; const d = U.d; if (!P.alive || P.inCar || G.arrest || Math.hypot(d.x - P.x, d.z - P.z) > 3.4) { if (!U.went && U.mode !== 'shut') openDoor(d, P.x, P.z, 6); U.on = false; return; }
  if (!U.went && U.t >= (U.mode === 'handle' ? .24 : U.mode === 'shut' ? .16 : 0)) { U.went = true; if (U.mode === 'shut') { d.target = 0; d.hold = 0; } else if (U.mode === 'handle') { AU.tone(1900, .014, 'square', .05); AU.tone(520, .03, 'triangle', .05, .012); openDoor(d, P.x, P.z, 6); d.vel = (d.vel || 0) + (d.heavy ? .5 : 1.6) * d.swingDir; if (d.ang == null) { d.ang = 0; d._o = d.open; } } }
  if (U.t > (U.mode === 'push' ? .42 : .62)) U.on = false;
}
/* running or walking straight into an unlocked door shoves it open */
function doorPush(dt) {
  if (P.inCar || !P.alive || G.ui || G.arrest || G.doorPick || G.searching || !KEYS.KeyW || !(P.moving || P.sprinting)) return; for (const d of DOORS) { if (!d.swing || d.locked || d.stuck || d.exit || d.open > .25 || Math.abs(d.x - P.x) > 2 || Math.abs(d.z - P.z) > 2) continue; if (d.level > 0 && !G.breached || (!d.noReader && !d.styled && inBuilding(d.x, d.z, 0) && !G.breached)) continue; /* badge doors want a badge */
    if (!doorFacing(d, P.sprinting ? 1.25 : .9, true)) continue; Object.assign(DOORU, { on: true, d, t: 0, mode: 'push', went: true }); SL.hand = null; openDoor(d, P.x, P.z, 3.5); if (d.ang == null || d._o !== d.open) { d.ang = 0; d._o = d.open; } d.vel = (P.sprinting ? 9.5 : 4.2) * (d.heavy ? .45 : 1) * d.swingDir; AU.at(d.x, 1.2, d.z, () => { AU.tone(120, .07, 'square', P.sprinting ? .18 : .08); AU.tone(1500, .014, 'square', .04); }); P.kick = (P.kick || 0) + (P.sprinting ? .03 : .008); return; }
}
/* a world point in front of you → where the hand must be drawn (the hands have a narrower lens than the street) */
function handTo(out, w, reach) { camera.updateMatrixWorld(); out.copy(w); camera.worldToLocal(out); const k = Math.tan(vmCam.fov * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360); out.x *= k; out.y *= k; const l = out.length(); if (l > reach) out.multiplyScalar(reach / l); if (out.z > -.25) out.z = -.25; return out; }
function armsDoor(dt) {
  const U = DOORU, A = VM && VM.visible && curW() && VM.userData.arms, i = U.mode === 'handle' && !A ? 1 : 0, s = i ? 1 : -1, t = U.t, push = U.mode !== 'handle', dur = push ? U.mode === 'push' ? .42 : .5 : .62, k = mvOut(Math.min(1, t / .16)) * (1 - mvEase((t - dur + .2) / .2)); if (!doorHandleAt(U.d, _doorV[0], push)) return; const h = handTo(_doorV[1], _doorV[0], push ? .6 : .56);
  const turn = push ? 0 : rlS(.15, .25, t) * (1 - rlS(.36, .5, t)) * .61; /* 35° */ const x = lerp(s * .3, h.x + s * .03, k), y = lerp(A ? -.36 : -.215, h.y - (push ? .02 : -.015), k), z = lerp(A ? -.3 : -.43, h.z + .07, k); armTo(i, dt, x, y, z, push ? lerp(-.3, 1.15, k) : .15 * k, s * (push ? .1 : .25), push ? s * -.1 : s * (-.25 - turn) * k, s * .36, -.5, .06, push ? 'splay' : 'hook', !!A);
  if (A) { A.L.hand.visible = false; VM.position.y -= k * .13; VM.position.x += k * .07; } else { const bare = !P.card && !P.carry; if (bare) { const j = 1 - i, q = j ? 1 : -1; armTo(j, dt, q * .3, -.215, -.43, -.42, q * .22, q * -.5, q * .4, -.46, .08, true); } }
}

// ---------- the boot ----------
function doorKickTry() { if (!meleeCan() || MELEE.on || G.kickDoor || meleeTarget()) return false; for (const d of DOORS) { if (!d.swing || d.auto || d.open > .2 || d.stuck || Math.abs(d.x - P.x) > 2 || Math.abs(d.z - P.z) > 2 || !doorFacing(d, 1.5)) continue; startKick(d); return true; } return false; }
startKick = function (d) { if (G.doorPick || G.kickDoor) return; G.kickDoor = { d, t: 0, hit: false }; AU.tone(150, .07, 'sawtooth', .035); };
kickTick = function (dt) {
  if (KLEG) KLEG.visible = false; const K = G.kickDoor; if (!K) return; const d = K.d; if (Math.hypot(d.x - P.x, d.z - P.z) > 2.8 || !P.alive || P.inCar) { G.kickDoor = null; P.lunge = 0; return; }
  K.t += Math.min(dt, .05); const t = K.t, hp = doorHandle(d), s = Math.sign(doorN(d, P.x, P.z)) || 1, tx = lerp(d.x, hp.x, .45), tz = lerp(d.z, hp.z, .45); if (t < .3) lookToward({ x: tx, y: 1, z: tz }, dt, 12); legKick(t < .12 ? rlS(0, .12, t) : 1 - rlS(.38, .6, t), t < .3 ? rlS(.1, .19, t) : 1 - rlS(.3, .46, t), tx + (d.axis === 'x' ? 0 : s * .05), 1.0, tz + (d.axis === 'x' ? s * .05 : 0)); P.rollK = -.06 * Math.sin(Math.min(1, t / .5) * Math.PI); P.lunge = rlS(.1, .2, t) * (1 - rlS(.3, .5, t)) * .12;
  if (!K.hit && t >= .19) { K.hit = true; P.kick = (P.kick || 0) + .075; hitStop(.03); AU.tone(62, .22, 'square', .35); AU.tone(130, .08, 'sawtooth', .18); AU.tone(900, .04, 'square', .05);
    if (d.heavy || (d.locked && !d.room && !d.jammed) || (d.level >= 3 && !G.breached)) { toast(d.heavy || d.level >= 3 ? 'Solid steel. It doesn\'t even shake.' : 'It won\'t give. There must be another way in.', 2); puff(hp.x, 1, hp.z, 0xa8a8a8, 4, 1); }
    else { const was = d.locked; d.burst = true; if (was || (d.noReader === false)) splinter(d); else puff(hp.x, 1.05, hp.z, 0xd8cdb8, 5, 1.5); debris('wood', hp.x, 1.05, hp.z, was ? 12 : 4, .035, 2.6, d.axis === 'x' ? 0 : -s, .3, d.axis === 'x' ? -s : 0, [0x8a6a4a, 0xc9b79a, 0x6e5236]); if (was) { debris('metal', hp.x, 1.02, hp.z, 5, .02, 3, d.axis === 'x' ? 0 : -s, .4, d.axis === 'x' ? -s : 0, [0xb9bec4]); breakIn(d, true); } else openDoor(d, P.x, P.z, 999); d.burst = true; if (d.ang == null || d._o !== d.open) { d.ang = 0; d._o = d.open; } d.swingDir = d.exit ? d.swingDir : -s; d.ang = 0; d.vel = 14 * d.swingDir; AU.at(d.x, 1.2, d.z, () => { AU.tone(240, .12, 'sawtooth', .14, .02); AU.tone(75, .25, 'square', .3, .1); }); if (was) toast('The door bursts open.', 1.8);
      for (const a of ACTORS) { if (!a.alive || a.gone || a.cast || a.downed || a.rl || Math.abs((a.y || 0) - (P.y || 0)) > 1.2) continue; const n = -s * doorN(d, a.x, a.z); if (n > -.1 && n < 1.35 && Math.abs(doorL(d, a.x, a.z)) < d.w / 2 + .15) { K.stun = (K.stun || 0) + 1; npcReloadCancel(a); liveRag(a, d.axis === 'x' ? 0 : -s, d.axis === 'x' ? -s : 0, 4.2, 1.8); scream(a, 1); } } } }
  if (t >= .6) { G.kickDoor = null; P.lunge = 0; }
};

// ---------- the lock ----------
startLockpick = function (d) {
  if (G.doorPick || G.kickDoor) return; if (!LPICK) buildPickVM(); const kit = typeof hasTool === 'function' && hasTool('lockpicks'); let sweet = rand(-1.15, 1.15); if (Math.abs(sweet) < .25) sweet += .4 * (Math.sign(sweet) || 1);
  G.doorPick = { d, t: 0, ang: 0, sweet, tol: kit ? .16 : .1, tough: kit ? 1.9 : 1.1, turn: 0, strain: 0, wait: 0, snaps: 0, snd: 0, hp0: P.hp }; AU.tone(1400, .02, 'square', .02);
};
function lockHud(R) {
  let el = $('lockui'); if (!R) { if (el) el.hidden = true; return; } if (!el) { el = document.createElement('div'); el.id = 'lockui'; el.style.cssText = 'position:fixed;left:50%;bottom:17%;transform:translateX(-50%);text-align:center;color:#e9e6dd;font:13px system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;z-index:20'; el.innerHTML = '<svg width="170" height="104" viewBox="-85 -84 170 104" fill="none" stroke-linecap="round"><path d="M-66 0A66 66 0 0 1 66 0" stroke="#fff" stroke-opacity=".28" stroke-width="3"/><path id="lockst" d="M-66 0A66 66 0 0 1 66 0" stroke="#e0694a" stroke-width="3" pathLength="100" stroke-dasharray="0 200"/><line id="lockpk" x1="0" y1="-22" x2="0" y2="-60" stroke="#e9e6dd" stroke-width="3"/><g id="lockcy"><circle r="15" stroke="#d9b45b" stroke-width="3"/><line y1="-8" y2="8" stroke="#d9b45b" stroke-width="4"/></g></svg><div>Mouse or A / D: turn the pick &nbsp;·&nbsp; hold W or click: turn the lock &nbsp;·&nbsp; S: stop</div>'; document.body.appendChild(el); }
  el.hidden = false; $('lockpk').setAttribute('transform', `rotate(${(R.ang + (R.shake || 0)) * 57.3})`); $('lockpk').style.opacity = R.wait > 0 ? .15 : 1; $('lockcy').setAttribute('transform', `rotate(${R.turn * 90})`); $('lockst').setAttribute('stroke-dasharray', `${clamp(R.strain, 0, 1) * 100} 200`);
}
lockpickTick = function (dt) {
  const R = G.doorPick; if (LPICK) LPICK.visible = !!R; if (!R) { if (lockpickTick.was) { lockpickTick.was = false; P.forceCrouch = false; lockHud(null); } return; } lockpickTick.was = true; if (!LPICK) buildPickVM(); /* a change of clothes throws the old hands away */ dt = Math.min(dt, .05); const d = R.d, hp = doorHandle(d);
  const stop = m => { G.doorPick = null; P.forceCrouch = false; LPICK.visible = false; lockHud(null); lockpickTick.was = false; if (m && P.alive) toast(m, 1.5); }; if (Math.hypot(d.x - P.x, d.z - P.z) > 2.6 || KEYS.KeyS || P.hp < R.hp0 - .5 || !P.alive || P.inCar) return stop('You stop picking the lock.');
  R.t += dt; P.forceCrouch = true; lookToward(hp, dt, 6); const s = Math.sign(doorN(d, P.x, P.z)) || 1, k0 = 1 - Math.exp(-dt * 4), gx = d.axis === 'x' ? hp.x : d.x + s * .8, gz = d.axis === 'x' ? d.z + s * .8 : hp.z; P.x += (gx - P.x) * k0; P.z += (gz - P.z) * k0; collideCircle(P, .34, P.y, P.y + 1.2);
  const tens = (KEYS.KeyW || INPUT.down) && R.wait <= 0 && R.t > .4; if (!tens) R.ang = clamp(R.ang + ((KEYS.KeyD ? 1 : 0) - (KEYS.KeyA ? 1 : 0)) * dt * 1.1, -1.4, 1.4); else R.ang = R.ang0 != null ? R.ang0 : (R.ang0 = R.ang); if (!tens) R.ang0 = null; const off = Math.abs(R.ang - R.sweet), lim = clamp(1 - (off - R.tol) / .62, .04, 1), near = clamp(1 - (off - R.tol) / .4, 0, 1);
  if (R.wait > 0) { R.wait -= dt; R.turn = Math.max(0, R.turn - dt * 5); if (R.wait <= 0) AU.tone(1400, .02, 'square', .02); }
  else if (tens) { if (R.turn < lim) R.turn = Math.min(lim, R.turn + dt * 1.7); if (R.turn >= lim && lim < 1) { R.strain += dt / (.75 * R.tough); if (R.strain >= 1) { R.strain = 0; R.wait = 1; R.snaps++; AU.tone(3100, .03, 'square', .12); AU.tone(700, .05, 'triangle', .08, .01); toast('The pick snaps. You take out another.', 1.8); } } }
  else { R.turn = Math.max(0, R.turn - dt * 4); R.strain = Math.max(0, R.strain - dt * 1.4); }
  /* the closer you are, the more the pins tick and the pick trembles */
  R.shake = (R.strain > .05 ? .05 * R.strain : near * .012) * Math.sin(R.t * 70); if (R.wait <= 0 && near > 0 && (R.snd -= dt * (Math.abs(R.ang - (R.was || 0)) > .001 || tens ? 1 : .15)) <= 0) { R.snd = lerp(.3, .07, near); AU.tone(2300 + near * 1100, .012, 'square', .018 + near * .035); } R.was = R.ang;
  const k = rlS(0, .5, R.t), U = LPICK.userData; if (!doorHandleAt(d, _doorV[0])) return; _doorV[0].y -= .075; handTo(_doorV[1], _doorV[0], .46); LPICK.position.set(_doorV[1].x, _doorV[1].y - (1 - k) * .4 - (R.wait > 0 ? Math.sin(R.wait * Math.PI) * .1 : 0), _doorV[1].z); LPICK.rotation.set(lerp(-.4, .05, k), 0, 0); U.PK.visible = !(R.wait > .35); U.PK.rotation.set(.1 + R.shake * 2, .05 + R.shake, 0); U.R.rotation.z = -(R.ang + R.shake) * .55; U.R.rotation.x = Math.sin(R.t * 3) * .012; U.W.rotation.z = -.25 - R.turn * .55; U.L.rotation.z = -R.turn * .4; lockHud(R);
  if (R.turn >= 1) { stop(); AU.tone(2600, .018, 'square', .05); AU.tone(320, .06, 'square', .08, .04); AU.tone(180, .1, 'square', .06, .11); d.slow = true; breakIn(d, false); if (d.ang == null) { d.ang = 0; d._o = d.open; } d.target = .3 / DOOR_MAX; d.vel = .5 * d.swingDir; toast('The lock turns. The door is open a crack.', 2); }
};

// ---------- bodies ----------
function lootFeed(lines) { let el = $('lootfeed'); if (!el) { el = document.createElement('div'); el.id = 'lootfeed'; el.style.cssText = 'position:fixed;right:26px;top:46%;display:flex;flex-direction:column;gap:6px;align-items:flex-end;font:600 15px system-ui,sans-serif;color:#f1efe6;text-shadow:0 1px 3px #000;pointer-events:none;z-index:20'; document.body.appendChild(el); } lines.forEach((t, i) => { const r = document.createElement('div'); r.textContent = t; r.style.cssText = 'padding:4px 10px;background:rgba(12,14,16,.55);border-radius:4px;transition:opacity .5s'; el.appendChild(r); setTimeout(() => { r.style.opacity = 0; }, 2600 + i * 250); setTimeout(() => r.remove(), 3200 + i * 250); }); while (el.children.length > 7) el.firstChild.remove(); }
/* ammunition for whatever you carry that takes the same round */
const calKey = c => String(c || '').replace(/[^0-9.×x]/g, '').replace('x', '×');
function bodyLoot(a) {
  const out = [], civ = a.team === 'civ', W = a.wpn; let cash = Math.round(rand(civ ? 8 : 20, civ ? 160 : 90)); const pool = BODY_LOOT[a.team] || BODY_LOOT.civ;
  for (const [nm, val, wt] of pool) if (Math.random() < .45) { if (nm === 'Wallet') cash += Math.round(rand(20, 220)); else if (nm === 'Spare magazine' && W) continue; else if (val > 0 && INV.free() >= 0 && INV.add({ t: 'loot', name: nm, value: val, wt })) out.push(nm); } G.money += cash; out.unshift('+' + money(cash));
  if (W && !a.disarmed) { const mine = [G.prim, G.side].filter(Boolean).find(id => WMAP[id] && calKey(WMAP[id].cal) === calKey(W.cal)), n = Math.max(0, a.mag || 0) + W.mag * (Math.random() < .5 ? 1 : 0); if (mine && n > 0) { if (!G.ammo[mine]) refill(mine); G.ammo[mine].res += n; out.push(`+${n} ${W.cal} rounds`); } else { const id = W === NPCW.pistol ? 'g17' : W === NPCW.akm ? 'akm' : 'm4'; if (INV.free() >= 0 && !INV.slots.some(s => s && s.t === 'gun' && s.id === id) && G.prim !== id && G.side !== id && INV.add({ t: 'gun', id, ammo: { mag: Math.max(0, a.mag || 0), res: W.mag }, mags: 1 })) { out.push(WMAP[id].name); a.disarmed = true; if (a.m && a.m.gun) a.m.gun.visible = false; } } }
  if (a.bankManager && !a.cardTaken && !BANK.opened && INV.free() >= 0 && INV.add({ t: 'loot', name: 'Vault keycard', value: 0, wt: .02, vaultCard: true })) { a.cardTaken = true; out.push('Bank security keycard'); }
  return out;
}
const bodyAt = (a, out) => { const b = a.m && a.m.B && (a.m.B('Spine1') || a.m.pelvis); if (b) b.getWorldPosition(out); else out.set(a.x, (a.y || 0) + .2, a.z); return out; };
searchBody = function (a) {
  if (a.looted || G.searching) return; const c = bodyAt(a, new THREE.Vector3()); searchAnim(1.4, 'Searching…', () => { if (a.looted) return; a.looted = a.isLooted = true; lootFeed(bodyLoot(a)); AU.tone(500, .05, 'square', .04); if (a.alive) { say(shortName(a), pick(['Take it… just don\'t hurt me…', 'Please… that\'s all I have…']), false, 2.5); witnessCrime(2, 'robbery', 15) || crime(2, 'robbery'); } else witnessCrime(2, 'robbing a body', 20); }, { target: { x: c.x, y: Math.min(c.y, (P.y || 0) + .5), z: c.z } }); if (G.searching) { G.searching.body = a; INPUT.rdown = false; } };
/* pat the chest, then each pocket, then come up with what was there; the hands are on the body itself, wherever it lies */
function armsSearch(dt) { const S = G.searching, t = S.t, c = bodyAt(S.body, _doorV[0]), on = rlS(0, .28, t) * (1 - rlS(1.12, 1.4, t)), up = rlS(1.02, 1.3, t); _doorV[3].set(-Math.cos(P.yaw), 0, Math.sin(P.yaw)).negate(); for (const i of [0, 1]) { const s = i ? 1 : -1, q = clamp((t - .28) / .8, 0, 1) * 3, n = Math.min(2, Math.floor(q)), pat = Math.abs(Math.sin(t * 15 + i * 1.7)) * .03, dx = [.1, .17, .13][n] * s, dz = [-.08, .1, .2][n]; _doorV[2].copy(c).addScaledVector(_doorV[3], dx); _doorV[2].x -= -Math.sin(P.yaw) * dz; _doorV[2].z -= -Math.cos(P.yaw) * dz; _doorV[2].y += .12 + pat; const h = handTo(_doorV[1], _doorV[2], .58); armTo(i, dt, lerp(s * .28, h.x + s * .035, on), lerp(-.38, h.y + .02, on) + up * .05 * i, lerp(-.3, h.z + .08, on), lerp(-.4, .1 - P.pitch * .7, on) - pat * 3, s * .2 + Math.sin(t * 9 + i) * .12, s * -.25, s * .36, -.34, .1, n === 2 && i ? 'hook' : 'open'); } }

// ---------- hook-up ----------
{ const _se = searchTick; searchTick = function (dt) { const S = G.searching; if (S && S.body && (INPUT.down || INPUT.rdown) && S.t > .15) { G.searching = null; P.forceCrouch = false; $('prog').classList.remove('on'); } _se(dt); const on = !!(G.searching && G.searching.body); if (on && SRCHVM) SRCHVM.visible = false; P.kneel = (P.kneel || 0) + ((on ? .22 : 0) - (P.kneel || 0)) * (1 - Math.exp(-dt * 8)); if (P.kneel < .002) P.kneel = 0; };
  const _at = armsTick; armsTick = function (dt) { const A = VM && VM.userData.arms; if (A && !DOORU.on) A.L.hand.visible = true; const free = vmScene && G && !P.inCar && P.alive && !G.ended && !G.arrest && !JACK.on && !SL.climb && !MELEE.on; if (free && HAND.ok && (G.searching || G.doorPick || DOORU.on)) { armsBuild(); armsHide2(); if (G.searching && G.searching.body) return armsSearch(dt); if (G.searching || G.doorPick) return; return armsDoor(dt); } _at(dt); };
  const _pu = punch; punch = function (kick) { if (G && (G.doorPick || G.searching)) return; if (kick && doorKickTry()) return; _pu(kick); };
  const _ud = updateDoors; updateDoors = function (dt) { _ud(dt); if (G && !G.paused) { doorUseTick(dt); if (!DOORU.on) doorPush(dt); } }; }
/* hidden this frame, but the springs keep their place */
function armsHide2() { if (ARMS.set) for (const a of ARMS.set) a.hand.visible = a.fore.visible = false; if (ARMS.leg) ARMS.leg.visible = false; }
