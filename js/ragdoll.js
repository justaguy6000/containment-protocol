'use strict';
// ======================================================================
//  Ragdolls: when someone dies they go limp and fall with the push of
//  whatever killed them — a verlet skeleton of 15 points (pelvis, chest,
//  head, shoulders/elbows/hands, hips/knees/feet) held together by
//  sticks, with gravity, ground friction and a few braces to keep the
//  torso a torso. Each frame the bones are turned to follow the points.
//  Settles and freezes after a few seconds.
// ======================================================================
const RAG_PTS = ['pelvis', 'chest', 'head', 'sL', 'eL', 'hL', 'sR', 'eR', 'hR', 'tL', 'kL', 'fL', 'tR', 'kR', 'fR'];
const RAG_BONE = { pelvis: 'Pelvis', chest: 'Neck', head: 'Head', sL: 'L_UpperArm', eL: 'L_Forearm', hL: 'L_Hand', sR: 'R_UpperArm', eR: 'R_Forearm', hR: 'R_Hand', tL: 'L_Thigh', kL: 'L_Calf', fL: 'L_Foot', tR: 'R_Thigh', kR: 'R_Calf', fR: 'R_Foot' };
const RAG_STICK = [['pelvis', 'chest'], ['chest', 'head'], ['chest', 'sL'], ['chest', 'sR'], ['sL', 'eL'], ['eL', 'hL'], ['sR', 'eR'], ['eR', 'hR'], ['pelvis', 'tL'], ['pelvis', 'tR'], ['tL', 'kL'], ['kL', 'fL'], ['tR', 'kR'], ['kR', 'fR'],
  ['sL', 'sR'], ['tL', 'tR'], ['pelvis', 'sL'], ['pelvis', 'sR'], ['chest', 'tL'], ['chest', 'tR'], ['head', 'sL'], ['head', 'sR']]; /* the last eight are braces */
/* bone → the point it should aim at (its child joint) */
const RAG_AIM = [['Pelvis', 'pelvis', 'chest'], ['Spine2', 'chest', 'head'], ['L_UpperArm', 'sL', 'eL'], ['L_Forearm', 'eL', 'hL'], ['R_UpperArm', 'sR', 'eR'], ['R_Forearm', 'eR', 'hR'], ['L_Thigh', 'tL', 'kL'], ['L_Calf', 'kL', 'fL'], ['R_Thigh', 'tR', 'kR'], ['R_Calf', 'kR', 'fR']];
const _rv1 = new THREE.Vector3(), _rv2 = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rv3 = new THREE.Vector3();
function ragInit(a) {
  const m = a.m, B = m.B; m.g.updateMatrixWorld(true); const pts = {};
  for (const k of RAG_PTS) { const b = B(RAG_BONE[k]); if (!b) return null; const p = b.getWorldPosition(new THREE.Vector3()); pts[k] = { p, o: p.clone() }; }
  /* the push: from the shot/the car, a little lift, the head and chest take more of it */
  const hd = a.hitDir || [Math.sin(a.h + Math.PI), Math.cos(a.h + Math.PI)], k = a.hitPow || 2.6;
  for (const n of RAG_PTS) { const w = n === 'head' || n === 'chest' ? 1.25 : n[0] === 'h' || n[0] === 'e' ? 1.1 : n[0] === 'f' || n[0] === 'k' ? .55 : .85; pts[n].o.x -= hd[0] * k * w / 60; pts[n].o.z -= hd[1] * k * w / 60; pts[n].o.y -= (k > 5 ? .6 : .15) / 60; pts[n].o.x -= rand(-.4, .4) / 60; pts[n].o.z -= rand(-.4, .4) / 60; }
  const sticks = RAG_STICK.map(([i, j]) => [pts[i], pts[j], pts[i].p.distanceTo(pts[j].p)]);
  const g0 = floorY(a.x, a.z, a.y || 0); return { pts, sticks, t: 0, ground: g0, sleep: false };
}
function ragSim(R, dt) {
  const steps = Math.min(4, Math.ceil(dt / (1 / 60))), h = dt / steps;
  for (let s = 0; s < steps; s++) {
    for (const n of RAG_PTS) { const P_ = R.pts[n]; const vx = (P_.p.x - P_.o.x) * .985, vy = (P_.p.y - P_.o.y) * .985, vz = (P_.p.z - P_.o.z) * .985; P_.o.copy(P_.p); P_.p.x += vx; P_.p.y += vy - 9.8 * h * h; P_.p.z += vz; }
    for (let it = 0; it < 6; it++) {
      for (const [A, Bp, L] of R.sticks) { _rv1.subVectors(Bp.p, A.p); const d = _rv1.length() || 1e-6, f = (d - L) / d * .5; A.p.addScaledVector(_rv1, f); Bp.p.addScaledVector(_rv1, -f); }
      if (it === 5) for (const n of RAG_PTS) { const P_ = R.pts[n]; if (typeof pointSolid === 'function' && pointSolid(P_.p.x, P_.p.y, P_.p.z)) { P_.p.x = P_.o.x; P_.p.z = P_.o.z; } } /* limbs don't go into walls, cars or kerbs */
      for (const n of RAG_PTS) { const P_ = R.pts[n], r = n === 'head' ? .1 : n === 'pelvis' || n === 'chest' ? .12 : .05; const gy = it === 0 ? (P_.gy = floorY(P_.p.x, P_.p.z, P_.p.y + .3)) : (P_.gy != null ? P_.gy : R.ground); if (P_.p.y < gy + r) { P_.p.y = gy + r; P_.o.x += (P_.p.x - P_.o.x) * .35; P_.o.z += (P_.p.z - P_.o.z) * .35; } }
    }
  }
}
function ragApply(a, R) {
  const m = a.m, B = m.B; m.g.rotation.set(0, a.h, 0); m.g.position.y = a.y || 0; m.g.updateMatrixWorld(true);
  /* the pelvis goes where the pelvis point is */
  const pel = B('Pelvis'); if (pel && pel.parent) { _rv1.copy(R.pts.pelvis.p); pel.parent.worldToLocal(_rv1); pel.position.copy(_rv1); pel.updateMatrixWorld(true); }
  for (const [bn, from, to] of RAG_AIM) { const b = B(bn); if (!b) continue; const kid = B(RAG_BONE[to]) || null; const src = from === 'chest' ? B('Spine2') || b : b;
    const child = to === 'chest' ? B('Neck') : to === 'head' ? B('Head') : kid; if (!child) continue;
    src.getWorldPosition(_rv1); child.getWorldPosition(_rv2); _rv2.sub(_rv1); if (_rv2.lengthSq() < 1e-8) continue; _rv2.normalize();
    _rv3.subVectors(R.pts[to].p, R.pts[from].p); if (_rv3.lengthSq() < 1e-8) continue; _rv3.normalize();
    _rq.setFromUnitVectors(_rv2, _rv3); rotBoneWorld(src, _rq); }
}
/* called from animateAvatar for the dead; returns false to fall back to the old fall */
function ragdollStep(a, dt) {
  if (a.ragFail) return false;
  if (!a.rag) { a.rag = ragInit(a); if (!a.rag) { a.ragFail = true; return false; } a.m.mixer.stopAllAction(); if (a.m.gun) a.m.gun.visible = false; if (!a.bled && typeof bloodPool === 'function') { a.bled = true; bloodPool(a.x, a.z, a.y); } }
  const R = a.rag; if (R.done) return true; if (!R.sleep) { R.t += dt; ragSim(R, Math.min(dt, 1 / 20)); if (R.t > 4) R.sleep = true; }
  ragApply(a, R); if (R.sleep) { R.done = true; a.x = R.pts.pelvis.p.x; a.z = R.pts.pelvis.p.z; a.m.g.position.set(a.x, a.y || 0, a.z); ragApply(a, R); if (a.blob) a.blob.visible = false; } return true; /* settled: last pose kept, no more per-frame work */
}
/* remember which way the killing blow came from */
{ const _da = damageActor; damageActor = function (a, dmg, src) { if (a && a.alive) { let dx = a.x - (P.inCar && PCAR ? PCAR.x : P.x), dz = a.z - (P.inCar && PCAR ? PCAR.z : P.z); if (src === 'car' && PCAR) { dx = Math.sin(PCAR.h); dz = Math.cos(PCAR.h); } else if (src !== 'player' && src !== 'car') { const ang = Math.random() * Math.PI * 2; dx = Math.cos(ang); dz = Math.sin(ang); } /* someone else's shot: direction unknown */
    const L = Math.hypot(dx, dz) || 1; a.hitDir = [dx / L, dz / L]; a.hitPow = src === 'car' ? clamp(Math.abs(PCAR ? PCAR.v : 8) * .55, 4, 14) : src === 'explosion' ? 9 : 2.6; } _da(a, dmg, src); }; }
