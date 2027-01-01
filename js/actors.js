'use strict';
// ================= shared helpers =================
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const MC = {};
const cm = c => MC[c] || (MC[c] = lam(c));
function part(parent, w, h, d, x, y, z, color) { const m = new THREE.Mesh(UNIT, typeof color === 'number' ? cm(color) : color); m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m; }

// ================= NPC weapons =================
const NPCW = {
  rifle: { dmg: 26, rpm: 620, acc: .37, mag: 30, burst: [3, 6], range: 75, heavy: 0, cal: '5.56×45mm' },
  akm: { dmg: 30, rpm: 600, acc: .32, mag: 30, burst: [3, 5], range: 70, heavy: .3, cal: '7.62×39mm' },
  pistol: { dmg: 22, rpm: 260, acc: .32, mag: 15, burst: [2, 3], range: 45, heavy: 0, cal: '9×19mm' },
};

// ================= actors =================
const ACTORS = [];
function spawnActor(o) {
  const look = LOOKS[o.look], app = o.app || {}; const fem = app.fem != null ? app.fem : Math.random() < .35;
  const avn = ASSETS.ok ? pickAvatar(o.look, fem, app) : null;
  const m = avn ? makeAvatar(avn, look) : makeHuman(look, app); scene.add(m.g);
  const a = Object.assign({
    id: (spawnActor.n = (spawnActor.n || 0) + 1), x: 0, z: 0, h: 0, hp: 100, maxHp: 100, alive: true, crouch: 0, aiming: false, walkPh: rand(0, 6), moveSpd: 0,
    path: [], goalKey: null, goal: null, repathT: 0, target: null, targetVis: false, fireCd: rand(.4, .8), burstLeft: 0, reloadT: 0,
    mode: 'peek', modeT: 1, thinkT: rand(0, .3), lastSeen: null, lastSeenT: -99, coverPt: null, coverT: 0, deadT: 0, speed: 3.4,
    stuckT: 0, lastX: 0, lastZ: 0, gone: false, wpn: null, role: 'idle', team: 'civ', home: null, chatIdx: 0, sitK: 0, drawn: false, drawT: 0, pose: null, lookAt: null, headY: 0, headX: 0, idleT: rand(0, 9), alertT: 0,
  }, o);
  a.m = m; a.lastX = a.x; a.lastZ = a.z;
  if (a.weapon) { a.wpn = NPCW[a.weapon]; a.mag = a.wpn.mag; }
  m.g.position.set(a.x, 0, a.z); m.g.rotation.y = a.h;
  ACTORS.push(a); return a;
}
function removeActor(a) { a.gone = true; a.alive = false; scene.remove(a.m.g); }
const hostile = (a, b) => (a.team === 'robber') !== (b.team === 'robber') && a.team !== 'civ' && b.team !== 'civ';
const ckf = a => 1 - .25 * Math.max(a.crouch, (a.sitK || 0));
const _hs = new THREE.Vector3(), _hs2 = new THREE.Vector3();
function hitSpheres(a) { // [x, y, z, r, zone]
  const m = a.m, B = m && m.bones;
  if (m && m.avatar && B && a.alive) {
    const out = [], at = (n, r, zone) => { const b = B['Bip01_' + n]; if (!b) return; b.getWorldPosition(_hs); out.push([_hs.x, _hs.y, _hs.z, r, zone]); };
    const mid = (n1, n2, r, zone) => { const b1 = B['Bip01_' + n1], b2 = B['Bip01_' + n2]; if (!b1 || !b2) return; b1.getWorldPosition(_hs); b2.getWorldPosition(_hs2); out.push([(_hs.x + _hs2.x) / 2, (_hs.y + _hs2.y) / 2, (_hs.z + _hs2.z) / 2, r, zone]); };
    const hb = B['Bip01_Head']; if (hb) { hb.getWorldPosition(_hs); out.push([_hs.x, _hs.y + .07, _hs.z, .12, 'head']); }
    at('Neck', .07, 'head'); at('Spine2', .2, 'chest'); at('Spine', .19, 'abdomen'); at('Pelvis', .17, 'abdomen');
    mid('L_UpperArm', 'L_Forearm', .065, 'arm'); mid('R_UpperArm', 'R_Forearm', .065, 'arm'); mid('L_Forearm', 'L_Hand', .055, 'arm'); mid('R_Forearm', 'R_Hand', .055, 'arm');
    mid('L_Thigh', 'L_Calf', .1, 'leg'); mid('R_Thigh', 'R_Calf', .1, 'leg'); mid('L_Calf', 'L_Foot', .075, 'leg'); mid('R_Calf', 'R_Foot', .075, 'leg');
    if (out.length > 6) return out;
  }
  const k = ckf(a), y = a.y || 0; return [[a.x, y + 1.66 * k, a.z, .14, 'head'], [a.x, y + 1.3 * k, a.z, .24, 'chest'], [a.x, y + .98 * k, a.z, .22, 'abdomen'], [a.x, y + .5 * k, a.z, .2, 'leg']];
}

const _gv = new THREE.Vector3(), _gq = new THREE.Quaternion();
const HOLSTER = [.17, -.14, .04];
function gunPoint(m, p) { return _gv.set(p[0], p[1], p[2]).applyQuaternion(m.gun.quaternion).add(m.gun.position); }
function actorMuzzle(a) {
  const m = a.m;
  if (m.gun && m.gun.visible) { m.g.updateMatrixWorld(true); const v = new THREE.Vector3().fromArray(m.gunInfo.muzzle); m.gun.localToWorld(v); return v; }
  const k = ckf(a); return new THREE.Vector3(a.x + Math.sin(a.h) * .65, 1.42 * k, a.z + Math.cos(a.h) * .65);
}
function animateActor(a, dt) {
  const m = a.m;
  if (m.avatar) { animateAvatar(a, dt); return; }
  m.g.position.set(a.x, a.y || 0, a.z); m.g.rotation.y = a.h;
  if (!a.alive || a.downed) { deathPose(a, dt); return; }
  a.idleT += dt;
  const spd = a.moveSpd, amp = Math.min(1, spd / 2.2), run = clamp((spd - 2.6) / 1.6, 0, 1);
  a.walkPh += spd * dt * (2.6 - run * .6);
  const ph = a.walkPh, s = Math.sin(ph);
  a.sitK = clamp(a.sitK + ((a.sit && spd < .2) ? 3 : -4) * dt, 0, 1);
  const k = a.crouch * (1 - a.sitK), sk = a.sitK;
  // ----- legs -----
  const swing = s * (.5 + .28 * run) * amp;
  const kneeA = amp * (.12 + (.75 + run * .5) * Math.max(0, Math.sin(ph + 1.3))), kneeB = amp * (.12 + (.75 + run * .5) * Math.max(0, Math.sin(ph + 1.3 + Math.PI)));
  m.legR.rotation.set(lerp(lerp(-swing, -1.0, k), -1.52, sk), 0, lerp(.0, -.06, k));
  m.legL.rotation.set(lerp(lerp(swing, -.75, k), -1.52, sk), 0, lerp(.0, .08, k));
  m.kneeR.rotation.x = lerp(lerp(kneeA, 1.9, k), 1.5, sk);
  m.kneeL.rotation.x = lerp(lerp(kneeB, 1.45, k), 1.5, sk);
  m.inner.position.y = lerp(lerp(-Math.abs(Math.cos(ph)) * .03 * amp, -.38, k), -.43, sk);
  m.hips.rotation.y = s * .08 * amp;
  m.spine.rotation.set(lerp(.06 * run, .32, k) + Math.sin(a.idleT * 1.7) * .012 + (a.aiming ? .08 : 0), -s * .1 * amp, 0);
  // ----- head: look at the player / target -----
  let hy = Math.sin(a.idleT * .23 + a.id) * .25 * (spd < .2 ? 1 : 0), hx = 0;
  if (a.lookAt) { const dx = a.lookAt[0] - a.x, dz = a.lookAt[1] - a.z; const rel = angWrap(Math.atan2(dx, dz) - a.h); if (Math.abs(rel) < 2.2) { hy = clamp(rel, -1.1, 1.1); const d = Math.hypot(dx, dz); hx = -Math.atan2((a.lookAt[2] || 1.6) - 1.65 * ckf(a), Math.max(.5, d)); } }
  if (a.aiming) { hx = .18; hy = 0; }
  if (a.pose === 'cower') { hx = .5; hy = 0; }
  a.headY += (hy - a.headY) * Math.min(1, dt * 6); a.headX += (clamp(hx, -.4, .55) - a.headX) * Math.min(1, dt * 6);
  m.head.rotation.set(a.headX, a.headY, 0);
  // ----- gun placement -----
  const G_ = m.gun, info = m.gunInfo; let ik = null;
  const isPistol = info && info.kind === 'pistol';
  if (G_) {
    if (a.aiming && m.holster && !a.drawn) { a.drawT += dt; if (a.drawT > .3) { a.drawn = true; } }
    if (!a.aiming) { a.drawT = 0; if (m.holster && a.drawn && G.time - (a.lastAimT || 0) > 5) a.drawn = false; } else a.lastAimT = G.time;
    const holstered = m.holster && !a.drawn;
    if (holstered) { G_.position.set(-HOLSTER[0], HOLSTER[1] + (a.sitK ? .02 : 0), HOLSTER[2]); G_.rotation.set(-Math.PI / 2, Math.PI, 0); if (a.aiming) ik = { r: [-HOLSTER[0], HOLSTER[1] + .05, HOLSTER[2]] }; }
    else if (a.aiming) {
      if (isPistol) { G_.position.set(-.03, .5, .5); G_.rotation.set(0, Math.PI, 0); }
      else { G_.position.set(-.09, .46, .37); G_.rotation.set(0, Math.PI, 0); }
      ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() };
    } else if (isPistol) { // drawn, low ready
      G_.position.set(-.05, .2, .36); G_.rotation.set(-.7, Math.PI, 0); ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() };
    } else { // rifle carried at low ready across the chest
      G_.position.set(-.04, .24, .3 - k * .05); G_.rotation.set(-.62, Math.PI + .38, 0);
      ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() };
    }
  }
  // ----- arms -----
  const pose = a.pose, t = a.idleT;
  if (!ik || (ik && !ik.l && !a.aiming)) {
    if (pose === 'handsup') ik = { r: [-.24, .95, .1], l: [.24, .95, .1], up: true };
    else if (pose === 'cower') ik = { r: [-.08, .8, .1], l: [.08, .8, .1], up: true };
    else if (pose === 'type') ik = { r: [-.14 + Math.sin(t * 9) * .01, .18 + Math.max(0, Math.sin(t * 11)) * .015, .4], l: [.14 + Math.sin(t * 8) * .01, .18 + Math.max(0, Math.sin(t * 10 + 1)) * .015, .4] };
    else if (pose === 'work') ik = { r: [-.12 + Math.sin(t * 1.3) * .05, -.02 + Math.sin(t * 2.1) * .03, .42], l: [.15 + Math.sin(t * .9) * .03, -.03, .4 + Math.sin(t * 1.7) * .03] };
    else if (pose === 'talk') ik = { r: [-.22, .1 + Math.max(0, Math.sin(t * 2.2)) * .08, .28 + Math.sin(t * 1.4) * .04], l: null };
    else if (pose === 'cross') ik = { r: [.06, .28, .17], l: [-.06, .25, .18] };
  }
  if (ik) {
    const poleR = ik.up ? [-1, -.2, -.3] : [-.7, -.8, -.25], poleL = ik.up ? [1, -.2, -.3] : [.7, -.8, -.25];
    if (ik.r) armIK(m.armR, m.elbowR, ik.r[0], ik.r[1], ik.r[2], ...poleR); else naturalArm(m.armR, m.elbowR, -swing, -1);
    if (ik.l) armIK(m.armL, m.elbowL, ik.l[0], ik.l[1], ik.l[2], ...poleL); else naturalArm(m.armL, m.elbowL, swing, 1, sk);
  } else { naturalArm(m.armR, m.elbowR, swing * .9 * (1 - k), -1, sk); naturalArm(m.armL, m.elbowL, -swing * .9 * (1 - k), 1, sk); }
}
function naturalArm(sh, el, sw, side, sit) {
  sh.rotation.set(-sw - (sit || 0) * .5, 0, side * .07); el.rotation.set(-.18 - Math.max(0, -sw) * .5 - (sit || 0) * .9, 0, 0);
}
function deathPose(a, dt) {
  const m = a.m; a.deadT += dt; const t = Math.min(1, a.deadT * 2.6), e = t * t * (3 - 2 * t);
  if (a.fallDir == null) { a.fallDir = Math.random() < .6 ? -1 : 1; if (!a.bled) { a.bled = true; bloodPool(a.x - Math.sin(a.h) * a.fallDir * .8, a.z - Math.cos(a.h) * a.fallDir * .8, a.y); } }
  m.g.rotation.x = a.fallDir * e * Math.PI / 2 * .96; m.g.position.y = .12 * e;
  m.inner.position.y = 0; m.spine.rotation.set(-.1 * a.fallDir * e, 0, .1 * e); m.head.rotation.set(-.3 * a.fallDir * e, .5 * e, 0);
  m.armR.rotation.set(-.3 * e * a.fallDir, 0, -1.25 * e); m.armL.rotation.set(-.5 * e * a.fallDir, 0, 1.05 * e); m.elbowR.rotation.set(-.4 * e, 0, 0); m.elbowL.rotation.set(-.9 * e, 0, 0);
  m.legR.rotation.set(.1 * e, 0, -.15 * e); m.legL.rotation.set(-.2 * e, 0, .12 * e); m.kneeR.rotation.x = .25 * e; m.kneeL.rotation.x = .6 * e;
  if (m.gun && a.deadT < .1 && !(m.holster && !a.drawn)) { m.gun.position.set(-.35, .1, .25); m.gun.rotation.set(0, Math.PI / 2, Math.PI / 2); }
}

// ================= realistic avatars (Rocketbox) =================
function pickAvatar(lookName, fem, app) {
  if (app && app.avatar && (ASSETS.avatars[app.avatar] || (ASSETS.people && ASSETS.people[app.avatar]))) return app.avatar;
  if (VIDEO.scanPeople !== false && ASSETS.people && typeof PEOPLE_LOOKS !== 'undefined' && PEOPLE_LOOKS[lookName] && Math.random() < .5) { const pl = (PEOPLE_LOOKS[lookName][fem ? 1 : 0] || []).filter(n => ASSETS.people[n]); if (pl.length) return pick(pl); } // the re-rigged scanned people
  const pools = AVATAR_BY_LOOK[lookName] || AVATAR_BY_LOOK.civilian, pool = (pools[fem ? 1 : 0] || []).filter(n => ASSETS.avatars[n]);
  return pool.length ? pick(pool) : null;
}
function makeAvatar(name, look) {
  if (ASSETS.people && ASSETS.people[name] && typeof makePerson === 'function') { const m = makePerson(name, look); if (m) return m; name = PEOPLE_FEM.has(name) ? 'Female_Adult_01' : 'Male_Adult_05'; }
  const model = THREE.SkeletonUtils.clone(ASSETS.avatars[name].scene);
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; const inner = new THREE.Group(); g.add(inner); inner.add(model);
  const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const B = k => bones['Bip01_' + k] || bones['Bip01 ' + k] || null;
  const fem = /Female/.test(name), mixer = new THREE.AnimationMixer(model), acts = {};
  for (const [k, mc, fc] of [['idle', 'm_idle_neutral_01', 'f_idle_neutral_01'], ['walk', 'm_walk_neutral_01', 'f_walk_neutral_01'], ['run', 'm_run_neutral_01', 'f_run_neutral_01'], ['sit', 'm_sit_chair_breathe_01'], ['talk', 'm_gestic_talk_neutral_01'], ['crouch', 'm_crouch_idle']]) {
    const c = ASSETS.clips[fem && fc && ASSETS.clips[fc] ? fc : mc]; if (c) acts[k] = mixer.clipAction(c);
  }
  const spine = new THREE.Group(); spine.position.y = 1.03; g.add(spine);
  let gun = null, gunInfo = null;
  if (look.gun) {
    const id = look.gun === 'rifle' ? (look === LOOKS.police ? 'm4' : 'hk416') : look.gun === 'akm' ? 'akm' : 'g17';
    gunInfo = gunModel(id, true); gun = gunInfo.group; gun.rotation.order = 'YXZ'; gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); spine.add(gun);
  }
  return { g, inner, model, bones, mixer, acts, state: null, avatar: true, fem, name, spine, body: spine, B,
    head: B('Head'), neck: B('Neck'), pelvis: B('Pelvis'), armR: [B('R_UpperArm'), B('R_Forearm'), B('R_Hand')], armL: [B('L_UpperArm'), B('L_Forearm'), B('L_Hand')],
    gun, gunInfo, holster: !!look.holster, hs: 1 };
}
function setAvState(m, st, ts) {
  const A = m.acts[st] || m.acts.idle; if (!A) return;
  if (m.state !== st) { const prev = m.acts[m.state]; A.reset(); A.enabled = true; A.setEffectiveTimeScale(1); A.setEffectiveWeight(1); if (st === 'idle' || st === 'talk' || st === 'sit') A.time = Math.random() * A.getClip().duration; A.play(); if (prev && prev !== A) A.crossFadeFrom(prev, .3, false); m.state = st; }
  A.timeScale = ts || 1;
}
const _bq1 = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bq3 = new THREE.Quaternion(), _bv1 = new THREE.Vector3(), _bv2 = new THREE.Vector3(), _bv3 = new THREE.Vector3(), _bv4 = new THREE.Vector3();
function rotBoneWorld(b, qw) { if (!b || !b.parent) return; b.getWorldQuaternion(_bq1); _bq1.premultiply(qw); b.parent.getWorldQuaternion(_bq2); b.quaternion.copy(_bq2.invert().multiply(_bq1)); b.updateMatrixWorld(true); }
// CCD two-bone IK: rotate upper arm + forearm so the hand reaches t (world)
function ccdArm(chain, t, iters) {
  const [u, f, h] = chain; if (!u || !f || !h) return;
  for (let it = 0; it < (iters || 5); it++) for (const b of [f, u]) {
    h.getWorldPosition(_bv1); b.getWorldPosition(_bv2);
    _bv3.subVectors(_bv1, _bv2); _bv4.subVectors(t, _bv2); if (_bv3.lengthSq() < 1e-8 || _bv4.lengthSq() < 1e-8) continue;
    _bv3.normalize(); _bv4.normalize(); if (_bv3.dot(_bv4) > .99995) continue;
    _bq3.setFromUnitVectors(_bv3, _bv4); rotBoneWorld(b, _bq3);
  }
}
const _qy = new THREE.Quaternion(), _qx = new THREE.Quaternion(), _rgt = new THREE.Vector3();
function animateAvatar(a, dt) {
  if (!isFinite(a.x) || !isFinite(a.z) || !isFinite(a.y || 0)) { a.x = isFinite(a.lastX) ? a.lastX : 0; a.z = isFinite(a.lastZ) ? a.lastZ : 0; a.y = 0; if (!animateAvatar.warned) { animateAvatar.warned = true; console.warn('actor with a NaN position reset', a.name, a.role); } } /* one bad position must never reach the GPU: on bone uniforms it aborted the whole frame */
  const m = a.m;
  m.g.position.set(a.x, a.y || 0, a.z); m.g.rotation.y = a.h;
  if (a.alive && a.downed && a.crawling) { setAvState(m, 'crouch', 1.4); m.mixer.update(dt * .7); crawlPose(a); return; }
  if (a.alive && a.downed) { // collapsed on the floor, writhing
    m.g.rotation.order = 'XYZ';
    setAvState(m, 'crouch', 1.4); m.mixer.update(dt * .5); const t = Math.min(1, (a.downT || 0) * 2.2), e = t * t * (3 - 2 * t);
    m.g.rotation.x = a.fallDir * e * Math.PI / 2 * .82 + Math.sin(G.time * 2.3 + a.id) * .05 * e; m.g.rotation.z = Math.sin(G.time * 1.7 + a.id) * .06 * e; m.g.position.y = (a.y || 0) + .12 * e; return;
  }
  if (!a.alive && typeof ragdollStep === 'function' && m.B && ragdollStep(a, dt)) return; /* a real ragdoll when the rig has the bones for it */
  if (!a.alive) {
    if (!a.deadInit) { a.deadInit = true; a.deadT = 0; if (a.fallDir == null) a.fallDir = Math.random() < .6 ? -1 : 1; if (!a.bled) { a.bled = true; bloodPool(a.x - Math.sin(a.h) * a.fallDir * .8, a.z - Math.cos(a.h) * a.fallDir * .8, a.y); } if (m.gun && !(m.holster && !a.drawn)) { m.gun.position.set(-.35, -.95, .25); m.gun.rotation.set(0, Math.PI / 2, Math.PI / 2); } }
    a.deadT += dt; const t = Math.min(1, a.deadT * 2.4), e = t * t * (3 - 2 * t);
    if (a.deadT < .35) { setAvState(m, 'crouch', 1.4); m.mixer.update(dt); }
    m.g.rotation.x = a.fallDir * e * Math.PI / 2 * .95; m.g.position.y = (a.y || 0) + .1 * e;
    return;
  }
  a.idleT += dt;
  a.sitK = clamp(a.sitK + ((a.sit && a.moveSpd < .2) ? 3 : -4) * dt, 0, 1);
  const spd = a.extT > G.time ? a.extSpd : a.moveSpd; let st = 'idle', ts = 1; /* extSpd: set by things that move people outside the AI (shoppers, brawlers), so they walk instead of sliding */
  if (a.sitK > .5) st = 'sit'; else if (a.crouch > .5 || a.pose === 'cower') st = 'crouch';
  else if (spd > 2.7) { st = 'run'; ts = clamp(spd / 3.9, .6, 1.6); } else if (spd > .15) { st = 'walk'; ts = clamp(spd / 1.35, .5, 1.9); } else if (a.pose === 'talk') st = 'talk';
  setAvState(m, st, ts);
  { /* animation level of detail: people far away or behind you step their animation less often (catching up the time), which no one can see */
    const dx = a.x - camera.position.x, dz = a.z - camera.position.z, d2 = dx * dx + dz * dz; let every = 0;
    if (d2 > 900) { const e = camera.matrixWorld.elements, fwd = -(dx * e[8] + dz * e[10]); /* the camera's own facing, on foot or in a car */ every = fwd < -5 ? .2 : d2 > 3600 ? .1 : .05; }
    a.animAcc = (a.animAcc || 0) + dt; if (a.animAcc >= every) { m.mixer.update(a.animAcc); a.animAcc = 0; } }
  if (typeof woundPose === 'function') woundPose(a, dt);
  m.inner.position.y = st === 'sit' ? -.04 : 0;
  m.spine.position.y = st === 'crouch' ? .72 : st === 'sit' ? .62 : 1.03; m.spine.rotation.x = a.aiming ? .06 : 0;
  m.g.updateMatrixWorld(true);
  // ----- head look -----
  let hy = 0, hx = 0;
  if (a.lookAt) { const dx = a.lookAt[0] - a.x, dz = a.lookAt[1] - a.z; const rel = angWrap(Math.atan2(dx, dz) - a.h); if (Math.abs(rel) < 2.2) { hy = clamp(rel, -1.15, 1.15); hx = -Math.atan2((a.lookAt[2] || 1.6) - 1.62 * ckf(a) - (a.y || 0), Math.max(.5, Math.hypot(dx, dz))); } }
  if (a.aiming) { hy = 0; hx = .12; }
  a.headY += (hy - a.headY) * Math.min(1, dt * 6); a.headX += (clamp(hx, -.45, .5) - a.headX) * Math.min(1, dt * 6);
  if (Math.abs(a.headY) > .01 || Math.abs(a.headX) > .01) {
    _rgt.set(Math.cos(a.h), 0, -Math.sin(a.h));
    for (const [b, k] of [[m.neck, .45], [m.head, .55]]) { _qy.setFromAxisAngle(UPV, a.headY * k); _qx.setFromAxisAngle(_rgt, a.headX * k); _qy.multiply(_qx); rotBoneWorld(b, _qy); }
  }
  // ----- weapon placement (same layout as the procedural rig, in a chest-height frame) -----
  const G_ = m.gun, info = m.gunInfo, k = 0; let ik = null; const isPistol = info && info.kind === 'pistol';
  if (G_) {
    if (a.aiming && m.holster && !a.drawn) { a.drawT += dt; if (a.drawT > .3) a.drawn = true; }
    if (!a.aiming) { a.drawT = 0; if (m.holster && a.drawn && G.time - (a.lastAimT || 0) > 5) a.drawn = false; } else a.lastAimT = G.time;
    const holstered = m.holster && !a.drawn;
    G_.visible = !holstered;
    if (holstered) { if (a.aiming) ik = { r: [-HOLSTER[0], HOLSTER[1] + .05, HOLSTER[2]] }; }
    else if (a.aiming) { if (isPistol) { G_.position.set(-.03, .44, .48); G_.rotation.set(0, Math.PI, 0); } else { G_.position.set(-.08, .4, .36); G_.rotation.set(0, Math.PI, 0); } ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() }; }
    else if (isPistol) { G_.position.set(-.04, .3, .42); G_.rotation.set(-.55, Math.PI, 0); ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() }; }
    else { G_.position.set(-.08, .3, .34); G_.rotation.set(-.5, Math.PI + .12, 0); ik = { r: gunPoint(m, info.grip).toArray(), l: gunPoint(m, info.fore).toArray() }; }
  }
  const pose = a.pose, t = a.idleT;
  if (!ik || (!ik.l && !a.aiming)) {
    if (pose === 'handsup') ik = { r: [-.24, .92, .1], l: [.24, .92, .1] };
    else if (pose === 'cower') ik = { r: [-.08, .7, .12], l: [.08, .7, .12] };
    else if (pose === 'type' && st === 'sit') ik = { r: [-.15 + Math.sin(t * 9) * .01, .12 + Math.max(0, Math.sin(t * 11)) * .012, .42], l: [.15 + Math.sin(t * 8) * .01, .12 + Math.max(0, Math.sin(t * 10 + 1)) * .012, .42] };
    else if (pose === 'work' && st === 'idle') ik = { r: [-.13 + Math.sin(t * 1.3) * .05, -.04 + Math.sin(t * 2.1) * .03, .42], l: [.15 + Math.sin(t * .9) * .03, -.05, .4 + Math.sin(t * 1.7) * .03] };
  }
  if (ik && !(m.ownIK && G_ && G_.visible)) { /* with a gun in hand js/npcguns.js solves the arms */ m.spine.updateMatrixWorld(true); for (const [chain, tt] of [[m.armR, ik.r], [m.armL, ik.l]]) if (tt) ccdArm(chain, m.spine.localToWorld(_gv.set(tt[0], tt[1], tt[2]).clone()), 6); }
}

// ================= effects =================
const FX = { tracers: [], parts: [], flashes: [], holes: [], pools: [] };
function initFX() {
  for (let i = 0; i < 60; i++) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1], 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: .9 })); l.visible = false; l.frustumCulled = false; scene.add(l); FX.tracers.push({ l, t: 0 });
  }
  for (let i = 0; i < 120; i++) { const m = new THREE.Mesh(UNIT, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); FX.parts.push({ m, t: 0, vx: 0, vy: 0, vz: 0 }); }
  const fm = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .95 });
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), fm); m.visible = false; scene.add(m); FX.flashes.push({ m, t: 0 }); }
  // bullet holes: a dark punched core, a ragged crater rim, radial cracks and a light ring of crushed material
  const holeTex = v => ctex(128, 128, (x, w) => {
    x.clearRect(0, 0, w, w); const c = 64, R = 20 + v * 3;
    const dust = x.createRadialGradient(c, c, R * .5, c, c, R * 2.6); dust.addColorStop(0, 'rgba(225,218,205,.55)'); dust.addColorStop(1, 'rgba(225,218,205,0)'); x.fillStyle = dust; x.beginPath(); x.arc(c, c, R * 2.6, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(40,36,32,.55)'; x.lineWidth = 1.2; for (let i = 0; i < 7 + v * 2; i++) { const a = rand(0, TAU), l = rand(R * 1.3, R * 2.9); x.beginPath(); x.moveTo(c + Math.cos(a) * R * .8, c + Math.sin(a) * R * .8); let px = c + Math.cos(a) * R, py = c + Math.sin(a) * R; for (let k = 0; k < 4; k++) { px += Math.cos(a + rand(-.4, .4)) * l / 4; py += Math.sin(a + rand(-.4, .4)) * l / 4; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(95,88,80,.9)'; x.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, r = R * rand(.85, 1.25); i ? x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : x.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill();
    const core = x.createRadialGradient(c, c, 1, c, c, R * .75); core.addColorStop(0, 'rgba(5,4,4,1)'); core.addColorStop(.6, 'rgba(18,15,13,1)'); core.addColorStop(1, 'rgba(40,35,31,.9)'); x.fillStyle = core; x.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = R * rand(.5, .72); i ? x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r) : x.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill();
    x.fillStyle = 'rgba(30,26,22,.5)'; for (let i = 0; i < 30; i++) { const a = rand(0, TAU), r = rand(R, R * 2.2); x.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, rand(1, 2.5), rand(1, 2.5)); }
  });
  FX.holeMats = [0, 1, 2].map(v => new THREE.MeshStandardMaterial({ map: holeTex(v), transparent: true, depthWrite: false, alphaTest: .02, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 }));
  const hg = new THREE.PlaneGeometry(.16, .16);
  for (let i = 0; i < 120; i++) { const m = new THREE.Mesh(hg, FX.holeMats[i % 3]); m.visible = false; scene.add(m); FX.holes.push(m); }
  // blood: pooled (glossy, dark rim), wall spray (directional droplets) and small floor drips
  const poolTex = ctex(256, 256, (x, w) => {
    x.clearRect(0, 0, w, w); const c = 128;
    const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = r * (0.8 + 0.25 * Math.sin(a * 3 + cx) + rand(-.08, .08)); i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
    blob(c, c, 92, 'rgba(48,2,2,.96)'); for (let i = 0; i < 6; i++) blob(c + rand(-70, 70), c + rand(-70, 70), rand(18, 40), 'rgba(48,2,2,.96)');
    blob(c, c, 78, 'rgba(92,6,6,.97)'); for (let i = 0; i < 4; i++) blob(c + rand(-50, 50), c + rand(-50, 50), rand(12, 30), 'rgba(92,6,6,.95)');
    const hl = x.createRadialGradient(c - 20, c - 25, 2, c - 20, c - 25, 60); hl.addColorStop(0, 'rgba(160,30,30,.35)'); hl.addColorStop(1, 'rgba(160,30,30,0)'); x.fillStyle = hl; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 26; i++) { const a = rand(0, TAU), r = rand(95, 122); x.fillStyle = 'rgba(70,3,3,.9)'; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, rand(1.5, 5), 0, TAU); x.fill(); }
  });
  FX.poolMat = new THREE.MeshStandardMaterial({ map: poolTex, transparent: true, depthWrite: false, roughness: .08, metalness: .15, polygonOffset: true, polygonOffsetFactor: -3 });
  const sprayTex = v => ctex(256, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { const t = Math.pow(Math.random(), 1.6), px = 30 + t * 210, py = 64 + rand(-1, 1) * (8 + t * 46), r = (1 - t) * rand(3, 11) + rand(.6, 2); x.fillStyle = `rgba(${70 + Math.random() * 40 | 0},3,3,${.75 + Math.random() * .25})`; x.beginPath(); x.ellipse(px, py, r * (1 + t * 1.8), r, 0, 0, TAU); x.fill(); }
    for (let i = 0; i < 4 + v; i++) { const px = rand(40, 160), py = rand(50, 78); x.fillStyle = 'rgba(80,4,4,.85)'; x.fillRect(px, py, rand(1.5, 3), rand(14, 50)); } // runs
  });
  FX.sprayMats = [0, 1].map(v => new THREE.MeshStandardMaterial({ map: sprayTex(v), transparent: true, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -2 }));
  const dripTex = ctex(64, 64, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(85,4,4,.92)'; x.beginPath(); x.arc(32 + rand(-14, 14), 32 + rand(-14, 14), rand(3, 9), 0, TAU); x.fill(); } });
  FX.dripMat = new THREE.MeshStandardMaterial({ map: dripTex, transparent: true, depthWrite: false, roughness: .2, polygonOffset: true, polygonOffsetFactor: -2 });
  FX.splats = []; const sg = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < 240; i++) { const m = new THREE.Mesh(sg, FX.dripMat); m.visible = false; scene.add(m); FX.splats.push(m); }
  FX.flashLight = new THREE.PointLight(0xffc070, 0, 7, 2); scene.add(FX.flashLight);
  initBloodFX();
}
// ---------- blood: a fine mist cloud at the wound, plus droplets that fly ballistically and splat where they land ----------
function initBloodFX() {
  const mistT = ctex(64, 64, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < 9; i++) { const cx = 32 + rand(-9, 9), cy = 32 + rand(-9, 9), r = rand(10, 22); const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(120,8,8,.55)'); g.addColorStop(.6, 'rgba(95,5,5,.25)'); g.addColorStop(1, 'rgba(80,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); } });
  const dropT = ctex(32, 32, (x, w) => { x.clearRect(0, 0, w, w); const g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(110,6,6,1)'); g.addColorStop(.55, 'rgba(85,3,3,.95)'); g.addColorStop(1, 'rgba(60,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  FX.mist = []; FX.drops = []; FX.mistI = 0; FX.dropI = 0;
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); FX.mist.push({ s, t: 0, life: .4, vx: 0, vy: 0, vz: 0, r0: .1, r1: .5 }); }
  const dm = new THREE.SpriteMaterial({ map: dropT, transparent: true, depthWrite: false });
  for (let i = 0; i < 160; i++) { const s = new THREE.Sprite(dm); s.visible = false; scene.add(s); FX.drops.push({ s, vx: 0, vy: 0, vz: 0, t: 0 }); }
}
// a hit at (x,y,z) travelling along (dx,dy,dz); power ~1 for handguns, ~1.8 for rifles, more for head shots
function bloodBurst(x, y, z, dx, dy, dz, power, gy) {
  power = power || 1; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
  // mist: a little back toward the shooter (entry) and a bigger cloud out the far side (exit)
  const nm = Math.max(1, Math.round((2 + power * 2) * [.34, .6, 1][VIDEO.particles]));
  for (let i = 0; i < nm; i++) { const M = FX.mist[FX.mistI++ % FX.mist.length], exit = i >= 1, sp = exit ? rand(.8, 2.2) * power : rand(.2, .6);
    M.s.position.set(x + dx * (exit ? .12 : -.05), y, z + dz * (exit ? .12 : -.05)); M.vx = (exit ? dx : -dx) * sp + rand(-.3, .3); M.vy = (exit ? dy : -dy) * sp + rand(-.1, .35); M.vz = (exit ? dz : -dz) * sp + rand(-.3, .3);
    M.t = 0; M.life = rand(.3, .55) * (exit ? 1.2 : .8); M.r0 = .06 + power * .04; M.r1 = (exit ? .45 : .22) * (.7 + power * .4); M.s.material.rotation = rand(0, TAU); M.s.visible = true; }
  // droplets
  const nd = Math.round(8 + power * 10);
  for (let i = 0; i < nd; i++) { const D = FX.drops[FX.dropI++ % FX.drops.length], sp = rand(1.5, 5.5) * Math.sqrt(power);
    D.s.position.set(x + dx * .1, y, z + dz * .1); D.vx = dx * sp + rand(-1.2, 1.2); D.vy = dy * sp + rand(-.6, 1.6); D.vz = dz * sp + rand(-1.2, 1.2);
    const r = rand(.012, .035) * (Math.random() < .15 ? 2 : 1); D.s.scale.set(r, r, 1); D.t = 0; D.gy = gy || 0; D.s.visible = true; }
}
function updateBloodFX(dt) {
  if (!FX.mist) return;
  for (const M of FX.mist) if (M.s.visible) { M.t += dt; const u = M.t / M.life; if (u >= 1) { M.s.visible = false; continue; }
    M.s.position.x += M.vx * dt; M.s.position.y += M.vy * dt; M.s.position.z += M.vz * dt; M.vx *= .9; M.vy = M.vy * .9 - .6 * dt; M.vz *= .9;
    const r = M.r0 + (M.r1 - M.r0) * (1 - (1 - u) * (1 - u)); M.s.scale.set(r, r, 1); M.s.material.opacity = (1 - u) * (u < .15 ? u / .15 : 1) * .9; }
  for (const D of FX.drops) if (D.s.visible) { D.t += dt; D.vy -= 9.8 * dt; const p = D.s.position, nx = p.x + D.vx * dt, ny = p.y + D.vy * dt, nz = p.z + D.vz * dt;
    const fy = floorY(nx, nz, Math.max(D.gy, ny)) ;
    if (ny <= fy + .005) { D.s.visible = false; if (Math.random() < .6) bloodSplat(nx, fy + .004, nz, 0, 1, 0, D.s.scale.x * rand(2.5, 5), 'drip'); continue; }
    if (D.t > .05 && Math.random() < .5) { const r = raycast(p.x, p.y, p.z, D.vx, D.vy, D.vz, Math.hypot(D.vx, D.vy, D.vz) * dt + .02); if (r.box && !r.box.glass) { const hx = p.x + D.vx * dt * .9, hy = p.y + D.vy * dt * .9, hz = p.z + D.vz * dt * .9, n = boxNormal(r.box, hx, hy, hz); D.s.visible = false; bloodSplat(hx, hy, hz, n[0], n[1], n[2], D.s.scale.x * rand(2, 4), 'drip'); continue; } }
    p.set(nx, ny, nz); if (D.t > 3) D.s.visible = false; }
}
let _hi = 0;
function bulletHole(x, y, z, nx, ny, nz, big) {
  const m = FX.holes[_hi++ % FX.holes.length]; m.position.set(x + nx * .006, y + ny * .006, z + nz * .006);
  m.lookAt(x + nx, y + ny, z + nz); m.rotateZ(rand(0, TAU)); const s = rand(.45, .75) * (big ? 1.5 : 1); m.scale.set(s, s, 1); m.visible = true;
}
let _si = 0;
// blood on a surface: kind 'spray' (wall, directional) or 'drip' (floor)
function bloodSplat(x, y, z, nx, ny, nz, size, kind, dirX, dirZ) {
  const m = FX.splats[_si++ % FX.splats.length]; m.material = kind === 'spray' ? pick(FX.sprayMats) : FX.dripMat;
  m.position.set(x + nx * .008, y + ny * .008, z + nz * .008); m.lookAt(x + nx, y + ny, z + nz);
  if (kind === 'spray') { m.rotateZ(dirX != null ? Math.atan2(-1, dirX * .3) + rand(-.5, .5) : rand(0, TAU)); m.scale.set(size * 1.6, size * .8, 1); } else { m.rotateZ(rand(0, TAU)); m.scale.set(size, size, 1); }
  m.visible = true;
}
function bloodPool(x, z, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), FX.poolMat); m.rotation.x = -Math.PI / 2; m.rotation.z = rand(0, TAU); m.position.set(x, (y || 0) + .012, z); m.scale.set(.1, .1, 1); scene.add(m);
  FX.pools.push({ m, t: 0, max: rand(1.1, 1.6) }); if (FX.pools.length > 40) { const o = FX.pools.shift(); scene.remove(o.m); }
}
function boxNormal(b, x, y, z) {
  const d = [[x - b.x0, -1, 0, 0], [b.x1 - x, 1, 0, 0], [y - b.y0, 0, -1, 0], [b.y1 - y, 0, 1, 0], [z - b.z0, 0, 0, -1], [b.z1 - z, 0, 0, 1]];
  let best = d[0]; for (const e of d) if (Math.abs(e[0]) < Math.abs(best[0])) best = e; return [best[1], best[2], best[3]];
}
let _ti = 0, _pi = 0, _fi = 0;
function tracer(x0, y0, z0, x1, y1, z1, col) {
  const T = FX.tracers[_ti++ % FX.tracers.length]; const p = T.l.geometry.attributes.position;
  p.setXYZ(0, x0, y0, z0); p.setXYZ(1, x1, y1, z1); p.needsUpdate = true; T.l.material.color.setHex(col || 0xffe9a0); T.l.visible = true; T.t = .07;
}
function puff(x, y, z, col, n, spd) {
  n = VIDEO.particles >= 2 ? n : VIDEO.particles === 1 ? Math.ceil(n / 2) : Math.min(n, 1); // Particles: All / Decreased / Minimal
  for (let i = 0; i < n; i++) { const P = FX.parts[_pi++ % FX.parts.length]; P.m.position.set(x, y, z); P.m.material.color.setHex(col); const s = rand(.03, .07); P.m.scale.set(s, s, s); P.m.visible = true; P.t = rand(.25, .5); P.vx = rand(-1, 1) * (spd || 2); P.vy = rand(0, 1.5) * (spd || 2); P.vz = rand(-1, 1) * (spd || 2); }
}
function muzzle(x, y, z) { const F = FX.flashes[_fi++ % FX.flashes.length]; F.m.position.set(x, y, z); F.m.visible = true; F.t = .05; F.m.rotation.set(rand(0, 3), rand(0, 3), 0); const s = rand(.6, 1.1); F.m.scale.set(s, s, s * 1.6); if (camera && dist2(x, z, camera.position.x, camera.position.z) < 40) { FX.flashLight.position.set(x, y, z); FX.flashLight.intensity = 2.2; FX.flashT = .05; } }
// ---------- smoke + vehicle crash deformation ----------
let _smi = 0;
function smokePuff(x, y, z, dark) {
  if (VIDEO.particles === 0 && Math.random() < .6) return;
  if (!FX.smoke) { FX.smoke = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0x777777, transparent: true, opacity: .5, depthWrite: false, roughness: 1 })); m.visible = false; scene.add(m); FX.smoke.push({ m, t: 0 }); } }
  const S = FX.smoke[_smi++ % FX.smoke.length]; S.m.position.set(x + rand(-.2, .2), y, z + rand(-.2, .2)); S.t = 0; S.m.visible = true; S.m.material.color.setHex(dark ? 0x2a2a2a : 0x9a9a9a); S.dark = dark;
}
function deformCar(V, dx, dz, k, hy) {
  /* a dent: vertices near the impact point pushed in by an amount that depends only on POSITION (so triangles that share a
     corner move together and the skin never tears), capped so repeated hits crumple instead of spiking; normals bend with it */
  const now = performance.now(); if (V.defT && now - V.defT < 350 && k < 12 && hy == null) return; if (hy == null) V.defT = now;
  if (!V.deform) { V.deform = true; V.g.traverse(o => { if (o.isMesh && o.parent === V.g && o.position.lengthSq() < 1e-6 && Math.abs(o.rotation.y) < 1e-6 && o.geometry && o.geometry.attributes.position && !o.userData.glass) { o.geometry = o.geometry.clone(); o.userData.dg = true; o.userData.acc = new Float32Array(o.geometry.attributes.position.count); } }); }
  const c = Math.cos(V.h), sn = Math.sin(V.h), lx = dx * c - dz * sn, lz = dx * sn + dz * c, L = Math.hypot(lx, lz) || 1;
  const ux = lx / L, uz = lz / L, t = Math.min((V.w / 2) / Math.max(1e-3, Math.abs(ux)), (V.l / 2) / Math.max(1e-3, Math.abs(uz)));
  const B = hy != null ? CARHIT.at : null; /* a bullet: exactly where it went in */ const px = B ? B.x : ux * t, pz = B ? B.z : uz * t, py = hy != null ? hy : .7, depth = Math.min(.6, .02 + k * .03), R = hy != null ? .35 + k * .045 : 1 + Math.min(1.4, k * .055);
  V.g.traverse(o => {
    if (!o.userData || !o.userData.dg) return; const pa = o.geometry.attributes.position, A = pa.array, N = o.geometry.attributes.normal, NA = N && N.array, acc = o.userData.acc;
    for (let i = 0; i < pa.count; i++) {
      const vx = A[i * 3], vy = A[i * 3 + 1], vz = A[i * 3 + 2], d = Math.hypot(vx - px, (vy - py) * .8, vz - pz); if (d > R) continue;
      const ripple = .85 + .15 * Math.sin(vx * 9.1 + vy * 7.3 + vz * 5.7); /* the same for every copy of a shared corner */
      let f = (1 - d / R) ** 2 * ripple * depth; f = Math.min(f, Math.max(0, .6 - acc[i])); if (f <= 0) continue; acc[i] += f;
      if (B) { A[i * 3] += B.dx * f; A[i * 3 + 1] += B.dy * f; A[i * 3 + 2] += B.dz * f; } else { A[i * 3] -= ux * f; A[i * 3 + 2] -= uz * f; A[i * 3 + 1] -= f * .25; }
      if (NA) { const w = Math.min(.6, f * 2.5), ax = NA[i * 3] + ux * w * Math.sign(vx - px || 1), ay = NA[i * 3 + 1], az = NA[i * 3 + 2] + uz * w * Math.sign(vz - pz || 1), l = Math.hypot(ax, ay, az) || 1; NA[i * 3] = ax / l; NA[i * 3 + 1] = ay / l; NA[i * 3 + 2] = az / l; }
    }
    pa.needsUpdate = true; if (N) N.needsUpdate = true; o.geometry.computeBoundingSphere();
  });
  if (hy == null && k > 10) crumpleCar(V, ux, uz, k);
  V.dmg = (V.dmg || 0) + k;
  if (hy == null && k > 9) carGlass(V, k > 16 ? 2 : 1, px * .6, pz * .6); /* a hard hit cracks, then bursts, the glass on that side */
  if (V.dmg > 14) for (const w of V.wheels) if (Math.random() < .3) w.rotation.z = rand(-.12, .12);
}
/* a hard crash: the whole end of the car folds up (bonnet buckles, wings crush back, bumper pushed in), not just one dent.
   Movement depends only on each vertex's position, so the skin never tears; capped per car so it can't fold inside out. */
function crumpleCar(V, ux, uz, k) {
  const now = performance.now(), lng = Math.abs(uz) >= Math.abs(ux), sg = Math.sign(lng ? uz : ux) || 1, half = (lng ? V.l : V.w) / 2;
  let want = Math.min(lng ? .3 * V.l : .32 * V.w, (k - 9) * (lng ? .045 : .03)); const key = lng ? (sg > 0 ? 'cf' : 'cr') : (sg > 0 ? 'cl' : 'cR');
  V.crush = V.crush || {}; if (V.crushT && now - V.crushT < 400 && V.crushK === key) want = Math.max(0, want - (V.crushLast || 0)); /* the same crash reported twice */ else V.crushLast = 0;
  const cap = lng ? .3 * V.l : .32 * V.w, have = V.crush[key] || 0, c = Math.min(want, cap - have); if (c < .02) return;
  V.crush[key] = have + c; V.crushT = now; V.crushK = key; V.crushLast = (V.crushLast || 0) + c;
  const zone = Math.min(half * .9, .6 + (have + c) * 2.4), zc = half - zone; /* how far back the folding reaches */
  V.g.traverse(o => {
    if (!o.userData || !o.userData.dg) return; const pa = o.geometry.attributes.position, A = pa.array, N = o.geometry.attributes.normal, NA = N && N.array;
    for (let i = 0; i < pa.count; i++) {
      const vx = A[i * 3], vy = A[i * 3 + 1], vz = A[i * 3 + 2], s_ = (lng ? vz : vx) * sg; if (s_ <= zc) continue;
      const fr = Math.min(1, (s_ - zc) / zone), push = c * fr ** 1.4, h1 = Math.sin(vx * 5.3 + vz * 3.1 + vy * 2.2), h2 = Math.sin(vx * 2.7 - vz * 6.1 + vy * 4.4);
      if (lng) { A[i * 3 + 2] -= sg * push; A[i * 3] -= Math.sign(vx) * push * .12 * fr; } else { A[i * 3] -= sg * push; A[i * 3 + 2] -= Math.sign(vz) * push * .08 * fr; }
      A[i * 3 + 1] += (vy > .75 ? Math.sin(fr * Math.PI) * c * .32 * (.6 + .4 * h1) : -push * .08) + h2 * c * .05 * fr; /* the bonnet buckles up, the bumper sags */
      if (NA) { const w = Math.min(.7, c * 1.4 * fr), ax = NA[i * 3] + h1 * w, ay = NA[i * 3 + 1] + h2 * w * .6, az = NA[i * 3 + 2] + h2 * w, l = Math.hypot(ax, ay, az) || 1; NA[i * 3] = ax / l; NA[i * 3 + 1] = ay / l; NA[i * 3 + 2] = az / l; } /* creased metal catches the light */
    }
    pa.needsUpdate = true; if (N) N.needsUpdate = true; o.geometry.computeBoundingSphere();
  });
  /* glass in the folded part bursts (it can't bend with the metal) */
  if (V.crush[key] > .25) { let hit = false; V.g.traverse(o => { if (o.isMesh && o.userData.gc && o.visible && (lng ? o.userData.gc.z : o.userData.gc.x) * sg > zc - .2) { o.visible = false; o.userData.lv = 2; hit = true; } }); if (hit) { V.glassLv = 2; V.glassHits = (V.glassHits || 0) + 1; for (let i = 0; i < 10; i++) puff(V.x + rand(-1, 1), 1.2, V.z + rand(-1, 1), 0xcfe6f2, 1, 3.5); } }
  /* lamps and grille on that end smash; a front wheel knocked out of line */
  /* loose parts (wheels, plates, lamps, mirrors) on that end move back with the metal, as if attached to it */
  const pushAt = q => { const s_ = (lng ? q.z : q.x) * sg; if (s_ <= zc) return 0; return c * Math.min(1, (s_ - zc) / zone) ** 1.4; };
  for (const o of V.g.children) { if (o.userData && (o.userData.dg || o.userData.gc)) continue; if (o === (V.driver && V.driver.m && V.driver.m.g)) continue; const d = pushAt(o.position); if (d <= 0) continue; if (lng) o.position.z -= sg * d; else o.position.x -= sg * d; }
  if (lng && c > .15 && V.wheels) for (const w of V.wheels) if (Math.sign(w.position.z) === sg && Math.random() < .6) w.rotation.y = rand(-.25, .25); /* knocked out of line */
}
/* car glass: first a crack (a spider-web texture), then it bursts into pieces */
let _crackTex = null;
function crackTex() { return _crackTex || (_crackTex = ctex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(210,225,235,.18)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(245,250,255,.85)'; x.lineWidth = 1.2;
  for (let c = 0; c < 4; c++) { const cx = rand(40, 216), cy = rand(40, 216); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rand(-.2, .2); let px = cx, py = cy; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += Math.cos(a + rand(-.4, .4)) * rand(8, 22); py += Math.sin(a + rand(-.4, .4)) * rand(8, 22); x.lineTo(px, py); } x.stroke(); }
    for (let r = 10; r < 70; r += rand(10, 18)) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.globalAlpha = .45; x.stroke(); x.globalAlpha = 1; } } })); }
function isGlassMat(m) { if (!m) return false; const o = (m.userData && m.userData.liteOf) || m; return o === KM.tint || m.userData.glass || /glass|window|windshield|tint/i.test(o.name || '') || (o.transparent && (o.opacity || 1) < .9); }
function carGlass(V, level, lx, lz) {
  /* with a hit point (car-local x across, z along): only the pane nearest it; otherwise every pane */
  let panes = []; V.g.traverse(o => { if (o.isMesh && o.userData.gc) panes.push(o); });
  if (lx != null && panes.length) { let best = null, bd = 1e9; for (const o of panes) { const c = o.userData.gc, d = Math.hypot(c.x - lx, c.z - lz); if (d < bd) { bd = d; best = o; } } panes = [best]; }
  else if (!panes.length) { const cur = V.glassLv || 0; if (level <= cur) return; }
  let changed = false;
  const apply = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!isGlassMat(m) && !o.userData.glass) return; const lv = o.userData.lv || 0; if (level <= lv) return; o.userData.lv = level; changed = true; o.userData.glass = true;
    if (level === 1) { const c = m.clone(); c.userData = Object.assign({}, m.userData, { glass: true, cloned: true }); c.map = crackTex(); c.transparent = true; c.opacity = Math.max(.55, m.opacity || .6); c.color = new THREE.Color(.9, .93, .96); c.needsUpdate = true; o.material = c; }
    else { o.visible = false; } };
  if (panes.length) panes.forEach(apply); else V.g.traverse(o => { if (o.isMesh) apply(o); });
  if (!changed) return; V.glassLv = Math.max(V.glassLv || 0, level); V.glassHits = (V.glassHits || 0) + 1;
  const hx = V.x, hz = V.z; AU.tone(level === 2 ? 2600 : 3200, level === 2 ? .35 : .12, 'triangle', level === 2 ? .18 : .1); if (level === 2) AU.tone(1900, .25, 'square', .06, .04);
  if (level === 2) for (let i = 0; i < 14; i++) puff(hx + rand(-1, 1), 1.3, hz + rand(-1, 1), 0xcfe6f2, 1, 3.5);
}
/* a round hits a car: glass cracks then shatters; metal takes a small dent, sparks and rings */
const CARHIT = { o: null, d: null, at: null };
function carShot(V, hx, hy, hz) {
  if (CARHIT.d && typeof carBullet === 'function' && carBullet(V, CARHIT.o, CARHIT.d)) return;
  const hh = vehHeight(V), dx = hx - V.x, dz = hz - V.z, lx = dx * Math.cos(V.h) - dz * Math.sin(V.h), lz = dx * Math.sin(V.h) + dz * Math.cos(V.h); if (hy > hh * .64 && Math.abs(lz) < (V.l || 4.6) * .33) { carGlass(V, 2, lx, lz); return; } /* the greenhouse: that window shatters */
  const wx = hx - V.x, wz = hz - V.z; deformCar(V, wx, wz, 2.2, hy); AU.tone(rand(1500, 2400), .05, 'square', .05); puff(hx, hy, hz, 0xffd27a, 2, 3);
}
function updateFX(dt) {
  if (FX.smoke) for (const S of FX.smoke) if (S.m.visible) { S.t += dt; const u = S.t / 2.2; S.m.position.y += dt * (S.dark ? 1.6 : 1.1); S.m.position.x += dt * .4; const r = .25 + u * 1.4; S.m.scale.setScalar(r); S.m.material.opacity = .55 * (1 - u); if (u >= 1) S.m.visible = false; }
  for (const T of FX.tracers) if (T.l.visible) { T.t -= dt; if (T.t <= 0) T.l.visible = false; }
  for (const P of FX.parts) if (P.m.visible) { P.t -= dt; P.vy -= 9 * dt; P.m.position.x += P.vx * dt; P.m.position.y += P.vy * dt; P.m.position.z += P.vz * dt; if (P.t <= 0) P.m.visible = false; }
  for (const F of FX.flashes) if (F.m.visible) { F.t -= dt; if (F.t <= 0) F.m.visible = false; }
  if (FX.flashT > 0) { FX.flashT -= dt; if (FX.flashT <= 0) FX.flashLight.intensity = 0; }
  for (const p of FX.pools) if (p.t < 1) { p.t = Math.min(1, p.t + dt * .12); const s = p.max * Math.sqrt(p.t); p.m.scale.set(s, s, 1); }
  updateBloodFX(dt);
}

// ================= vehicles =================
const VEH = [];
function makeVehicle(type, color) {
  const g = new THREE.Group(); const wheels = [], bar = [], tires = [];
  const spec = vehicleParts(type), S = spec.S, w = S.w, l = S.l;
  const pc = color != null ? color : { suv: 0x0d0e10, police: 0x111316, interceptor: 0x24272c, sedan: 0x8a8d91, van: 0xe8e8e8, swat: 0x1a2030 }[type];
  const paint = new THREE.MeshStandardMaterial({ color: lin(pc), vertexColors: true, roughness: .24, metalness: .5 });
  for (const ch in spec.geos) { const m = new THREE.Mesh(spec.geos[ch], ch === 'paint' ? paint : KM[ch]); m.castShadow = true; g.add(m); }
  const belt = S.cab[0][1], base = S.prof[0][1];
  if (type === 'police') { // black & white with door decals
    const white = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .25, metalness: .4 });
    const dec = labelTex.POLICEDOOR || (labelTex.POLICEDOOR = new THREE.MeshStandardMaterial({ map: signTex('POLICE', '#f2f2f2', '#14243f', 512, 128), roughness: .3 }));
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.02, belt - base - .08, 2.3), white); p.position.set(s * (w / 2 + .012), (belt + base) / 2, -.1); g.add(p);
      const t = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .32), dec); t.position.set(s * (w / 2 + .024), (belt + base) / 2 + .02, -.1); t.rotation.y = s * Math.PI / 2; g.add(t); }
  }
  if (type === 'swat') { // armoured tactical truck: body armour panels, push bumper, roof hatch, steps, gun ports, SWAT livery
    const dk = 0x121418, roofY = Math.max(...S.cab.map(p => p[1]));
    const lt = labelTex.SWATSIDE || (labelTex.SWATSIDE = new THREE.MeshStandardMaterial({ map: signTex('SWAT', '#1a2030', '#f2f2f2', 512, 140, 'POLICE · TACTICAL'), roughness: .4 }));
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .66), lt); t.position.set(s * (w / 2 + .012), 1.05, -.6); t.rotation.y = s * Math.PI / 2; g.add(t);
      part(g, .14, .08, 2.6, s * (w / 2 + .06), .62, -.5, dk); for (const z of [-1.4, -.2, 1.0]) part(g, .04, .07, .07, s * (w / 2 + .01), 1.9, z, 0x050505); }
    part(g, w * .92, .5, .3, 0, .75, l / 2 + .2, dk); for (let i = 0; i < 5; i++) part(g, .08, .45, .08, -w * .36 + i * w * .18, .9, l / 2 + .36, dk);
    const hz = new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .35, 16), cm(dk)); hz.position.set(0, roofY + .2, -1.2); g.add(hz);
    part(g, .9, .5, .06, 0, roofY + .55, -.75, dk); part(g, .3, .4, .5, w / 2 - .3, roofY + .2, .6, 0x2a2d30);
    const rt = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .5), lt); rt.position.set(0, 1.2, -l / 2 - .02); rt.rotation.y = Math.PI; g.add(rt);
  }
  const nBody = g.children.length;
  if (type === 'police' || type === 'interceptor' || type === 'swat') {
    const roofY = Math.max(...S.cab.map(p => p[1])) + .05, bz = (S.cab[1][0] + S.cab[2][0]) / 2 + .1;
    part(g, w * .82, .09, .28, 0, roofY + .045, bz, 0x111214);
    const r = part(g, w * .38, .1, .26, -w * .2, roofY + .12, bz, MAT.redglow), b = part(g, w * .38, .1, .26, w * .2, roofY + .12, bz, MAT.blueglow); bar.push(r, b);
    const rd = part(g, w * .38, .1, .26, -w * .2, roofY + .12, bz, 0x4a1010), bd = part(g, w * .38, .1, .26, w * .2, roofY + .12, bz, 0x10204a); rd.scale.multiplyScalar(.98); bd.scale.multiplyScalar(.98);
    if (type !== 'swat') part(g, w * .7, .16, .12, 0, base + .2, l / 2 + .14, 0x0c0c0c).userData.pushBar = true; // push bar (the built-in car only)
    for (let i = nBody; i < g.children.length; i++) g.children[i].userData.barPart = true;
  }
  const wg = wheelGeos(), wr = S.wr;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wh = new THREE.Group(); const inner = new THREE.Group(); wh.add(inner);
    for (const ch in wg) { const m = new THREE.Mesh(wg[ch], KM[ch]); m.castShadow = true; inner.add(m); }
    if (sx < 0) inner.rotation.y = Math.PI;
    wh.scale.setScalar(wr); wh.position.set(sx * (w / 2 - .14), wr, sz * spec.wb); g.add(wh); wheels.push(wh);
    tires.push({ lx: sx * (w / 2 - .14), lz: sz * spec.wb, r: wr + .08, m: wh });
  }
  scene.add(g);
  const V = { type, g, wheels, bar, tires, w, l, x: 0, z: 0, h: 0, v: 0, s: 0, alive: true, slowed: false, wheelRot: 0 };
  if (typeof attachVehicleModel === 'function' && ASSETS.veh) attachVehicleModel(V, type, pc, g.children.filter(o => !o.userData.barPart));
  if (V.model) for (const o of g.children) if (o.userData.pushBar) { o.visible = false; o.userData.hi = false; o.userData.keepHidden = true; } /* it was sized for the built-in car; on a real model it hung off the bumper like a kerb */
  return V;
}
function placeVehicle(V) { V.g.position.set(V.x, V.y || 0, V.z); if (V.pitch || V.g.rotation.x) { V.g.rotation.order = 'YXZ'; V.g.rotation.set(-(V.pitch || 0), V.h, 0); } else V.g.rotation.y = V.h; }
/* height of the road under a car (the floor system: ground, highway deck, ramps), with a little gravity off edges */
function vehHeightAt(V, dt) { const y = V.y || 0, f = floorY(V.x, V.z, y); if (f < y - .05) { V.vy = (V.vy || 0) - 9.8 * dt; V.y = Math.max(f, y + V.vy * dt); } else { V.y = f; V.vy = 0; }
  const fx = Math.sin(V.h), fz = Math.cos(V.h), L = (V.l || 4.6) / 2, a = floorY(V.x + fx * L, V.z + fz * L, V.y), b = floorY(V.x - fx * L, V.z - fz * L, V.y); V.pitch = Math.abs(a - b) < 3 ? Math.atan2(a - b, 2 * L) : 0; }
function spinWheels(V, dt) { V.wheelRot += V.v * dt / .38; for (const w of V.wheels) w.rotation.x = V.wheelRot; }
let _flashT = 0;
function flashBars(dt) { _flashT += dt; const on = Math.floor(_flashT * 6) % 2 === 0; for (const V of VEH) if (V.bar.length) { V.bar[0].visible = !!V.lightsOn && on; V.bar[1].visible = !!V.lightsOn && !on; } }
function tireWorld(V, t) { const c = Math.cos(V.h), s = Math.sin(V.h); return { x: V.x + t.lx * c + t.lz * s, y: t.r - .05, z: V.z - t.lx * s + t.lz * c }; }

// offset a rectilinear polyline to the right-hand lane
function laneOffset(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const hx = dx / L, hz = dz / L; return [-hz, hx]; };
    // right of heading (hx,hz) with forward=(sin h, cos h): right = (-cos h, sin h) = (-hz, hx)
    let n;
    if (i === 0) n = nrm(pts[0], pts[1]); else if (i === pts.length - 1) n = nrm(pts[i - 1], pts[i]);
    else { const n1 = nrm(pts[i - 1], pts[i]), n2 = nrm(pts[i], pts[i + 1]); const dd = 1 + n1[0] * n2[0] + n1[1] * n2[1]; n = [(n1[0] + n2[0]) / dd, (n1[1] + n2[1]) / dd]; }
    out.push([pts[i][0] + n[0] * d, pts[i][1] + n[1] * d]);
  }
  return out;
}
// getaway route through the city
const MAIN_ROUTE = laneOffset([[0, 45], [225, 45], [225, 225], [-225, 225], [-225, -135], [135, -135], [135, -225], [140, -225]], 3.2)
  .concat([[151, -234.6], [174, -235.4], [180, -242], [180, -300], [180, -319], [60, -319], [-200, -319]]);
const SUV_SPOTS = [[-3, 31.4, Math.PI / 2], [-12, 31.4, Math.PI / 2], [12, 31.4, -Math.PI / 2]];
function suvRoute(i) {
  const sp = SUV_SPOTS[i]; const lead = i === 2 ? [[sp[0], sp[1]], [4, 31.8], [2.5, 37], [6, 41.8]] : [[sp[0], sp[1]], [sp[0] + 4, sp[1]], [2.5, 33], [2.5, 37], [6, 41.8]];
  return new Path(lead.concat(MAIN_ROUTE.slice(1)), 12);
}
function arrivalPath(i) {
  const sp = SUV_SPOTS[i];
  return new Path([[-120, 41.8], [-8, 41.8], [-2, 38], i === 2 ? [6, 32] : [-2, 34], [sp[0] + (i === 2 ? -1 : 1) * 0, sp[1]]], 8);
}

// ================= police helicopter =================
function makeHeli() {
  const g = new THREE.Group(), K = new Kit(), body = 0x1d2a44, wht = 0xeeeeea;
  K.add('paint', gSph(18), body, 0, 0, .3, 0, 0, 0, 1.25, 1.1, 2.3);
  K.add('tint', gSph(16), 0x223040, 0, .25, 1.55, 0, 0, 0, .95, .8, 1.1);
  K.add('paint', gBox(), wht, 0, -.45, .2, 0, 0, 0, 2.3, .25, 3.6);
  K.seg('paint', body, [0, .25, -1.6], [0, .55, -6.4], .42, .16, 10);
  K.add('paint', gBox(), body, 0, 1.15, -6.3, 0, 0, -.1, .08, 1.3, .8); K.add('paint', gBox(), body, 0, .55, -6.1, 0, 0, 0, 1.6, .06, .45);
  for (const s of [-1, 1]) { K.add('metal', gCyl(8), 0x333333, s * .9, -1.35, .2, Math.PI / 2, 0, 0, .06, 3.4, .06); for (const z of [-.6, 1.0]) K.seg('metal', 0x333333, [s * .9, -1.35, z], [s * .55, -.7, z], .045, .045, 6); }
  K.add('paint', gCyl(12), 0x2a2d30, 0, 1.15, .2, 0, 0, 0, .5, .35, .5); K.add('metal', gCyl(10), 0x222222, 0, 1.45, .2, 0, 0, 0, .12, .35, .12);
  K.add('metal', gSph(10), 0x111111, 0, -.85, 1.6, 0, 0, 0, .3); K.add('emit', gSph(6), 0xfff6dc, 0, -.95, 1.75, 0, 0, 0, .14);
  K.build(g, true);
  const pt = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .4), new THREE.MeshStandardMaterial({ map: signTex('POLICE', '#1d2a44', '#f2f2f2', 256, 60), roughness: .4 }));
  for (const s of [-1, 1]) { const m = pt.clone(); m.position.set(s * 1.27, .1, -.4); m.rotation.y = s * Math.PI / 2; g.add(m); }
  const rotor = new THREE.Group(); rotor.position.set(0, 1.65, .2); g.add(rotor);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.32, .04, 5.2), cm(0x151515)); b.position.z = 2.6; const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; arm.add(b); rotor.add(arm); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.3, 32), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; rotor.add(disc);
  const tr = new THREE.Group(); tr.position.set(.12, 1.2, -6.35); g.add(tr); for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.3, .1), cm(0x151515)); b.rotation.x = i * Math.PI / 2; tr.add(b); }
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 38, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.set(0, -20, 1.6); g.add(beam);
  scene.add(g);
  return { g, rotor, tr, beam, x: 0, z: 0, y: 60, h: 0, ang: 0, t: 0 };
}
