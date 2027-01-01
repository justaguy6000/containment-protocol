'use strict';
// ======================================================================
//  How other people hold, aim and reload their guns.
//    - the gun rides in the right hand: the arm is solved to the grip, the palm is turned onto it, and the gun then follows the hand
//    - the left hand is locked under the handguard (round the other hand on a pistol); fingers close on both
//    - legs walk, run or crouch as before; above the waist: low ready, aiming, recoil. Chest and barrel follow the target's height
//    - reloads are acted out: tip the gun, drop the empty magazine, fetch one from the belt, seat it, work the bolt, back on the gun
//  Full arm solving within 45 m of the camera; further off the last solved pose is kept.
// ======================================================================
const NPG = { mags: [], mi: 0, sh: null, mx: 0, geo: {}, FAR2: 45 * 45, solved: 0 };
/* in each gun's own frame: m where the magazine goes in, c what the left hand pulls to chamber a round, e where cases come out; t seconds for a reload */
const NPG_GUN = { m4: { m: [0, -.025, -.063], box: [-.092, -.035, -.025, .19, .05], c: [-.012, .058, .05], e: [.02, .03, -.05], t: 2.1 }, hk416: { m: [0, -.025, -.063], box: [-.092, -.035, -.025, .19, .05], c: [-.012, .058, .05], e: [.02, .03, -.05], t: 2.1 }, akm: { m: [0, -.01, -.1], box: [-.13, -.07, -.01, .21, .1], c: [.03, .035, -.08], e: [.022, .035, -.1], t: 2.4 }, g17: { m: [0, -.1, .045], c: [0, .052, .015], e: [.016, .055, -.03], t: 1.8 } };
const _n = Array.from({ length: 14 }, () => new THREE.Vector3()), _nq = Array.from({ length: 10 }, () => new THREE.Quaternion()), _ne = new THREE.Euler(0, 0, 0, 'YXZ'), _nm = new THREE.Matrix4();

// ---------- magazines ----------
/* the gun's own magazine is cut out of its mesh once, so it can leave the gun */
function npgParts(id, m) {
  if (NPG.geo[id] !== undefined) return NPG.geo[id]; const I = NPG_GUN[id], c = GUNCACHE[id + ':n'], src = c && c.geos.poly; if (!I || !src) return NPG.geo[id] = null; if (!I.box) { const g = rbox(.02, .105, .032, .003).clone(); g.translate(0, -.05, 0); return NPG.geo[id] = { mag: g, body: null, full: src }; }
  const [z0, z1, top, len, cv] = I.box, g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, mag = [], rest = []; for (let t = 0; t < p.count; t += 3) { let all = true; for (let k = 0; k < 3 && all; k++) { const x = p.getX(t + k), y = p.getY(t + k), z = p.getZ(t + k), u = (top - y) / len; if (u < -.06 || u > 1.06 || Math.abs(x) > .017) { all = false; break; } const q = cv * u * u; if (z < z0 - q * 1.08 - .009 || z > z1 - q + .009) all = false; } (all ? mag : rest).push(t, t + 1, t + 2); }
  const take = (l, off) => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], s = a.itemSize, A = new a.array.constructor(l.length * s); l.forEach((v, i) => { for (let k = 0; k < s; k++) A[i * s + k] = a.array[v * s + k]; }); o.setAttribute(n, new THREE.BufferAttribute(A, s, a.normalized)); } if (off) o.translate(-off[0], -off[1], -off[2]); return o; };
  return NPG.geo[id] = mag.length > 30 ? { mag: take(mag, I.m), body: take(rest), full: src } : { mag: null, body: null, full: src };
}
function npgMag() { let M = NPG.mags.find(q => !q.on) || null; if (!M && NPG.mags.length < 14) { M = { g: new THREE.Mesh(UNIT, KM.poly), v: new THREE.Vector3(), on: false }; M.g.castShadow = true; M.g.visible = false; scene.add(M.g); NPG.mags.push(M); } if (!M) { M = NPG.mags.filter(q => !q.held).sort((a, b) => b.t - a.t)[0]; if (!M) return null; } if (M.g.parent !== scene) scene.add(M.g); M.on = true; M.held = null; M.t = 0; M.rest = false; M.g.visible = true; return M; }
function npgMagDrop(M, x, y, z, q, vx, vz, fl) { M.held = null; M.t = 0; M.rest = false; M.g.position.set(x, y, z); M.g.quaternion.copy(q); M.v.set(vx || 0, -.4, vz || 0); M.w = rand(-5, 5); M.fl = fl; }
function npgMagsTick(dt) { for (const M of NPG.mags) { if (!M.on || M.held) continue; M.t += dt; if (M.t > 14) { M.on = false; M.g.visible = false; continue; } if (M.rest) continue; M.v.y -= 9.8 * dt; M.g.position.addScaledVector(M.v, dt); M.g.rotateX(M.w * dt); if (M.g.position.y < M.fl + .02) { if (M.v.y < -1.2) { M.v.y *= -.22; M.v.x *= .5; M.v.z *= .5; M.w *= .4; AU.at(M.g.position.x, M.fl, M.g.position.z, () => { AU.tone(310, .03, 'square', .04); AU.tone(1250, .025, 'triangle', .03, .01); }); } else { M.rest = true; M.g.position.y = M.fl + .013; M.g.rotation.set(0, M.t * 7, Math.PI / 2); } } } }

// ---------- the rig: where each skeleton's palm, fingers and fingernails point ----------
const NPG_F = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
function npgFinger(m, side, f, k) { const B = m.bones, r = m.rerig; if (!r) return m.B(side + '_Finger' + f + (k ? k : '')); return B[NPG_F[f].toLowerCase() + '_0' + (k + 1) + '_' + side.toLowerCase()] || B[(side === 'L' ? 'Left' : 'Right') + 'Hand' + NPG_F[f] + (k + 1)] || null; }
function npgRig(m) {
  const out = {}; for (const side of ['L', 'R']) { const H = side === 'L' ? m.armL[2] : m.armR[2]; if (!H) return null; const i1 = npgFinger(m, side, 1, 0), m1 = npgFinger(m, side, 2, 0), p1 = npgFinger(m, side, 4, 0), R = out[side] = { F: new THREE.Quaternion(), len: .09, fing: null };
    if (!i1 || !p1 || !m1 || i1.parent !== H || p1.parent !== H) { /* no finger bones: the palm faces the way the arm hangs */ const f = (i1 ? i1.position : H.position).clone().normalize(), u = new THREE.Vector3(0, 0, -1); if (Math.abs(f.z) > .8) u.set(0, 1, 0); if (i1) R.ml = i1.position.length(); R.F.copy(_ghq([f.x, f.y, f.z], [u.x, u.y, u.z])); R.blind = !i1; if (i1) { R.fing = []; const src = npgRest(m), x = new THREE.Vector3(1, 0, 0).applyQuaternion(R.F), q = new THREE.Quaternion(); for (let j = 0; j < 3; j++) { const b = npgFinger(m, side, 1, j); if (!b) break; const rq = src[b.name] || b.quaternion.clone(); q.multiply(rq); R.fing.push({ b, rq, ax: x.clone().applyQuaternion(q.clone().invert()), k: 2, j }); } } continue; }
    const f = m1.position.clone().normalize(), ac = i1.position.clone().sub(p1.position), u = (side === 'L' ? ac.clone().cross(f) : f.clone().cross(ac)).normalize(); R.F.copy(_ghq([f.x, f.y, f.z], [u.x, u.y, u.z])); R.ml = m1.position.length();
    /* each finger joint's rest turn, and the axis it bends about in its own frame */
    const x = new THREE.Vector3(1, 0, 0).applyQuaternion(R.F), tx = new THREE.Vector3(side === 'L' ? .62 : -.62, -.1, .78).normalize(), src = npgRest(m); R.fing = []; for (let k = 0; k < 5; k++) { const q = new THREE.Quaternion(); for (let j = 0; j < 3; j++) { const b = npgFinger(m, side, k, j); if (!b) break; const rq = src[b.name] || b.quaternion.clone(); q.multiply(rq); const ax = (k ? x.clone() : x.clone().multiplyScalar(.55).addScaledVector(u, side === 'L' ? .8 : -.8).normalize()).applyQuaternion(q.clone().invert()); R.fing.push({ b, rq, ax, k, j }); } } }
  return out;
}
/* rest turns come from the loaded model, not from whatever the animation is doing now */
const _npgRest = {}; function npgRest(m) { if (_npgRest[m.name]) return _npgRest[m.name]; const o = {}, src = m.rerig ? ASSETS.people[m.name] && ASSETS.people[m.name].scene : ASSETS.avatars[m.name] && ASSETS.avatars[m.name].scene; if (src) src.traverse(b => { if (b.isBone) o[b.name] = b.quaternion.clone(); }); return _npgRest[m.name] = o; }
/* joint bends per finger [thumb, index, middle, ring, little] x [1st, 2nd, 3rd] */
const NPG_HOLD = { grip: [.5, .6, .5, .12, .2, .1, 1.0, 1.25, .7, 1.05, 1.25, .7, 1.1, 1.2, .7], fire: [.5, .6, .5, .5, .85, .45, 1.0, 1.25, .7, 1.05, 1.25, .7, 1.1, 1.2, .7], cup: [.05, .1, .1, .5, .8, .45, .55, .85, .45, .6, .85, .45, .65, .85, .45], wrap: [.15, .2, .2, .85, 1.1, .6, .9, 1.1, .6, .95, 1.1, .6, 1.0, 1.1, .6], pull: [.3, .4, .3, .75, 1.2, .6, .8, 1.25, .6, .9, 1.3, .6, 1.0, 1.3, .6] };
function npgFingers(R, pose) { if (!R.fing) return; const h = NPG_HOLD[pose]; for (const f of R.fing) f.b.quaternion.copy(f.rq).multiply(_nq[9].setFromAxisAngle(f.ax, -h[f.k * 3 + f.j])); }

// ---------- two-bone arm ----------
const npgWorldQ = (b, q) => { b.parent.getWorldQuaternion(_nq[7]); b.quaternion.copy(_nq[7].invert().multiply(q)); b.updateMatrixWorld(true); };
/* shoulder, elbow, wrist to a point, the elbow pushed toward `pole` (all world) */
function npgArm(ch, t, pole) {
  const [U, F, H] = ch, a = U.getWorldPosition(_n[0]), b = F.getWorldPosition(_n[1]), c = H.getWorldPosition(_n[2]), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = _n[3].subVectors(t, a), D = clamp(d.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .995); d.normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const p = _n[4].subVectors(pole, a); p.addScaledVector(d, -p.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, -1, 0); p.normalize(); const e = _n[5].copy(a).addScaledVector(d, x).addScaledVector(p, h), w = _n[6].copy(a).addScaledVector(d, D);
  _nq[8].setFromUnitVectors(_n[7].subVectors(b, a).normalize(), _n[8].subVectors(e, a).normalize()); rotBoneWorld(U, _nq[8]); F.getWorldPosition(b); H.getWorldPosition(c); _nq[8].setFromUnitVectors(_n[7].subVectors(c, b).normalize(), _n[8].subVectors(w, b).normalize()); rotBoneWorld(F, _nq[8]); }

// ---------- what the gun does ----------
const npgS = (a, b, u) => { u = clamp((u - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function npgHands(info, id) { /* palm places and turns in the gun's frame, once per gun */
  if (info.npg) return info.npg; const g = info.grip, f = info.fore, p = info.kind === 'pistol', s = Math.sin(.25), c = Math.cos(.25), A = NPG_GUN[id] || NPG_GUN.m4; return info.npg = { A, rq: _ghq([-.2, -s, -c], [.98, 0, -.2]), rp: new THREE.Vector3(g[0] + .03, g[1] + .016, g[2] + (p ? .02 : .026)), lq: p ? _ghq([.3, -s - .1, -c], [-.95, -.1, -.3]) : _ghq([.62, .15, -.76], [-.3, -.95, 0]), lp: p ? new THREE.Vector3(g[0] - .034, g[1] - .008, g[2] + .01) : new THREE.Vector3(f[0] - .02, f[1] - .042, f[2] + .02),
    mq: _ghq([.25, .1, -1], [-1, -.1, -.25]), mp: new THREE.Vector3(A.m[0] - .03, A.m[1] - (p ? .05 : .11), A.m[2] + .03), cq: _ghq([.7, -.1, -.7], [-.25, .95, -.15]), cp: new THREE.Vector3(A.c[0] - .035, A.c[1] + .022, A.c[2] + .07) }; }
function npgId(m) { if (m.npgId) return m.npgId; for (const k in GUNCACHE) if (k.endsWith(':n') && GUNCACHE[k].geos.poly && m.gun.children.some(o => o.geometry === GUNCACHE[k].geos.poly)) return m.npgId = k.slice(0, -2); return m.npgId = 'm4'; }
function npgClick(a, f, v) { if (Math.hypot(a.x - camera.position.x, a.z - camera.position.z) < 30) AU.at(a.x, (a.y || 0) + 1.3, a.z, () => { AU.tone(f, .018, 'square', .07 * v); AU.tone(f * .42, .03, 'triangle', .06 * v, .012); }); }
function npgBody(m, id, out) { const G_ = NPG.geo[id]; if (!G_ || !G_.body) return; const o = m.npgMesh || (m.npgMesh = m.gun.children.find(q => q.geometry === G_.full)); if (o) o.geometry = out ? G_.body : G_.full; }

/* the reload clock: it always takes the same time for the same gun, and the steps happen on it */
function npgReload(a, N, id, dt, near) {
  const A = NPG_GUN[id] || NPG_GUN.m4; if (!(a.reloadT > 0)) { if (N.rl) { npgBody(a.m, id, false); if (N.rl.mag) { N.rl.mag.on = false; N.rl.mag.held = null; N.rl.mag.g.visible = false; } N.rl = null; } return 0; }
  if (!N.rl) { N.rl = { d: A.t, last: -1 }; a.reloadT = A.t; if (near) npgParts(id); } const R = N.rl; if (a.reloadT === R.last) { a.reloadT -= dt; if (a.reloadT <= 0 && a.wpn) a.mag = a.wpn.mag; } R.last = a.reloadT;
  const u = clamp(1 - a.reloadT / R.d, 0, 1) * 1.9; R.u = u; const g = a.m.gun; if (u >= .4 && !R.out) { R.out = true; npgClick(a, 1500, .8); if (near) { const P_ = npgParts(id), M = P_ && P_.mag && npgMag(); npgBody(a.m, id, true); if (M) { M.g.geometry = P_.mag; g.updateWorldMatrix(true, false); g.localToWorld(_n[9].fromArray(A.m)); g.getWorldQuaternion(_nq[6]); npgMagDrop(M, _n[9].x, _n[9].y, _n[9].z, _nq[6], rand(-.2, .2), rand(-.2, .2), floorY(a.x, a.z, a.y || 0)); } } }
  if (u >= .74 && !R.got && near) { R.got = true; const P_ = npgParts(id), M = P_ && P_.mag && npgMag(); if (M) { M.g.geometry = P_.mag; M.held = a; R.mag = M; } } if (u >= 1.25 && !R.in) { R.in = true; npgClick(a, 2100, 1); npgBody(a.m, id, false); if (R.mag) { R.mag.on = false; R.mag.held = null; R.mag.g.visible = false; R.mag = null; } } if (u >= 1.58 && !R.rack) { R.rack = true; npgClick(a, 2600, 1.2); if (near) { AU.at(a.x, 1.3, a.z, () => AU.tone(900, .03, 'square', .05, .05)); } }
  return u; }
/* a punch or a fall ends it: whatever is in the hand is dropped, and the gun is as empty as it was */
function npcReloadCancel(a) { if (!a || !a.m || !(a.reloadT > 0)) return; const N = a.m.npg, R = N && N.rl; a.reloadT = 0; a.fireCd = Math.max(a.fireCd || 0, .7); if (!R) return; if (R.out && !R.in) a.mag = 0; if (R.mag) { const g = R.mag.g; npgMagDrop(R.mag, g.position.x, g.position.y, g.position.z, _nq[6].copy(g.quaternion), rand(-.8, .8), rand(-.8, .8), floorY(a.x, a.z, a.y || 0)); R.mag = null; } npgBody(a.m, npgId(a.m), false); N.rl = null; a.rlCut = (a.rlCut || 0) + 1; }

function npgPose(a, dt) {
  const m = a.m, G_ = m.gun; if (!G_ || !G_.visible || !a.alive || a.downed || !m.armR[2] || !m.armL[2] || a.sitK > .5) return; if (!m.npgRig) { m.npgRig = npgRig(m) || 'none'; } if (m.npgRig === 'none') return;
  const info = m.gunInfo, id = npgId(m), pist = info.kind === 'pistol', N = m.npg || (m.npg = { k: 0, p: 0, rec: 0, c: {} }), dx = a.x - camera.position.x, dz = a.z - camera.position.z, d2 = dx * dx + dz * dz, near = d2 < NPG.FAR2; N.near = near;
  const u = npgReload(a, N, id, dt, near), re = u > 0 ? npgS(0, .35, u) * (1 - npgS(1.55, 1.9, u)) : 0; N.k += ((a.aiming ? 1 : 0) - N.k) * (1 - Math.exp(-dt * 11)); if (a.aiming && N.k > .995) N.k = 1; N.rec = Math.max(0, N.rec - dt * 9);
  /* how high they aim: your chest; when they're only trying to stop you, a leg or a shoulder */
  let want = 0; const q = a.aimAt && a.aimAt[3] > G.time ? a.aimAt : null, T = !q && a.target && a.target.alive !== false ? a.target : null; if (a.aiming && (q || T)) { const X = q ? q[0] : T.x, Z = q ? q[2] : T.z, low = T === P && (a.team === 'police' || a.team === 'guard') && typeof nonLethal === 'function' && nonLethal(), Y = q ? q[1] : T === P ? (low ? (P.y || 0) + (a.id % 2 ? .55 : 1.3) : camera.position.y - .3) : (T.y || 0) + 1.25 * ckf(T); want = clamp(Math.atan2(Y - ((a.y || 0) + m.spine.position.y + .42), Math.max(.8, Math.hypot(X - a.x, Z - a.z))), -.75, .75); } N.p += (want - N.p) * (1 - Math.exp(-dt * 9));
  /* far away: the last solved arms, no solving */
  const key = (a.aiming ? 'a' : 'r') + (m.state === 'crouch' ? 'c' : ''), C = N.c[key]; if (!near && C && Math.abs(N.k - (a.aiming ? 1 : 0)) < .05) { [...m.armR, ...m.armL].forEach((b, i) => b.quaternion.copy(C.q[i])); G_.position.copy(C.p); G_.quaternion.copy(C.g); return; }
  NPG.solved++; const H = npgHands(info, id), sy = m.spine.position.y, k = N.k * (1 - re), run = a.moveSpd > 2.7 ? 1 : 0, sway = a.moveSpd > .3 ? Math.sin(G.time * (run ? 11 : 6.5) + a.id) * (run ? .014 : .006) : Math.sin(G.time * 1.5 + a.id) * .003;
  /* chest first: a share of the lean goes through the spine */
  _rgt.set(Math.cos(a.h), 0, -Math.sin(a.h)); const lean = -N.p * k * .5 + (k > .5 ? .05 : 0) - N.rec * .02; for (const b of [m.B('Spine1'), m.B('Spine2')]) if (b) { _nq[0].setFromAxisAngle(_rgt, lean); rotBoneWorld(b, _nq[0]); }
  /* the gun: low ready → aiming → tipped up in front of the chest for a reload */
  const L = (i, r, ai, rl) => lerp(lerp(r[i], ai[i], k), rl[i], re), A_ = pist ? [-.03, .5, .46] : [-.1, .43, .3], R_ = pist ? [-.03, .2, .36] : [-.1, .2, .26], X_ = pist ? [-.05, .36, .34] : [-.11, .3, .27], pit = lerp(lerp(pist ? -.75 : -.62, N.p, k), pist ? .5 : .32, re) + N.rec * .05, yaw = lerp(lerp(pist ? .1 : .42, 0, k), .22, re), rol = -.44 * re; _n[10].set(L(0, R_, A_, X_), L(1, R_, A_, X_) + sway, L(2, R_, A_, X_) - N.rec * .035); if (k > .01) { const py = .4, y = _n[10].y - py, z = _n[10].z, p = N.p * k; _n[10].y = py + y * Math.cos(p) + z * Math.sin(p); _n[10].z = z * Math.cos(p) - y * Math.sin(p); }
  const gq = _nq[1].setFromEuler(_ne.set(pit, Math.PI + yaw, rol, 'YXZ')), gw = _nq[2].setFromAxisAngle(UPV, a.h).multiply(gq); const gp = _n[11].copy(_n[10]); gp.y += sy; gp.applyAxisAngle(UPV, a.h); gp.x += a.x; gp.y += a.y || 0; gp.z += a.z;
  /* right arm to the grip, palm onto it; then the gun goes wherever that hand really is */
  const rr = m.npgRig.R, hs = (rl) => { const s = rl.ws || (rl.ws = rl.ml ? clamp(rl.ml * m.armR[2].getWorldScale(_n[12]).x / .107, .7, 1.1) : 1); return .068 * s; }; const wr = _n[12].set(0, 0, hs(rr)).applyQuaternion(H.rq).add(H.rp), wp = _n[13].copy(wr).applyQuaternion(gw).add(gp), pole = _n[9].set(-.55, sy - .35, -.25 + .2 * k).applyAxisAngle(UPV, a.h); pole.x += a.x; pole.y += a.y || 0; pole.z += a.z; npgArm(m.armR, wp, pole); if (!rr.blind) npgWorldQ(m.armR[2], _nq[3].copy(gw).multiply(H.rq).multiply(_nq[4].copy(rr.F).invert()));
  m.armR[2].getWorldPosition(wp); gp.copy(wr).applyQuaternion(gw).negate().add(wp); m.spine.updateMatrixWorld(true); G_.position.copy(gp); m.spine.worldToLocal(G_.position); m.spine.getWorldQuaternion(_nq[4]); G_.quaternion.copy(_nq[4].invert().multiply(gw)); G_.updateMatrixWorld(true); npgFingers(rr, N.rec > 0 || a.aiming && a.targetVis && !re ? 'fire' : 'grip');
  /* left arm: on the gun, or through the reload */
  const ll = m.npgRig.L, lp = _n[10].copy(H.lp), lq = _nq[5].copy(H.lq); let hold = pist ? 'wrap' : 'cup', belt = 0; if (u > 0) { const toMag = npgS(.05, .38, u), down = npgS(.45, .74, u) * (1 - npgS(.8, 1.18, u)), toCh = npgS(1.28, 1.48, u), pull = npgS(1.48, 1.57, u) * (1 - npgS(1.58, 1.64, u)) * .05, back = npgS(1.64, 1.88, u); lp.lerp(H.mp, toMag); lq.slerp(H.mq, toMag); lp.lerp(H.cp, toCh); lq.slerp(H.cq, toCh); lp.z += pull; lp.lerp(H.lp, back); lq.slerp(H.lq, back); belt = down; hold = back > .5 ? hold : toCh > .4 ? 'pull' : toMag > .5 ? 'wrap' : hold; }
  const lw = _nq[6].copy(gw).multiply(lq), t = _n[12].set(0, 0, hs(ll)).applyQuaternion(lq).add(lp).applyQuaternion(gw).add(gp); if (belt > 0) { const b = _n[13].set(.2, sy - .08, .13).applyAxisAngle(UPV, a.h); b.x += a.x; b.y += a.y || 0; b.z += a.z; t.lerp(b, belt); _nq[3].setFromAxisAngle(UPV, a.h).multiply(_nq[0].setFromEuler(_ne.set(-1.2, Math.PI, -.5, 'YXZ'))); lw.slerp(_nq[3], belt); }
  pole.set(.5, sy - .4, .05).applyAxisAngle(UPV, a.h); pole.x += a.x; pole.y += a.y || 0; pole.z += a.z; npgArm(m.armL, t, pole); if (!ll.blind) npgWorldQ(m.armL[2], _nq[3].copy(lw).multiply(_nq[4].copy(ll.F).invert())); npgFingers(ll, hold);
  /* the fresh magazine travels in that hand */
  const M = N.rl && N.rl.mag; if (M) { m.armL[2].getWorldPosition(t); const o = _n[13].copy(H.mp); o.z += hs(ll) - .0; o.applyQuaternion(gw); M.g.quaternion.copy(gw); _n[9].fromArray(H.A.m).applyQuaternion(gw).sub(o).add(t); M.g.position.copy(_n[9]); }
  if (!u && Math.abs(N.k - (a.aiming ? 1 : 0)) < .02) { const c = N.c[key] || (N.c[key] = { q: [0, 1, 2, 3, 4, 5].map(() => new THREE.Quaternion()), p: new THREE.Vector3(), g: new THREE.Quaternion() }); [...m.armR, ...m.armL].forEach((b, i) => c.q[i].copy(b.quaternion)); c.p.copy(G_.position); c.g.copy(G_.quaternion); }
}

// ---------- hook-up ----------
/* three.js hides a mesh whose bounding sphere (taken standing, and only round that one part) is out of view: a body on the floor vanished when you looked down at it. One sphere for the whole person, standing or lying */
function bodySpheres(g) { g.updateMatrixWorld(true); const o0 = g.getWorldPosition(new THREE.Vector3()); g.traverse(o => { if (!o.isSkinnedMesh || o.geometry.userData.lie) return; o.geometry.userData.lie = true; const k = o.getWorldScale(new THREE.Vector3()).x || 1; o.geometry.boundingSphere = new THREE.Sphere(o.worldToLocal(new THREE.Vector3(o0.x, o0.y + .7, o0.z)), 2.1 / k); }); }
{ const _ma = makeAvatar; makeAvatar = function (n, l) { const m = _ma(n, l); if (m && m.gun) m.ownIK = true; if (m) bodySpheres(m.g); return m; };
  const _aa = animateAvatar; animateAvatar = function (a, dt) { _aa(a, dt); if (a.m.gun && !a.rl) npgPose(a, dt); };
  /* shots: from the real muzzle, the case out of the real port, and the gun kicks */
  const _am = actorMuzzle; actorMuzzle = function (a) { const v = _am(a); NPG.sh = a; NPG.mx = v.x; if (a.m.npg) a.m.npg.rec = 1; return v; };
  const _fc = fxCasing; fxCasing = function (x, y, z, yaw, big) { const a = NPG.sh; if (a && a.m && a.m.gun && x === NPG.mx) { NPG.sh = null; const I = NPG_GUN[npgId(a.m)] || NPG_GUN.m4; a.m.gun.localToWorld(_n[9].fromArray(I.e)); return _fc(_n[9].x, _n[9].y, _n[9].z, a.h + Math.PI, a.m.gunInfo.kind !== 'pistol'); } return _fc(x, y, z, yaw, big); };
  const _mh = meleeHit; meleeHit = function (a, m, fx, fz) { if (a && a.m) npcReloadCancel(a); return _mh(a, m, fx, fz); };
  const _lr = liveRag; liveRag = function (a, dx, dz, p, d) { npcReloadCancel(a); return _lr(a, dx, dz, p, d); };
  const _da = damageActor; damageActor = function (a, d, s) { const r = _da(a, d, s); if (a && a.m && (!a.alive || a.downed)) npcReloadCancel(a); return r; };
  const _st = step; step = function (dt) { _st(dt); npgMagsTick(Math.min(dt, .05)); }; }
/* nowhere to hide while reloading: keep moving sideways, and turn back at a wall */
function reloadStrafe(a, t, run, dt) { a.crouch = Math.max(0, a.crouch - dt * 3); const h = Math.atan2(t.x - a.x, t.z - a.z), s = a.rlSide || (a.rlSide = Math.random() < .5 ? 1 : -1), x = a.x, z = a.z; aiMove(a, a.x + Math.cos(h) * s * 2, a.z - Math.sin(h) * s * 2, run * .55, dt); if (Math.hypot(a.x - x, a.z - z) < run * .55 * dt * .3) a.rlSide = -s; a.h += angWrap(h - a.h) * Math.min(1, dt * 10); }
