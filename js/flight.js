'use strict';
// ======================================================================
//  Flyable planes at the airport (the Cessnas and the business jet).
//  Real flight physics, simplified but honest:
//   - lift = ½ρv²·S·CL(α), rising with angle of attack until the wing stalls (~15°), then collapsing
//   - drag = ½ρv²·S·(CD0 + k·CL²) (induced drag grows with lift), plus extra drag once stalled
//   - thrust falls off with airspeed (a propeller); gravity; sideslip force
//   - control surfaces only work with airflow: authority ∝ dynamic pressure, so a slow plane is mushy
//   - stability: the nose weathervanes into the airflow, pitch settles toward the flight path, rates are damped
//   - on the ground: wheels, rolling friction, brakes (Space), nose-wheel steering (A/D), rotate to take off
//  Crash (hard landing, nose-in, wing strike, flying into a building) → the airframe crumples and burns.
//  Controls: W/S throttle · mouse or ↑/↓ pitch · mouse or ←/→ roll · A/D rudder · Space brakes · V camera · E get out
// ======================================================================
const FLY = { on: false, P: null, planes: [], mx: 0, my: 0, cam: 0, wrecks: [], hud: null };
const PLANE_SPEC = {
  cessna: { name: 'Cessna', m: 1100, S: 16.2, AR: 7.3, T0: 3300, vProp: 78, CL0: .42, CLa: 5.2, aStall: .27, CD0: .032, kEl: 3.6, kAil: 7.5, kRud: 1.4, gear: 0, eye: [0, 1.55, .6], camD: 14 },
  jetP: { name: 'business jet', m: 7200, S: 30, AR: 7.8, T0: 30000, vProp: 400, CL0: .4, CLa: 5.6, aStall: .26, CD0: .024, kEl: 2.6, kAil: 5, kRud: .9, gear: 0, eye: [0, 2.3, 4.5], camD: 26 },
};
const _fq = new THREE.Quaternion(), _fv = new THREE.Vector3(), _fw = new THREE.Vector3(), _fu = new THREE.Vector3(), _fr = new THREE.Vector3(), _ff = new THREE.Vector3(), _fa = new THREE.Vector3();
const _AX = new THREE.Vector3(1, 0, 0), _AY = new THREE.Vector3(0, 1, 0), _AZ = new THREE.Vector3(0, 0, 1);

/* called by the airport for each parked plane: work out which way the model faces, wrap it so the nose is +Z, make it flyable */
function registerPlane(kind, model, x, z, ry, collider) {
  const spec = PLANE_SPEC[kind]; if (!spec) return;
  // the tail fin is the highest part and sits at the back: that tells us the nose direction (and which horizontal axis is the fuselage)
  model.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(model.matrixWorld).invert(); let maxY = -1e9; const pts = [];
  model.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i += 3) { _fv.fromBufferAttribute(p, i).applyMatrix4(M); pts.push(_fv.x, _fv.y, _fv.z); if (_fv.y > maxY) maxY = _fv.y; } });
  let tx = 0, tz = 0, n = 0, xmin = 1e9, xmax = -1e9, zmin = 1e9, zmax = -1e9;
  for (let i = 0; i < pts.length; i += 3) { const px = pts[i], py = pts[i + 1], pz = pts[i + 2]; xmin = Math.min(xmin, px); xmax = Math.max(xmax, px); zmin = Math.min(zmin, pz); zmax = Math.max(zmax, pz); if (py > maxY * .85) { tx += px; tz += pz; n++; } }
  tx /= n || 1; tz /= n || 1; const cx = (xmin + xmax) / 2, cz = (zmin + zmax) / 2;
  const alongX = Math.abs(tx - cx) > Math.abs(tz - cz), noseSign = alongX ? -Math.sign(tx - cx || 1) : -Math.sign(tz - cz || 1);
  const yawFix = alongX ? (noseSign > 0 ? Math.PI / 2 : -Math.PI / 2) : (noseSign > 0 ? 0 : Math.PI); /* model → body frame (nose +Z) */
  const len = alongX ? xmax - xmin : zmax - zmin, span = alongX ? zmax - zmin : xmax - xmin;
  const parent = model.parent, body = new THREE.Group(); body.name = 'plane-' + kind;
  parent.add(body); body.position.set(x, 0, z); model.position.set(0, 0, 0); model.rotation.set(0, yawFix, 0); body.add(model);
  /* body yaw: keep the model's parked heading */
  body.quaternion.setFromAxisAngle(_AY, ry - yawFix);
  const F = { kind, spec, body, model, len, span, h: maxY, pos: body.position, vel: new THREE.Vector3(), q: body.quaternion, w: { p: 0, r: 0, y: 0 }, thr: 0, ground: true, wreck: false, collider, home: [x, z] };
  FLY.planes.push(F);
  addInteract(x, 1.3, z, '', () => flyEnter(F), { r: Math.max(4.5, span * .45), dyn: () => F.wreck ? '' : `Fly the ${spec.name}` });
  return F;
}

function flyEnter(F) {
  if (F.wreck || FLY.on || !P.alive || P.inCar) return;
  FLY.on = true; FLY.P = F; FLY.mx = FLY.my = 0; F.thr = 0; F.ground = true; F.vel.set(0, 0, 0); F.w.p = F.w.r = F.w.y = 0;
  if (F.collider) F.collider.off = true;
  if (F.body.parent !== scene) { F.body.updateMatrixWorld(true); const wp = new THREE.Vector3(), wq = new THREE.Quaternion(); F.body.getWorldPosition(wp); F.body.getWorldQuaternion(wq); scene.add(F.body); F.body.position.copy(wp); F.body.quaternion.copy(wq); }
  if (typeof crime === 'function' && !G.rogue) crime(2, 'stealing an aircraft');
  if (typeof hideViewModel === 'function') hideViewModel(true); else if (typeof VM !== 'undefined' && VM.g) VM.g.visible = false;
  AU.engineSet(true, 6);
  flyHud(true);
  toast('W/S throttle · mouse or arrows: pitch & roll · A/D rudder · Space brakes · V camera · E get out. Full throttle, then pull back gently at ~100 km/h.', 9);
}
function flyExit() {
  const F = FLY.P; if (!F) return;
  if (!F.ground || F.vel.length() > 3) { toast('You can only get out once you are stopped on the ground.'); return; }
  flyLeave(F, 2.2);
}
function flyLeave(F, side) {
  FLY.on = false; FLY.P = null; AU.engineSet(false); flyHud(false);
  _fr.set(-1, 0, 0).applyQuaternion(F.q); P.x = F.pos.x + _fr.x * side * (F.span / 4); P.z = F.pos.z + _fr.z * side * (F.span / 4); P.y = floorY(P.x, P.z, F.pos.y + .5);
  P.yaw = Math.atan2(-_fr.x, -_fr.z); P.pitch = 0; camera.rotation.set(0, P.yaw, 0, 'YXZ'); camera.fov = VIDEO.fov; camera.updateProjectionMatrix();
  if (typeof hideViewModel === 'function') hideViewModel(false); else if (typeof VM !== 'undefined' && VM.g) VM.g.visible = true;
  if (typeof collideCircle === 'function') collideCircle(P, .34, P.y, P.y + 1.75);
}

/* ---------------------------------------------------------------- the physics step */
function flightTick(dt) {
  const F = FLY.P; if (!F) return; const S = F.spec, k = KEYS;
  const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps; /* small steps: stiff damping stays stable */
  // pilot input
  F.thr = clamp(F.thr + ((k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0)) * dt * .45, 0, 1);
  const mScale = .004; let elev = clamp(-FLY.my * mScale, -1, 1) + ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)), ail = clamp(FLY.mx * mScale, -1, 1) + ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)), rud = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
  FLY.mx *= Math.pow(.02, dt); FLY.my *= Math.pow(.02, dt); /* the stick re-centres when you stop moving the mouse */
  elev = clamp(elev, -1, 1); ail = clamp(ail, -1, 1); const brake = k.Space ? 1 : 0;
  for (let i = 0; i < steps && FLY.P === F; i++) flightStep(F, h, elev, ail, rud, brake);
  if (FLY.P !== F) return;
  F.body.updateMatrixWorld(true);
  // you are the plane, as far as the world is concerned (streaming, police, map)
  P.x = F.pos.x; P.z = F.pos.z; P.y = F.pos.y;
  flyCamera(F, dt); flyHudUpdate(F);
  AU.engineSet(true, 6 + F.thr * 34 + F.vel.length() * .2);
}
function flightStep(F, h, elev, ail, rud, brake) {
  const S = F.spec, rho = 1.225 * Math.exp(-Math.max(0, F.pos.y) / 8500), g = 9.81;
  _ff.set(0, 0, 1).applyQuaternion(F.q); _fu.set(0, 1, 0).applyQuaternion(F.q); _fr.set(-1, 0, 0).applyQuaternion(F.q);
  const v = F.vel, sp = v.length(), qd = .5 * rho * sp * sp, q0 = .5 * 1.225 * (S === PLANE_SPEC.jetP ? 90 * 90 : 50 * 50);
  const vf = v.dot(_ff), vu = v.dot(_fu), vr = v.dot(_fr);
  const alpha = sp > 1 ? Math.atan2(-vu, Math.max(.1, vf)) : 0, beta = sp > 1 ? Math.atan2(vr, Math.max(.1, Math.abs(vf))) : 0;
  // lift coefficient with a stall
  const aS = S.aStall, CLmax = S.CL0 + S.CLa * aS; let CL, stalled = false;
  if (Math.abs(alpha) <= aS) CL = S.CL0 + S.CLa * alpha; else { stalled = true; CL = Math.sign(alpha) * CLmax * Math.max(.35, 1 - (Math.abs(alpha) - aS) * 2.2); }
  const kInd = 1 / (Math.PI * .8 * S.AR), CD = S.CD0 + kInd * CL * CL + (stalled ? .9 * (Math.abs(alpha) - aS) : 0) + (F.ground ? .02 : 0);
  F.stall = stalled && sp > 8; F.alpha = alpha;
  _fa.set(0, -g * S.m, 0); /* gravity */
  if (sp > .5) {
    _fw.copy(v).multiplyScalar(1 / sp); /* airflow direction */
    _fv.copy(_fu).addScaledVector(_fw, -_fu.dot(_fw)); if (_fv.lengthSq() > 1e-6) { _fv.normalize(); _fa.addScaledVector(_fv, qd * S.S * CL); } /* lift ⟂ airflow */
    _fa.addScaledVector(_fw, -qd * S.S * CD); /* drag */
    _fa.addScaledVector(_fr, -qd * S.S * .9 * beta); /* sideslip pushes back */
  }
  const thrust = S.T0 * F.thr * Math.max(0, 1 - Math.max(0, vf) / S.vProp); _fa.addScaledVector(_ff, thrust);
  // ground: wheels
  const gy = floorY(F.pos.x, F.pos.z, F.pos.y + .5);
  if (F.ground) {
    const N = Math.max(0, -_fa.y); /* weight the wheels carry (minus lift) */
    if (_fa.y > 0 && sp > 15) F.ground = false; /* lift beats weight: airborne */
    else {
      _fa.y = 0; if (v.y < 0) v.y = 0;
      const fwdH = _fw.set(_ff.x, 0, _ff.z).normalize(), vAlong = v.dot(fwdH);
      const mu = .025 + brake * .55; if (Math.abs(vAlong) > .05) _fa.addScaledVector(fwdH, -Math.sign(vAlong) * Math.min(mu * N, Math.abs(vAlong) * S.m / h)); else if (thrust < mu * N) { v.x = v.z = 0; }
      _fv.copy(v).addScaledVector(fwdH, -vAlong); v.addScaledVector(_fv, -Math.min(1, 9 * h)); /* tyres don't skid sideways */
    }
  }
  v.addScaledVector(_fa, h / S.m);
  // rotation: control moments scale with dynamic pressure; stability and damping
  const auth = Math.min(1.6, qd / q0), damp = .35 + Math.min(2, qd / q0);
  const W = F.w;
  W.p += h * (auth * (S.kEl * elev - 5 * alpha) - 2.8 * damp * W.p);
  W.r += h * (auth * (S.kAil * ail - 1.2 * beta) - 2.2 * damp * W.r);
  W.y += h * (auth * (S.kRud * rud + 3.5 * beta) - 2.2 * damp * W.y);
  if (F.ground) { /* on the wheels: no roll, nose-wheel steering, can only rotate nose-up */
    W.r = 0; const gs = Math.hypot(v.x, v.z); W.y = rud * .55 * clamp(gs / 6, 0, 1) * clamp(1 - gs / 60, .25, 1) + W.y * .2;
    const pitch = Math.asin(clamp(_ff.y, -1, 1)); if (pitch <= .001 && W.p < 0) W.p = 0; if (pitch > .26 && W.p > 0) W.p = 0;
    if (auth < .12 && W.p > 0) W.p *= .5;
  }
  _fq.setFromAxisAngle(_AX, -W.p * h); F.q.multiply(_fq); _fq.setFromAxisAngle(_AZ, W.r * h); F.q.multiply(_fq); _fq.setFromAxisAngle(_AY, -W.y * h); F.q.multiply(_fq); F.q.normalize();
  if (F.ground) { /* keep the wings level and the plane sitting on its wheels */
    _ff.set(0, 0, 1).applyQuaternion(F.q); const yaw = Math.atan2(_ff.x, _ff.z), pitch = Math.max(0, Math.asin(clamp(_ff.y, -1, 1)));
    F.q.setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ'));
  }
  F.pos.addScaledVector(v, h);
  // touching down / hitting the ground
  if (F.pos.y <= gy) {
    const vs = -v.y; _fu.set(0, 1, 0).applyQuaternion(F.q); _ff.set(0, 0, 1).applyQuaternion(F.q);
    const roll = Math.acos(clamp(_fu.y, -1, 1)), pitch = Math.asin(clamp(_ff.y, -1, 1));
    if (!F.ground && (vs > 4.5 || roll > .45 || pitch < -.12 || (sp > 30 && S === PLANE_SPEC.cessna) || sp > 75)) { flyCrash(F, sp, vs, 'the ground'); return; }
    F.pos.y = gy; if (!F.ground) { F.ground = true; v.y = 0; if (vs > 2) { AU.tone(90, .2, 'square', .12); P.kick = (P.kick || 0) + .1; } }
  }
  if (F.ground && F.pos.y > gy + .05 && !(_fa.y > 0)) F.pos.y = Math.max(gy, F.pos.y - 3 * h);
  // into a building, a pier, a lamp post, a parked plane…
  const hit = flyHitSolid(F); if (hit && sp > 5) { flyCrash(F, sp, 0, 'a building'); return; } else if (hit) { v.multiplyScalar(-.2); F.pos.addScaledVector(v, h * 4); }
}
/* nose, wingtips, tail and belly against everything solid */
function flyHitSolid(F) {
  _ff.set(0, 0, 1).applyQuaternion(F.q); _fr.set(-1, 0, 0).applyQuaternion(F.q); _fu.set(0, 1, 0).applyQuaternion(F.q);
  const L = F.len / 2, Sp = F.span / 2, y0 = F.h * .45;
  for (const [a, b, c] of [[L * .95, 0, y0], [0, Sp * .95, y0 * 1.1], [0, -Sp * .95, y0 * 1.1], [-L * .9, 0, F.h * .8], [L * .3, 0, .4]]) {
    const x = F.pos.x + _ff.x * a + _fr.x * b + _fu.x * c, y = F.pos.y + _ff.y * a + _fr.y * b + _fu.y * c, z = F.pos.z + _ff.z * a + _fr.z * b + _fu.z * c;
    if (pointSolid(x, y, z)) return true;
    if (y < floorY(x, z, y + .5) - .05 && !F.ground) return true; /* a wingtip dug into the ground */
  }
  return false;
}

/* ---------------------------------------------------------------- crash: crumple, fire, and you */
function flyCrash(F, sp, vs, what) {
  const kmh = sp * 3.6; F.wreck = true; F.ground = true;
  _fw.copy(F.vel).normalize(); flyCrumple(F, _fw, Math.min(1, sp / 40));
  F.vel.set(0, 0, 0); F.thr = 0; F.pos.y = Math.max(F.pos.y, floorY(F.pos.x, F.pos.z, F.pos.y + 1) - .3);
  flyFire(F, kmh > 60 || Math.random() < .6);
  if (typeof sfx === 'function') sfx('crash', F.pos.x, F.pos.z, 1.6, 200); AU.tone(45, 1.1, 'sawtooth', .35); AU.tone(70, .8, 'square', .2, .05);
  for (let i = 0; i < 30; i++) puff(F.pos.x + rand(-3, 3), F.pos.y + rand(0, 3), F.pos.z + rand(-3, 3), i % 3 ? 0x333333 : 0xffa040, 2, 7);
  P.kick = (P.kick || 0) + 1;
  // the same odds as a car crash, a little worse in a plane
  const odds = kmh < 60 ? 0 : kmh < 96 ? (kmh - 60) / 36 * .45 : kmh < 130 ? .45 + (kmh - 96) / 34 * .25 : Math.min(.97, .7 + (kmh - 130) * .006);
  const dies = !CHEAT.god && Math.random() < odds;
  flyLeave(F, 2.6);
  if (dies) { killPlayer(`You crashed the ${F.spec.name} into ${what} at ${Math.round(kmh)} km/h.`); return; }
  if (!CHEAT.god) { P.hp = Math.max(5, P.hp - (kmh < 40 ? 15 : 35 + kmh * .25)); if (typeof injure === 'function') injure('legs', 40); }
  toast(`You crawl out of the wreck. ${kmh > 50 ? 'It goes up in flames behind you.' : ''}`, 5);
}
/* the airframe folds where it hit: everything ahead of the impact plane is pushed back and crushed; wings bend */
function flyCrumple(F, dir, k) {
  F.model.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(F.model.matrixWorld).invert(); _fv.copy(dir).transformDirection(inv); const dx = _fv.x, dy = _fv.y, dz = _fv.z;
  let ext = 0; F.model.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingSphere(); ext = Math.max(ext, o.geometry.boundingSphere.radius + o.position.length()); } });
  F.model.traverse(o => {
    if (!o.isMesh) return; if (!o.userData.crushed) { o.geometry = o.geometry.clone(); o.userData.crushed = true; }
    const pa = o.geometry.attributes.position, A = pa.array, N = o.geometry.attributes.normal, NA = N && N.array; const M = o.matrix, Mi = new THREE.Matrix4().copy(M).invert();
    for (let i = 0; i < pa.count; i++) {
      _fa.set(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]).applyMatrix4(M); const s_ = _fa.x * dx + _fa.y * dy + _fa.z * dz, lim = ext * (.15 + .25 * (1 - k)); if (s_ < lim) continue;
      const f = (s_ - lim) / Math.max(.1, ext - lim), push = f * f * ext * .45 * k, n1 = Math.sin(_fa.x * 3.1 + _fa.z * 2.3), n2 = Math.sin(_fa.y * 4.7 - _fa.x * 1.9);
      _fa.x -= dx * push + n1 * push * .25; _fa.y -= dy * push + n2 * push * .3 + push * .2; _fa.z -= dz * push + n2 * push * .25; _fa.applyMatrix4(Mi); A[i * 3] = _fa.x; A[i * 3 + 1] = _fa.y; A[i * 3 + 2] = _fa.z;
      if (NA) { const ax = NA[i * 3] + n1 * f, ay = NA[i * 3 + 1] + n2 * f, az = NA[i * 3 + 2] - n1 * f, l = Math.hypot(ax, ay, az) || 1; NA[i * 3] = ax / l; NA[i * 3 + 1] = ay / l; NA[i * 3 + 2] = az / l; }
    }
    pa.needsUpdate = true; if (N) N.needsUpdate = true; o.geometry.computeBoundingSphere();
    if (o.material && !o.material.userData.scorched) { o.material = o.material.clone(); o.material.userData.scorched = true; o.material.color && o.material.color.multiplyScalar(.45); o.material.roughness = Math.min(1, (o.material.roughness || .5) + .3); } /* soot */
  });
  /* the wings fold up a little either side */
  F.body.rotation.z += rand(-.15, .15);
}
let _flyFireMats = null;
function flyFireMats() {
  if (_flyFireMats) return _flyFireMats;
  const glow = ctex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(.35, 'rgba(255,150,40,.9)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const smoke = ctex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(40,40,40,.75)'); g.addColorStop(1, 'rgba(40,40,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  return _flyFireMats = { glow: new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), smoke: new THREE.SpriteMaterial({ map: smoke, depthWrite: false, transparent: true }) };
}
function flyFire(F, big) {
  const M = flyFireMats(), W = { F, t: 0, flames: [], smoke: [], light: new THREE.PointLight(0xff8a30, 3, 30, 2), big };
  const n = big ? 9 : 4; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(M.glow); s.userData = { ox: rand(-F.len * .35, F.len * .35), oz: rand(-F.span * .3, F.span * .3), ph: rand(0, 6) }; scene.add(s); W.flames.push(s); }
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(M.smoke); s.userData = { k: i / 10 }; scene.add(s); W.smoke.push(s); }
  W.light.position.copy(F.pos).y += 2; scene.add(W.light); FLY.wrecks.push(W);
}
function flyWrecksTick(dt) {
  for (const W of FLY.wrecks) { W.t += dt; const F = W.F, fade = clamp(1 - (W.t - 240) / 60, 0, 1); /* burns for four minutes, then smoulders out */
    for (const s of W.flames) { const u = s.userData, fl = 1 + Math.sin(W.t * 11 + u.ph) * .2 + Math.sin(W.t * 27 + u.ph) * .12; s.position.set(F.pos.x + u.ox, F.pos.y + 1 + fl * .6, F.pos.z + u.oz); s.scale.setScalar((W.big ? 4.5 : 2.8) * fl * fade); s.visible = fade > 0; }
    for (const s of W.smoke) { const k = (s.userData.k + W.t * .06) % 1; s.position.set(F.pos.x + k * 14, F.pos.y + 2 + k * 40, F.pos.z + k * 5); s.scale.setScalar((3 + k * 16) * (.3 + fade * .7)); }
    W.light.intensity = (2.5 + Math.sin(W.t * 13) * .6 + Math.sin(W.t * 31) * .4) * fade;
    if (fade > 0 && Math.hypot(P.x - F.pos.x, P.z - F.pos.z) < 3.2 && !FLY.on && P.alive && (W.hurtT = (W.hurtT || 0) - dt) <= 0) { W.hurtT = .5; if (typeof damagePlayer === 'function') damagePlayer(6, 'fire'); } }
}

/* ---------------------------------------------------------------- camera and instruments */
function flyCamera(F, dt) {
  _ff.set(0, 0, 1).applyQuaternion(F.q); _fu.set(0, 1, 0).applyQuaternion(F.q);
  if (FLY.cam === 1) { /* cockpit */
    const e = F.spec.eye; camera.position.copy(F.pos).addScaledVector(_fu, e[1]).addScaledVector(_ff, e[2]);
    camera.quaternion.copy(F.q); _fq.setFromAxisAngle(_AY, Math.PI); camera.quaternion.multiply(_fq);
  } else { /* chase: behind and above, lagging a little */
    const D = F.spec.camD, want = _fv.copy(F.pos).addScaledVector(_ff, -D).add(_fa.set(0, D * .28, 0)).addScaledVector(_fu, D * .05);
    const gy = floorY(want.x, want.z, want.y) + 1; if (want.y < gy) want.y = gy;
    if (!FLY.camInit) { camera.position.copy(want); FLY.camInit = true; } else camera.position.lerp(want, 1 - Math.pow(.004, dt));
    camera.up.copy(_fu).lerp(_AY, .6).normalize(); camera.lookAt(_fa.copy(F.pos).addScaledVector(_ff, D * .5).add(_fw.set(0, 1.2, 0))); camera.up.set(0, 1, 0);
  }
  camera.fov = VIDEO.fov + Math.min(14, F.vel.length() * .12); camera.updateProjectionMatrix();
}
function flyHud(on) {
  if (!FLY.hud) { const d = document.createElement('div'); d.id = 'flyhud'; d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:22px;padding:8px 18px;background:rgba(10,12,15,.62);border-radius:8px;color:#e8e8e8;font:600 15px Barlow,sans-serif;z-index:20;pointer-events:none;text-transform:uppercase;letter-spacing:.04em'; document.body.appendChild(d); FLY.hud = d; }
  FLY.hud.style.display = on ? 'flex' : 'none';
}
function flyHudUpdate(F) {
  if (!FLY.hud) return; const kt = F.vel.length() * 1.944, alt = Math.max(0, F.pos.y - floorY(F.pos.x, F.pos.z, F.pos.y + .5)) * 3.281, vs = F.vel.y * 196.85;
  _ff.set(0, 0, 1).applyQuaternion(F.q); const hdg = ((Math.atan2(_ff.x, _ff.z) * 180 / Math.PI) + 360) % 360;
  FLY.hud.innerHTML = `<span>Airspeed <b>${kt.toFixed(0)} kt</b></span><span>Alt <b>${alt.toFixed(0)} ft</b></span><span>V/S <b>${vs > 0 ? '+' : ''}${(vs / 100).toFixed(0)}00</b></span><span>Hdg <b>${hdg.toFixed(0)}°</b></span><span>Throttle <b>${Math.round(F.thr * 100)}%</b></span>${F.stall ? '<span style="color:#ff5040">STALL</span>' : ''}${F.ground ? '<span style="color:#9fd">On ground</span>' : ''}`;
}
