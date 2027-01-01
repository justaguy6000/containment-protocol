'use strict';
// ======================================================================
//  Phase 2 — people: recorded gunshots/glass/metal/crashes, screams,
//  voiced street lines (greetings, chit-chat, near misses, getting hit,
//  fear, police shouts, witnesses), punching (V on foot), robbing people
//  and shops at gunpoint (E while aiming), climbing low fences/walls
//  (SPACE at the obstacle). Loaded after game.js: it wraps a few hooks.
// ======================================================================
/* audio: real samples once loaded, the old synthesis until then */
{ const _init = AU.init; AU.init = function () { _init.call(this); if (this.ctx) sndLoad(); }; }
{ const _shot = AU.shot; AU.shot = function (vol = 1, heavy = 0) { if (!(vol >= .02)) return; const k = heavy >= .5 ? (Math.random() < .5 ? 'shot_shotgun' : 'shot_heavy') : heavy >= .2 ? 'shot_pistol' : 'shot_rifle'; if (!sfx(k, null, null, vol * 1.1, 999)) _shot.call(this, vol, heavy); }; }
/* the synthesized scream becomes a real one from the nearest civilian */
{ const _sa = screamAt; screamAt = function (x, z, loud) { let best = null, bd = 6; for (const a of ACTORS) { if (!a.alive || a.gone || a.team !== 'civ') continue; const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; best = a; } }
  if (best && SND.buf.scream_f0) scream(best, loud ? 1 : .7); else _sa(x, z, loud); }; }
/* witnesses say it out loud */
/* ---------------------------------------------------------------- witnesses on the phone
   Someone who saw you pulls out their phone, puts it to their ear and calls it in. The police get the
   report 3–10 seconds later — unless the caller is stopped (scared off, knocked down, taken hostage, killed). */
const CALLS = []; let _phoneGeo = null, _phoneMat = null;
function phoneCall(a, level, desc) {
  if (a.call || !a.alive) return; pedToCiv(a);
  a.call = { level, desc, t: G.time + rand(3, 9.5), mesh: null }; a.path.length = 0; a.fleeing = false; a.scaredT = 0; a.pose = null;
  _phoneGeo = _phoneGeo || new THREE.BoxGeometry(.075, .15, .012); _phoneMat = _phoneMat || new THREE.MeshStandardMaterial({ color: 0x111214, roughness: .3, metalness: .6 });
  const m = new THREE.Mesh(_phoneGeo, _phoneMat); scene.add(m); a.call.mesh = m; CALLS.push(a);
  later(rand(.4, 1.2), () => { if (a.call && a.alive) voiceLine(a, 'witness', { force: true }); });
}
function callsTick(dt) {
  for (let i = CALLS.length - 1; i >= 0; i--) { const a = CALLS[i], C = a.call;
    const stop = !C || !a.alive || a.gone || a.downed || a.hostage || a.fleeing && a.scaredT > 0;
    if (stop || G.time >= C.t) {
      if (!stop) { crime(C.level, C.desc); toast(`A witness called the police: ${C.desc}.`, 3); for (const b of CALLS) if (b !== a && b.call && b.call.level <= C.level) b.call.t = G.time; /* one report is enough */ }
      if (C && C.mesh) scene.remove(C.mesh); a.call = null; CALLS.splice(i, 1); continue; }
    /* phone to the ear: face you, stand still, right hand up by the head */
    a.h = Math.atan2(P.x - a.x, P.z - a.z); a.moveSpd = 0; a.path.length = 0;
    const s = Math.sin(a.h), c = Math.cos(a.h), ex = a.x + c * -.11 + s * .05, ez = a.z - s * -.11 + c * .05, ey = (a.y || 0) + 1.6;
    C.mesh.position.set(ex, ey, ez); C.mesh.rotation.set(0, a.h, .25); C.mesh.visible = !!(a.m && a.m.g.visible);
    if (a.m && a.m.armR && typeof ccdArm === 'function') { _hov.set(ex, ey - .05, ez); ccdArm(a.m.armR, _hov, 4); }
  }
}
/* ---------------------------------------------------------------- punch someone and they may fight back */
const BRAWL = [];
function punchReaction(a) {
  if (!a.alive || a.downed || a.team !== 'civ' || a.clerk || a.hostage || a.call) return;
  const r = Math.random();
  if (r < .2) { /* 20%: pulls a gun */
    a.team = 'owner'; a.weapon = 'pistol'; a.wpn = NPCW.pistol; a.mag = a.wpn.mag; a.role = 'hold'; a.holdPt = [a.x, a.z]; a.drawn = true; a.fleeing = false; a.scaredT = 0; a.fireCd = rand(.5, 1); a.pose = null;
    say(a.name || 'Man', pick(['You picked the wrong guy.', 'Back off! I said back off!', 'You want to do this? Fine.']), false, 2.5); witnessCrime(2, 'a fight with a gun drawn', 35);
  } else if (r < .9) { /* 70%: swings back */
    a.fleeing = false; a.scaredT = 0; a.brawlT = G.time + 25; a.swingCd = .6; if (!BRAWL.includes(a)) BRAWL.push(a);
    say(a.name || 'Man', pick(['You want to go? Let\'s go!', 'Oh, you\'re gonna regret that.', 'Come on then!', 'What the hell is your problem?!']), false, 2.2);
  } /* 10%: they just run */
}
function brawlTick(dt) {
  for (let i = BRAWL.length - 1; i >= 0; i--) { const a = BRAWL[i];
    const d = Math.hypot(P.x - a.x, P.z - a.z);
    if (!a.alive || a.gone || a.downed || a.hostage || G.time > a.brawlT || d > 25 || P.inCar || !P.alive || a.hp < a.maxHp * .3) { if (a.alive && a.hp < a.maxHp * .3) { a.fleeing = true; a.fleeT = 0; } BRAWL.splice(i, 1); continue; }
    a.h = Math.atan2(P.x - a.x, P.z - a.z); a.path.length = 0; a.fleeing = false;
    if (d > 1.05) { const sp = Math.min(d - 1, 4.2 * dt); a.x += Math.sin(a.h) * sp; a.z += Math.cos(a.h) * sp; a.moveSpd = 4.2; a.extSpd = 4.2; a.extT = G.time + .2; collideCircle(a, .3, a.y || 0, (a.y || 0) + 1.7, true); } else { a.moveSpd = 0; a.extSpd = 0; a.extT = G.time + .2; }
    a.swingCd -= dt;
    if (d < 1.35 && a.swingCd <= 0) { a.swingCd = rand(.8, 1.3); a.swingT = .25;
      if (Math.random() < .75) { damagePlayer(rand(6, 11), 'punch'); sfx('punch', P.x, P.z, .9, 20); P.kick = (P.kick || 0) + .08; } else AU.tone(200, .05, 'triangle', .05); }
    if (a.swingT > 0 && a.m && a.m.armR && typeof ccdArm === 'function') { a.swingT -= dt; _hov.set(P.x, (P.y || 0) + 1.5, P.z); ccdArm(a.m.armR, _hov, 4); } /* the jab */
  }
}

/* the world's own sounds get real samples */
{ const _cg = carGlass; carGlass = function (V, level, lx, lz) { const was = V.glassHits || 0; _cg(V, level, lx, lz); if ((V.glassHits || 0) > was) sfx(level >= 2 ? 'glass_break' : 'glass_hit', V.x, V.z, 1, 50); }; }
{ const _cs = carShot; carShot = function (V, hx, hy, hz) { const was = V.glassHits || 0, d0 = V.dmg || 0; _cs(V, hx, hy, hz); if ((V.glassHits || 0) === was && (V.dmg || 0) > d0) sfx('metal_hit', hx, hz, .8, 50); }; }
{ const _kp = knockProp; knockProp = function (b, C) { const was = b.off; _kp(b, C); if (!was && b.off && b.brk) sfx(b.brk.k === 'lamp' ? 'metal_fall' : b.brk.k === 'bench' ? 'wood_break' : 'metal_hit', b.brk.e ? b.brk.e[0] : P.x, b.brk.e ? b.brk.e[2] : P.z, 1, 60); }; }
{ const _df = deformCar; deformCar = function (V, dx, dz, k, hy) { _df(V, dx, dz, k, hy); if (hy == null && k > 6 && !(V.crashSndT > performance.now())) { V.crashSndT = performance.now() + 400; sfx('crash', V.x, V.z, clamp(k / 18, .35, 1), 90); } }; }

// ---------------------------------------------------------------- voices in the street
const SL = { greetT: 0, punchCd: 0, climb: null, lastHit: new WeakMap() };
function streetlifeTick(dt) {
  if (!G || G.ended) return; SL.greetT -= dt; SL.punchCd -= dt;
  if (SL.climb && (!P.alive || P.inCar)) SL.climb = null;
  callsTick(dt); brawlTick(dt); crashTalk();
  if ((SL.compactT = (SL.compactT || 0) - dt) <= 0) { SL.compactT = 5; for (let i = ACTORS.length - 1; i >= 0; i--) if (ACTORS[i].gone) ACTORS.splice(i, 1); } /* removed people leave the list */
  gunfireTalk();
  const inCar = !!P.inCar, sp = inCar && PCAR ? Math.abs(PCAR.v) : 0;
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.hostage) continue; const d = Math.hypot(a.x - P.x, a.z - P.z); if (d > 30) continue;
    /* police shout their commands out loud */
    if (a.team === 'police' && a.shoutT && a.shoutT !== a._shoutSeen) { a._shoutSeen = a.shoutT; if (!(SL.copT > G.time)) { SL.copT = G.time + 3.2; voiceLine(a, 'police', { force: true, range: 45, cool: 3500, sub: false, filter: t => P.inCar ? /Pull over|Stop|hands/i.test(t) : !/Pull over|Taser/i.test(t) || (/Taser/.test(t) && typeof nonLethal === 'function' && nonLethal()) }); } }
    if (a.team !== 'civ' || a.cast) continue; /* the people at the checkpoint speak for themselves (after2.js) */
    /* hit by a car and still alive (they're usually knocked down) */
    if (a.carHitT && a.carHitT !== a._carSeen) { a._carSeen = a.carHitT; const A = a; later(.7, () => { if (A.alive) voiceLine(A, 'carhit', { force: true }); else bystanderGasp(A.x, A.z, A); }); continue; }
    if (a.downed) continue;
    const sees = () => a.seeP || a.role === 'ped' || los(a.x, 1.6, a.z, P.x, 1.5, P.z); /* shoppers, staff and people waiting never had 'seeP' set, so they never said a word */
    if (G.aimAt === a && a.role === 'ped') { a.slAim = (a.slAim || 0) + dt; if (a.slAim > .5 && !a.aimReacted) { a.aimReacted = true; pedToCiv(a); a.scaredT = 5; a.scaredPose = 'handsup'; } } else if (a.role === 'ped') { a.slAim = 0; if (!a.scaredT) a.aimReacted = false; }
    /* a gun pointed at them */
    if (a.aimReacted && !a._aimVoiced) { a._aimVoiced = true; voiceLine(a, 'gunfear', { force: true }); if (Math.random() < .4) scream(a, .6); } else if (!a.aimReacted) a._aimVoiced = false;
    /* panic: a few of the fleeing scream or shout */
    if (a.fleeing && !a._fleeVoiced) { a._fleeVoiced = true; if (Math.random() < .3) { if (Math.random() < .5) scream(a, .8); else voiceLine(a, 'gunfear', {}); } } else if (!a.fleeing) a._fleeVoiced = false;
    if (a.fleeing || a.scaredT) continue;
    /* you drove right past them */
    if (inCar && sp > 8 && d < 3.2 && !(a.nearT > G.time) && !(SL.nearAll > G.time)) { a.nearT = G.time + 6; SL.nearAll = G.time + 2.5; voiceLine(a, 'nearmiss', { force: true }); continue; }
    if (inCar) continue;
    /* bumped into */
    if (d < .75 && P.moving && !(a.bumpVT > G.time)) { a.bumpVT = G.time + 5; voiceLine(a, 'bump', { force: true, sub: false }); continue; }
    /* passing by: hello, small talk, the odd joke */
    if (d < 4.5 && !(a.kind && G.phase === 'shift') /* the lab's staff have their own greetings */ && !WANTED.hot && !(curW() && G.cur !== 'none' && P.ads > .3) && SL.greetT <= 0 && !(a.greetVT > G.time) && Math.random() < dt * 1.8 && sees()) { a.greetVT = G.time + 40; SL.greetT = 4.5; const h = typeof SKY !== 'undefined' ? SKY.h : 12, night = h < 6 || h >= 19, wet = typeof SKY !== 'undefined' && SKY.rain > .3; const cat = night && SND.voices && SND.voices.night && Math.random() < .5 ? 'night' : wet && SND.voices && SND.voices.rain && Math.random() < .5 ? 'rain' : Math.random() < .38 ? 'chat' : 'greet';
      voiceLine(a, cat, { cool: 20000, filter: t => !(/Morning/.test(t) && h >= 12) && !(/Afternoon/.test(t) && (h < 12 || h >= 18)) && !(/Evening/.test(t) && h < 17) && !((night || wet) && /nice day|Good weather|Lovely day|walk/i.test(t)) && !(wet && /Looks like rain/i.test(t)) && !(/officer/i.test(t) && typeof G !== 'undefined' && G.stars > 0) }); }
  }
  climbTick(dt); dragTick(dt); handoverTick();
}

// ---------------------------------------------------------------- punching (V on foot)
function punch(kick) {
  if (!G || G.ended || P.inCar || !P.alive || SL.punchCd > 0 || G.ui || G.arrest) return; SL.punchCd = kick ? .9 : .55; /* B: a kick — slower, harder, knocks people down */
  if (typeof FIST !== 'undefined' && !FIST && typeof buildFist === 'function') buildFist();
  if (FIST) { FIST.visible = true; SL.fistT = 0; }
  AU.tone(220, .06, 'sawtooth', .04);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let best = null, bd = 1.9;
  for (const a of ACTORS) { if (!a.alive || a.gone) continue; const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz); if (d > bd || d < .05) continue; if ((dx * fx + dz * fz) / d < .75) continue; best = a; bd = d; }
  let zb = null; if (typeof AFTER !== 'undefined' && AFTER.inf) for (const z_ of AFTER.inf) { if (!z_.alive) continue; const dx = z_.x - P.x, dz = z_.z - P.z, d = Math.hypot(dx, dz); if (d < bd && d > .05 && (dx * fx + dz * fz) / d > .75) { zb = z_; bd = d; best = null; } }
  SL.lastTarget = best || zb; SL.lastPunch = G.time;
  later(.12, () => {
    if (best) { sfx('punch', best.x, best.z, 1, 25); const dmg = kick ? rand(20, 30) : rand(12, 20); best.x += fx * (kick ? .9 : .35); best.z += fz * (kick ? .9 : .35); damageActor(best, dmg, 'player'); P.kick = (P.kick || 0) + (kick ? .12 : .05); if (kick && best.alive && typeof downActor === 'function') { downActor(best, 'kick'); scream(best, 1); }
      if (best.alive) { if (best.team === 'civ') { pedToCiv(best); if (Math.random() < .5) voiceLine(best, 'punched', { force: true }); else scream(best, .8); best.fleeing = true; best.fleeT = 0; if (typeof panicAround === 'function') panicAround(best.x, best.z, 14); if (!BRAWL.includes(best)) punchReaction(best); }
        if (best.hp < 25 && typeof downActor === 'function') downActor(best, 'punch'); }
      if (best.team === 'police' || best.team === 'guard') crime(Math.max(WANTED.stars, 3), 'assaulting an officer'); else witnessCrime(1, 'assault', 25); }
    else if (zb) { sfx('punch', zb.x, zb.z, 1, 25); zb.hp -= rand(8, 14); zb.x += fx * .6; zb.z += fz * .6; if (zb.hp <= 0 && typeof killInfected === 'function') killInfected(zb); }
  });
}
/* the first-person hand: punches, door pushes, reaching for loot, smashing glass, grabbing a driver */
const HAND_ACTS = { punch: { dur: .4, f: k => [.12 - k * .1, -.16 + k * .06, -.32 - k * .28, -.2, .3 - k * .3, -.4] },
  push: { dur: .55, f: k => [.08, -.1 + k * .05, -.3 - k * .25, -1.3, 0, 0] },
  reach: { dur: .7, f: k => [.06 - k * .04, -.22 - k * .2, -.3 - k * .2, -.6 - k * .5, 0, -.2] },
  smash: { dur: .5, f: k => [.18 - k * .14, -.05 + k * .1, -.25 - k * .3, -.1, .6 - k * .5, -.9] },
  grab: { dur: .8, f: k => [.1 - k * .05, -.12, -.3 - k * .35 + (k > .7 ? (k - .7) * 1.2 : 0), -.3, .2, -.3] } };
function handAct(type) { if (P.inCar && type !== 'grab') return; if (typeof FIST !== 'undefined' && !FIST && typeof buildFist === 'function') buildFist(); if (typeof FIST === 'undefined' || !FIST) return; SL.hand = { type, t: 0 }; FIST.visible = true; }
function fistTick(dt) {
  if (SL.fistT != null) { SL.hand = { type: 'punch', t: 0 }; SL.fistT = null; }
  const H = SL.hand; if (!H || typeof FIST === 'undefined' || !FIST) return; const A = HAND_ACTS[H.type]; H.t += dt; const u = H.t / A.dur, k = u < .35 ? u / .35 : Math.max(0, 1 - (u - .35) / .65);
  const v = A.f(k); FIST.position.set(v[0], v[1], v[2]); FIST.rotation.set(v[3], v[4], v[5]); if (u >= 1) { FIST.visible = false; SL.hand = null; }
}
/* doors you open, loot you take: a hand does it */
{ const _od = openDoor; openDoor = function (d, ox, oz, hold) { if (G && ox != null && Math.hypot(ox - P.x, oz - P.z) < .3 && d && !d.auto && d.open < .2 && !P.inCar && !SL.hand && !DOORU.on) handAct('push'); return _od(d, ox, oz, hold); }; }
{ const _add = INV.add.bind(INV); INV.add = function (it) { const r = _add(it); if (r && G && !G.ui && !P.inCar) handAct('reach'); return r; }; }
/* smash a car window: fist strike, the glass bursts, reach in and unlock */
function smashWindow(V) {
  handAct('smash'); AU.tone(180, .08, 'square', .1);
  later(.22, () => { if (typeof carGlass === 'function') carGlass(V, 2); witnessCrime(2, 'car theft'); });
  later(.7, () => handAct('reach')); later(1.4, () => { if (P.alive && !G.arrest && !V.gone && Math.hypot(V.x - P.x, V.z - P.z) < 4) takeCar(V); });
}
/* drag the driver out — a short scene:
   0–0.6 s  you reach in through the window and grab them (they're still in the seat, hands up)
   0.6–1.4  hauled out past the door frame, half-standing, pulled toward you
   1.4–1.9  shoved: they stagger back and go down on the road
   1.9–3.4  on the ground, then they scramble up and run (or come at you)  · you're in the car at ~1.6 s */
function carjackAnim(V) {
  const i = TRAFFIC.indexOf(V); if (i >= 0) TRAFFIC.splice(i, 1); V.traffic = false; V.v = 0; V.cur = 0; V.owned = true; if (V.amb) V.amb.v = 0; /* held still while you haul them out */
  let fem = Math.random() < .4; if (V.driver) { fem = !!(V.driver.m && V.driver.m.fem); V.driver.m.g.visible = false; V.driver.V = null; V.driver = null; }
  const c = Math.cos(V.h), s_ = Math.sin(V.h), y0 = V.y || 0, seat = [V.x + .37 * c + Math.sin(V.h) * .1, V.z - .37 * s_ + Math.cos(V.h) * .1], door = [V.x + 1.35 * c, V.z - 1.35 * s_], down = [V.x + 2.9 * c - Math.sin(V.h) * .6, V.z - 2.9 * s_ - Math.cos(V.h) * .6];
  const a = spawnActor({ look: 'civilian', name: 'Driver', team: 'civ', role: 'civ', x: seat[0], z: seat[1], y: y0, h: V.h, hp: 60, speed: 3.4, app: { fem } });
  a.home = null; a.dragT = 0; a.drag = { seat, door, down, y0, V, h0: V.h }; a.sit = true; a.sitK = 1; SL.dragged = a;
  handAct('grab'); later(.15, () => voiceLine(a, pick(['robbed', 'gunfear']), { force: true }));
  crime(4, 'carjacking');
  later(1.45, () => { handAct('push'); sfx('punch', a.x, a.z, .7, 20); });
  later(1.6, () => { if (P.alive && !G.arrest && !V.gone && Math.hypot(V.x - P.x, V.z - P.z) < 5) takeCar(V); });
}
function dragTick(dt) { const a = SL.dragged; if (!a) return; if (!a.alive || a.gone) { SL.dragged = null; return; }
  const D = a.drag, t = (a.dragT += dt), m = a.m, sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  a.path.length = 0; a.moveSpd = 0; a.fleeing = false;
  if (t < .6) { /* in the seat, hands up, flinching */ a.x = D.seat[0]; a.z = D.seat[1]; a.sit = true; a.h = D.h0 + Math.sin(t * 20) * .05; if (m) { m.inner.position.y = .32; m.inner.rotation.x = 0; } }
  else if (t < 1.4) { /* hauled out: from the seat, through the door, half-standing, turned to face you */
    const u = sm((t - .6) / .8); a.sit = false; a.crouch = .6 * (1 - u) + .3; a.x = D.seat[0] + (D.door[0] - D.seat[0]) * u; a.z = D.seat[1] + (D.door[1] - D.seat[1]) * u;
    a.h = D.h0 + Math.PI / 2 * u + Math.PI / 2 * u; if (m) { m.inner.position.y = .32 * (1 - u); m.inner.rotation.x = .35 * Math.sin(u * Math.PI); } }
  else if (t < 1.9) { /* shoved: staggers back and falls */
    const u = sm((t - 1.4) / .5); a.x = D.door[0] + (D.down[0] - D.door[0]) * u; a.z = D.door[1] + (D.down[1] - D.door[1]) * u; a.crouch = .3 + .7 * u;
    if (m) { m.inner.position.y = -.55 * u * u; m.inner.rotation.x = -1.35 * u * u; } }
  else if (t < 3.0) { /* on the ground, groaning */ if (m) { m.inner.position.y = -.55; m.inner.rotation.x = -1.35 + Math.sin(t * 3) * .04; } a.crouch = 1; }
  else if (t < 3.6) { /* scrambles up */ const u = sm((t - 3) / .6); if (m) { m.inner.position.y = -.55 * (1 - u); m.inner.rotation.x = -1.35 * (1 - u); } a.crouch = 1 - u; }
  else { if (m) { m.inner.position.y = 0; m.inner.rotation.x = 0; } a.crouch = 0; SL.dragged = null; a.drag = null;
    if (Math.random() < .25) punchReaction(a); if (!BRAWL.includes(a) && a.team === 'civ') { a.fleeing = true; a.fleeT = 0; if (Math.random() < .6) say('Driver', pick(['Hey! That\'s my car!', 'Somebody stop him! He took my car!', 'Call the police!']), false, 2.4); else scream(a, .9); } }
  a.y = D.y0;
}
/* the person you rob holds the money out to you */
const _hov = new THREE.Vector3();
function handoverTick() { for (const a of ACTORS) { if (!a.handT || a.handT < G.time || !a.alive || !a.m || !a.m.armR || typeof ccdArm !== 'function') continue; _hov.set(P.x + (a.x - P.x) * .55, (P.y || 0) + 1.25, P.z + (a.z - P.z) * .55); ccdArm(a.m.armR, _hov, 4); } }

// ---------------------------------------------------------------- robbing people and shops at gunpoint (E while aiming)
function robTarget() {
  const a = G.aimAt; if (!a || !a.alive || a.gone || a.downed || a.team !== 'civ' || P.inCar || !curW() || !(P.ads > .5) || a.hostage || G.hostage || G.arrest || G.paused || !P.alive) return null; const d = Math.hypot(a.x - P.x, a.z - P.z);
  if (a.bankManager && d < 5 && !a.cardTaken) return { a, manager: true };
  if (a.clerk && a.shop && a.shop.bank && d < 9) return { a, shop: a.shop };
  if (a.clerk && a.shop && d < 7 && !a.shop.robbing && !(G.time - (a.shop.robbedAt || -1e9) < 600)) return { a, shop: a.shop }; if (!a.clerk && d < 4.5 && !a.robbed) return { a }; return null;
}
function robNow() {
  const T = robTarget(); if (!T) return false; G.robT = G.time; /* the radio's Crime station */ const a = T.a; pedToCiv(a); a.scaredT = 14; a.scaredPose = 'handsup'; a.sit = false; a.path.length = 0; a.fleeing = false;
  if (T.manager) { voiceLine(a, 'robbed', { force: true }); witnessCrime(3, 'armed robbery at First City Bank', 30); later(1.2, () => { if (!a.alive || !P.alive || G.arrest) return; if (INV.add({ t: 'loot', name: 'Vault keycard', value: 0, wt: .05, vaultCard: true })) { a.cardTaken = true; toast('Hollis hands over the vault keycard.', 3); } else toast('Your hands are full — make room for the keycard.', 3); }); return true; }
  if (T.shop && T.shop.bank && typeof startBankHeist === 'function') { startBankHeist(T.shop, a); return true; }
  if (T.shop && T.shop.armed && typeof startRobbery === 'function') { startRobbery(T.shop); return true; } /* an armed owner: the shop's own stand-off */
  if (T.shop) { T.shop.robbedAt = G.time; voiceLine(a, 'clerk', { force: true }); toast('"Okay, okay!" — the clerk empties the register…', 3);
    later(3.2, () => { if (!a.alive || !P.alive || G.arrest) return; const cash = Math.round(rand(320, 1450)); G.money += cash; toast(`You took $${cash} from the register. The silent alarm is going off.`, 4); AU.ok && AU.ok(); crime(Math.max(WANTED.stars, 3), 'armed robbery of a store'); a.scaredT = 0; a.fleeing = true; a.fleeT = 0; }); }
  else { a.robbed = true; voiceLine(a, 'robbed', { force: true }); toast('They put their hands up…', 2);
    later(.6, () => { a.handT = G.time + 1.4; });
    later(1.4, () => { if (!a.alive || !P.alive || G.arrest) return; const cash = Math.round(rand(12, 260)); G.money += cash; let extra = ''; if (Math.random() < .3 && typeof INV !== 'undefined') { const it = pick([{ t: 'loot', name: 'Wristwatch', value: Math.round(rand(40, 400)), wt: .1 }, { t: 'loot', name: 'Phone', value: Math.round(rand(60, 300)), wt: .2 }, { t: 'loot', name: 'Gold chain', value: Math.round(rand(120, 600)), wt: .05 }]); if (INV.add(it)) extra = ` and a ${it.name.toLowerCase()}`; }
      toast(`They hand over $${cash}${extra}.`, 3); AU.ok && AU.ok(); witnessCrime(2, 'armed robbery', 35); later(1, () => { if (a.alive) { a.scaredT = 0; a.fleeing = true; a.fleeT = 0; if (Math.random() < .5) scream(a, .8); } }); }); }
  return true;
}

// ---------------------------------------------------------------- climbing low fences and walls (SPACE when you're at one)
function tryClimb() {
  if (P.inCar || !P.alive || SL.climb || G.ui || G.paused || G.arrest || G.hostage || (P.stunT > 0) || G.kickDoor || G.doorPick || G.pry || G.picking || (typeof AFTER !== 'undefined' && AFTER.grabbed)) return false; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), y0 = P.y || 0;
  let best = null, bestS = 0;
  for (const b of BOXES) { if (b.off || b.ghost || b.car || b.door) continue; let hitS = 0; for (const sd of [.3, .5, .7, .9, 1.05]) { const px = P.x + fx * sd, pz = P.z + fz * sd; if (px >= b.x0 - .05 && px <= b.x1 + .05 && pz >= b.z0 - .05 && pz <= b.z1 + .05) { hitS = sd; break; } } if (!hitS) continue;
    const h = b.y1 - y0, thick = Math.min(b.x1 - b.x0, b.z1 - b.z0); if (b.y0 > y0 + .4 || h < .75 || h > 2.6 || thick > .9) continue; if (!best || b.y1 < best.y1) { best = b; bestS = hitS; } }
  if (!best) return false; const thick = Math.abs(fx) > Math.abs(fz) ? best.x1 - best.x0 : best.z1 - best.z0, go = bestS + thick + .55;
  for (let k = 1; k <= 4; k++) { const q = { x: P.x + fx * go * k / 4, z: P.z + fz * go * k / 4 }; const rr = collideCircle(q, .25, best.y1 + .05, best.y1 + 1.75); if (rr.hit) return false; } /* nothing above it (glass, a header, a door frame) */
  const tx = P.x + fx * go, tz = P.z + fz * go; const test = { x: tx, z: tz }; const r = collideCircle(test, .32, y0, y0 + 1.7); if (r.hit && Math.hypot(test.x - tx, test.z - tz) > .3) return false; /* nowhere to land */
  SL.climb = { t: 0, x0: P.x, z0: P.z, y0, x1: tx, z1: tz, top: best.y1 + .15, dur: .75 + (best.y1 - y0) * .45 }; AU.tone(140, .12, 'triangle', .05); climbHands(true); if (typeof sfx === 'function') sfx('metal_fall', P.x, P.z, .35, 15); return true;
}
function climbTick(dt) {
  const C = SL.climb; if (!C) return; C.t += dt; const u = Math.min(1, C.t / C.dur), up = Math.min(1, u / .55), over = Math.max(0, (u - .45) / .55);
  P.x = C.x0 + (C.x1 - C.x0) * (.15 * up + .85 * over); P.z = C.z0 + (C.z1 - C.z0) * (.15 * up + .85 * over); P.y = C.y0 + (C.top - C.y0) * Math.sin(Math.min(1, u * 1.15) * Math.PI) ; P.vy = 0; P.pitch = Math.min(P.pitch, .35 - up * .25);
  camera.position.set(P.x, P.y + 1.62, P.z); camera.rotation.set(P.pitch, P.yaw, 0);
  climbHandsPose(u);
  if (u >= 1) { P.y = C.y0; SL.climb = null; climbHands(false); }
}
/* both hands on the top of the fence: reach up and grab, pull up, then push down on it as you swing over */
let FIST2 = null;
function climbHands(on) {
  if (typeof FIST !== 'undefined' && !FIST && typeof buildFist === 'function') buildFist(); if (typeof FIST === 'undefined' || !FIST) return;
  if (!FIST2) { FIST2 = FIST.clone(); FIST2.scale.x = -FIST.scale.x; vmScene.add(FIST2); }
  FIST.visible = on; FIST2.visible = on; if (on) SL.hand = null; }
function climbHandsPose(u) {
  if (!FIST || !FIST2) return;
  /* 0–.3 reach up and grip · .3–.6 pull (hands come down toward the chest as you rise) · .6–1 push down, then let go */
  const grip = Math.min(1, u / .3), pull = clamp((u - .3) / .3, 0, 1), push = clamp((u - .6) / .4, 0, 1);
  const y = -.05 + .3 * grip - .28 * pull - .18 * push, z = -.42 - .08 * grip + .1 * pull, rx = -1.1 * grip + .5 * pull + .9 * push, spread = .16 + .04 * pull;
  for (const [F, sd] of [[FIST, 1], [FIST2, -1]]) { F.position.set(sd * spread, y + (sd > 0 ? 0 : -.02) + Math.sin(u * 30 + sd) * .004, z); F.rotation.set(rx, sd * -.15, sd * (.25 - .3 * push)); F.visible = u < .94; }
}
addEventListener('keydown', e => {
  if (!G || G.ended || G.ui || G.paused || (e.target && e.target.tagName === 'INPUT') || (typeof FLY !== 'undefined' && FLY.on)) return; /* flying: these keys are the plane's */
  if (e.code === 'KeyV' && !P.inCar) { punch(); return; }
  if (e.code === 'KeyB' && !P.inCar) { punch(true); return; }
  if (e.code === 'KeyE' && robTarget()) { if (robNow()) { e.stopImmediatePropagation(); e.preventDefault(); } return; }
  if (e.code === 'Space' && !P.inCar && (P.onGround !== false) && tryClimb()) { e.stopImmediatePropagation(); e.preventDefault(); }
  if (e.code === 'KeyE' && !P.inCar && !(typeof findInteract === 'function' && findInteract()) && tryClimb()) { e.preventDefault(); } /* E climbs too, when there's nothing to use */
}, true);

/* kicking a door in makes people nearby scream too */
if (typeof startKick === 'function') { const _sk = startKick; startKick = function (d) { const r = _sk(d); for (const a of ACTORS) { if (a.alive && !a.gone && a.team === 'civ' && Math.hypot(a.x - P.x, a.z - P.z) < 12 && Math.random() < .5) { scream(a, .7); break; } } return r; }; }

/* a background pedestrian who gets robbed, punched or held at gunpoint becomes a full civilian (they react, flee, cower) */
function pedToCiv(a) { if (a && a.role === 'ped') { a.role = 'civ'; a.home = [a.x, a.z, a.h]; a.path.length = 0; } }

/* crashes always get a reaction: the driver you hit yells at you, and someone nearby gasps */
/* you fire a gun in public: whoever is closest shouts, and someone else screams (the distant crowd counts too) */
function gunfireTalk() {
  const s = G.lastShot; if (!s || s === SL.shotSeen) return; SL.shotSeen = s; if (G.time - s[2] > 1.5 || SL.shotVT > G.time) return;
  const near = ACTORS.filter(a => a.alive && !a.gone && a.team === 'civ' && !a.cast && !a.downed && !a.hostage).map(a => [Math.hypot(a.x - s[0], a.z - s[1]), a]);
  if (typeof AMB !== 'undefined' && AMB.peds && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) for (const p of AMB.peds) { if (p.dead || p.a) continue; const d = Math.hypot(p.x - s[0], p.z - s[1]); if (d < 32) near.push([d, { x: p.x, z: p.z, m: { fem: bbHash(p.x, p.z, 9) < .5 } }]); }
  near.sort((p, q) => p[0] - q[0]); const L = near.filter(e => e[0] < 32); if (!L.length) return; SL.shotVT = G.time + rand(2.5, 4.5);
  later(rand(.15, .4), () => voiceLine(L[0][1], 'gunfear', { force: true, range: 45 })); if (L[1]) later(rand(.5, 1.1), () => { if (Math.random() < .5) scream(L[1][1], .9); else voiceLine(L[1][1], 'gunfear', { force: true, range: 45 }); });
}
function crashTalk() {
  if (!(P.inCar && PCAR)) { SL.lastDmg = null; return; } const d = PCAR.dmg || 0;
  if (SL.lastDmg != null && d - SL.lastDmg > 3 && !(SL.crashTalkT > G.time)) { SL.crashTalkT = G.time + 2.5;
    let V = null, bd = 8; for (const U of VEH) { if (U === PCAR || U.gone || !U.g.visible) continue; const e = Math.hypot(U.x - PCAR.x, U.z - PCAR.z); if (e < bd) { bd = e; V = U; } }
    if (V && !V.owned) { const who = V.driver && V.driver.m ? { x: V.x, z: V.z, m: V.driver.m } : { x: V.x, z: V.z, m: { fem: Math.random() < .45 } }; later(.6, () => voiceLine(who, 'crashed', { force: true, range: 45 })); }
    later(1.3, () => bystanderGasp(PCAR.x, PCAR.z)); }
  SL.lastDmg = d;
}
function bystanderGasp(x, z, not) { let w = null, bd = 28; for (const a of ACTORS) { if (a === not || !a.alive || a.gone || a.team !== 'civ' || a.downed) continue; const e = Math.hypot(a.x - x, a.z - z); if (e < bd) { bd = e; w = a; } } if (w) voiceLine(w, 'crashwitness', { force: true, range: 45 }); }
