'use strict';
// ======================================================================
//  Your own arms: real scanned hands (cut from a Renderpeople character by tests/tools/armcut.py, CC-BY 4.0), each with a forearm
//  and fifteen finger joints, a sleeve rolled up to the middle of the forearm, and named finger poses that blend into each other.
//  Everything first-person uses them: bare hands, fists, the steering wheel, guns, the keycard, lock picks, searching, handcuffs.
//  Hand frame: -z along the fingers, +y out of the back of the hand, metres. For guns the fingers are closed until they touch the
//  gun's real surface (graspFit), so each weapon gets its own grip.
// ======================================================================
const HAND = { ok: false, src: [], mats: {}, sleeveGeo: {}, grasp: {} };
const HAND_Z = .068; /* the wrist sits this far behind the middle of the palm, which is what poses are given for */
const _hdA = new THREE.Vector3(), _hdB = new THREE.Vector3(), _hdC = new THREE.Vector3(), _hdQ = new THREE.Quaternion(), _hdQ2 = new THREE.Quaternion(), _hdM = new THREE.Matrix4(), _hdE = new THREE.Euler();

function loadHands(gl, start, done) { start(); gl.load('assets/models/fp_arms.glb', g => { try { handPrep(g.scene); } catch (e) { console.warn('hands', e); } done(); }, undefined, () => done()); }
const hdBasis = (d, up) => { const z = d.clone().negate().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
function handPrep(scene) {
  scene.traverse(o => { if (!o.isMesh) return; const i = /_r$/.test(o.name) ? 1 : 0, rest = o.userData.rest.map(a => new THREE.Vector3().fromArray(a)), tips = o.userData.tips.map(a => new THREE.Vector3().fromArray(a)), sx = i ? -1 : 1, Y = new THREE.Vector3(0, 1, 0);
    const q = [new THREE.Quaternion(), hdBasis(rest[1].clone().negate(), Y)], p = [new THREE.Vector3(), new THREE.Vector3()]; /* the forearm turns about the wrist and looks (+z) at the elbow */
    for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) { const b = 2 + f * 3 + k, to = k < 2 ? rest[b + 1] : tips[f]; p[b] = rest[b]; q[b] = hdBasis(to.clone().sub(rest[b]), f ? Y : new THREE.Vector3(sx * .78, .62, 0)); }
    const inv = p.map((v, b) => new THREE.Matrix4().compose(v, q[b], new THREE.Vector3(1, 1, 1)).invert()), par = b => b < 2 ? -1 : (b - 2) % 3 ? b - 1 : 0, loc = p.map((v, b) => { const a = par(b); if (a < 0) return { p: v, q: q[b] }; const qi = q[a].clone().invert(); return { p: v.clone().sub(p[a]).applyQuaternion(qi), q: qi.clone().multiply(q[b]) }; });
    o.geometry.computeBoundingSphere(); HAND.src[i] = { geo: o.geometry, rest, tips, inv, par, loc, qf: q[1] }; if (!HAND.skin) { HAND.skin = o.material; } });
  const m0 = HAND.skin; for (const t of [m0.map, m0.normalMap]) if (t) t.anisotropy = 4; HAND.ok = !!(HAND.src[0] && HAND.src[1]);
}
/* skin: warm, slightly moist; on the lighter settings the plain version of the same */
function handMats(outfit) {
  if (HAND.mats[outfit]) return HAND.mats[outfit]; const o = OUTFITS[outfit] || OUTFITS.uniform, m0 = HAND.skin, fine = typeof QUALITY === 'undefined' || QUALITY.cur === 'high' || QUALITY.cur === 'mid', T = fine ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  let skin = HAND.bare; if (!skin) { skin = HAND.bare = new T({ map: m0.map, normalMap: m0.normalMap, roughness: .55, metalness: 0, skinning: true, color: 0xfff1e6, envMapIntensity: .55 }); skin.normalScale.set(.75, .75); if (fine) { skin.clearcoat = .08; skin.clearcoatRoughness = .5; } }
  if (outfit === 'hazmat') { skin = new THREE.MeshStandardMaterial({ color: 0x1d2b26, normalMap: m0.normalMap, roughness: .42, metalness: 0, skinning: true, envMapIntensity: .6 }); skin.normalScale.set(.3, .3); } /* rubber gloves */
  if (!HAND.weave) { HAND.weave = ctex(128, 128, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); for (let a = 0; a < 32; a++) for (let b = 0; b < 32; b++) { const on = (a + b) % 4 < 2, v = (on ? 168 : 84) + ((a * 37 + b * 91) % 23) - 11; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(a * 4, b * 4, on ? 4 : 3, on ? 3 : 4); } }); HAND.weave.wrapS = HAND.weave.wrapT = THREE.RepeatWrapping; HAND.weave.encoding = THREE.LinearEncoding; HAND.weave.anisotropy = 4; }
  const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.sleeve).convertSRGBToLinear().multiplyScalar(1.5), roughness: outfit === 'hazmat' ? .5 : .85, metalness: 0, bumpMap: HAND.weave, bumpScale: outfit === 'hazmat' ? .0003 : .0011, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: .5 });
  return HAND.mats[outfit] = { skin, cloth, shirt: HAND.shirt || (HAND.shirt = new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: .85, side: THREE.DoubleSide, vertexColors: true })) };
}
/* a sleeve fitted round the real forearm: rolled to mid-forearm, or down to the wrist (suit, hazmat) */
function sleeveGeo(i, from, pad, roll) {
  const key = i + '|' + from + '|' + pad + '|' + roll; if (HAND.sleeveGeo[key]) return HAND.sleeveGeo[key]; const S = HAND.src[i], g = S.geo, P0 = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, qi = S.qf.clone().invert(), pts = [], v = new THREE.Vector3();
  for (let k = 0; k < P0.count; k++) { let w = 0; for (const [a, b] of [[J.getX(k), W.getX(k)], [J.getY(k), W.getY(k)], [J.getZ(k), W.getZ(k)], [J.getW(k), W.getW(k)]]) if (a === 1) w += b; if (w > .3) { v.fromBufferAttribute(P0, k).applyQuaternion(qi); pts.push([v.x, v.y, v.z]); } }
  const mvS = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const N = 22, base = (z, a) => { const zz = Math.min(z, .235), c = Math.cos(a), s = Math.sin(a); let m = .02; for (const p of pts) if (Math.abs(p[2] - zz) < .026) { const d = p[0] * c + p[1] * s; if (d > m) m = d; } return lerp(m, .056, mvS((z - .2) / .2)) + (z > .3 ? (z - .3) * .03 : 0); };
  const rows = [], row = (z, r, c) => rows.push([z, r, c]); /* [distance from the wrist, how far off the skin, shade] */
  if (roll) { row(from + .012, .0005, .45); row(from + .002, .002, .55); row(from, .0055, .85); row(from + .003, .0092, 1.05); row(from + .014, .0108, 1.08); row(from + .027, .0104, 1.05); row(from + .0335, .0088, .8); row(from + .0345, .006, .42); row(from + .0365, .0068, .6); row(from + .039, .0092, 1); row(from + .052, .0098, 1.04); row(from + .066, .0094, .98); row(from + .0705, .007, .62); row(from + .0715, .0044, .42); row(from + .08, .0056, .85); }
  else { row(from + .01, .001, .45); row(from, .003, .7); row(from + .002, .0052, 1); row(from + .018, .0056, 1.04); row(from + .024, .005, .8); }
  for (let z = rows[rows.length - 1][0] + .022; z < .64; z += z < .34 ? .022 : .05) row(z, .0062, 1);
  const pos = [], uv = [], col = [], ix = []; rows.forEach(([z, off, sh], r) => { const loose = mvS((z - from - (roll ? .075 : .025)) / .05); for (let k = 0; k <= N; k++) { const a = k / N * TAU, f = loose * (.0026 * Math.sin(z * 120 + Math.sin(a * 2 + 1) * 2.4 + i) + .0018 * Math.sin(z * 61 + a * 3) + .002 * Math.sin(a * 5 + z * 40)), q = base(z, a) + off + pad * loose + f; pos.push(Math.cos(a) * q, Math.sin(a) * q, z); uv.push(k / N * 7, z * 26); const c = clamp(sh * (1 + f * 55), .3, 1.2); col.push(c, c, c); if (r && k < N) { const A = (r - 1) * (N + 1) + k, B = A + N + 1; ix.push(A, A + 1, B, A + 1, B + 1, B); } } });
  const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G_.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G_.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G_.setIndex(ix); G_.computeVertexNormals();
  const n = G_.attributes.normal; for (let r = 0; r < rows.length; r++) { const a = r * (N + 1), b = a + N; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return HAND.sleeveGeo[key] = G_;
}

// ---------- finger poses ----------
/* index, middle, ring, little: [knuckle, middle joint, end joint, spread toward the thumb]; then the thumb: base [fold across, swing away, twist], middle joint, end joint. Radians, positive = closing */
const POSES = {
  open: [.28, .32, .18, .05, .34, .4, .22, 0, .4, .46, .25, -.04, .46, .5, .28, -.1, .05, .1, 0, .12, .15], /* relaxed, by your side */
  rest: [.5, .7, .4, .03, .62, .8, .45, 0, .72, .88, .48, -.02, .8, .95, .5, -.05, .25, .0, -.1, .28, .3], /* hanging loose, fingers a little curled */
  splay: [.02, .1, .06, .14, .0, .1, .06, .02, .02, .12, .07, -.1, .06, .16, .09, -.24, -.12, .42, 0, .0, .0], /* hands up, pushing off */
  jog: [.95, 1.2, .6, .02, 1.02, 1.25, .62, 0, 1.08, 1.28, .62, 0, 1.12, 1.25, .62, .01, .5, -.1, -.35, .5, .6], /* loosely closed, as you hold them running */
  fist: [1.42, 1.72, 1.0, .0, 1.45, 1.74, 1.0, 0, 1.48, 1.72, 1.0, 0, 1.5, 1.66, 1.0, .02, .62, -.18, -.5, .62, .78], /* thumb across the middle joints */
  point: [.06, .12, .08, .0, 1.2, 1.55, .9, 0, 1.3, 1.6, .9, 0, 1.35, 1.6, .9, 0, .5, -.05, -.3, .5, .5],
  wheel: [.78, 1.12, .62, .02, .82, 1.14, .62, 0, .86, 1.16, .62, 0, .92, 1.18, .62, 0, .1, .1, .1, .05, .1], /* round the rim, thumb up along it */
  hook: [.55, 1.2, .7, 0, .58, 1.24, .7, 0, .62, 1.26, .7, 0, .66, 1.28, .7, 0, .2, .2, 0, .2, .2], /* a door handle, the top of a wall */
  grab: [1.05, 1.45, .8, .03, 1.1, 1.48, .8, 0, 1.15, 1.5, .8, 0, 1.2, 1.5, .8, 0, .5, .05, -.3, .4, .5], /* a fistful of collar */
  pinch: [.72, .78, .3, .0, .95, 1.0, .5, 0, 1.15, 1.2, .6, 0, 1.25, 1.3, .6, 0, .42, .0, -.25, .25, .1], /* a card, a pick */
  mag: [.5, .75, .4, .02, .55, .8, .4, 0, .6, .82, .4, 0, .68, .85, .4, 0, .35, .3, 0, .2, .25],
};
/* one arm. i: 0 left, 1 right. Returns { hand, pose(name or 21 numbers, how far), elbow(x, y, z in the hand's parent), show } */
function makeArm(i, outfit) {
  outfit = outfit || P.outfit || 'uniform'; const S = HAND.src[i], M = handMats(outfit), hand = new THREE.Group(), rig = new THREE.Group(), long = outfit === 'hazmat' || outfit === 'suit', bones = S.loc.map((l, b) => { const o = new THREE.Bone(); o.position.copy(l.p); o.quaternion.copy(l.q); return o; }); rig.position.z = HAND_Z; hand.add(rig);
  bones.forEach((b, k) => S.par(k) < 0 ? rig.add(b) : bones[S.par(k)].add(b)); const mesh = new THREE.SkinnedMesh(S.geo, M.skin); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; rig.add(mesh); mesh.bindMode = 'attached'; mesh.bind(new THREE.Skeleton(bones, S.inv.map(m => m.clone())), new THREE.Matrix4());
  const sl = new THREE.Mesh(sleeveGeo(i, long ? .052 : .118, outfit === 'hazmat' ? .007 : outfit === 'suit' ? .004 : .0015, !long), M.cloth); sl.castShadow = sl.receiveShadow = true; sl.frustumCulled = false; bones[1].add(sl); if (outfit === 'suit') { const c = new THREE.Mesh(sleeveGeo(i, .04, 0, false), M.shirt); c.frustumCulled = false; c.scale.set(.97, .97, 1); bones[1].add(c); }
  const A = { i, hand, rig, bones, mesh, sleeve: sl, cur: POSES.open.slice(), s: i ? 1 : -1 };
  A.apply = () => { const c = A.cur, L = S.loc, s = i ? 1 : -1; for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { const b = 5 + f * 3 + k; bones[b].quaternion.copy(L[b].q).multiply(_hdQ.setFromEuler(_hdE.set(-c[f * 4 + k], k ? 0 : c[f * 4 + 3] * s, 0, 'YXZ'))); }
    bones[2].quaternion.copy(L[2].q).multiply(_hdQ.setFromEuler(_hdE.set(-c[16], c[17] * s, c[18] * s, 'YXZ'))); bones[3].quaternion.copy(L[3].q).multiply(_hdQ.setFromEuler(_hdE.set(-c[19], 0, 0))); bones[4].quaternion.copy(L[4].q).multiply(_hdQ.setFromEuler(_hdE.set(-c[20], 0, 0))); };
  A.pose = (p, k) => { p = typeof p === 'string' ? POSES[p] : p; if (!p) return A; k = k == null ? 1 : k; let d = 0; for (let n = 0; n < 21; n++) { const e = (p[n] - A.cur[n]) * k; A.cur[n] += e; d += Math.abs(e); } if (d > 1e-4 || !A.did) { A.did = true; A.apply(); } return A; };
  /* the forearm runs from the wrist to the elbow and rolls with the hand, so the wrist never wrings */
  A.elbow = (x, y, z) => { _hdQ2.copy(hand.quaternion).invert(); _hdA.set(x, y, z).sub(hand.position).divideScalar(hand.scale.x || 1).applyQuaternion(_hdQ2); _hdA.z -= HAND_Z; if (_hdA.lengthSq() < 1e-6) return A; _hdA.normalize(); _hdB.set(0, 1, 0).addScaledVector(_hdA, -_hdA.y); if (_hdB.lengthSq() < .09) _hdB.addScaledVector(_hdC.set(0, 0, -Math.sign(_hdA.y)).addScaledVector(_hdA, Math.sign(_hdA.y) * _hdA.z), .6); _hdB.normalize(); _hdC.crossVectors(_hdB, _hdA); bones[1].quaternion.setFromRotationMatrix(_hdM.makeBasis(_hdC, _hdB, _hdA)); return A; };
  A.pose('open'); return A;
}
/* an arm that is simply placed: position, turn, elbow, pose */
function placeArm(parent, i, pos, rot, elbow, pose, outfit) { const A = makeArm(i, outfit); A.hand.position.fromArray(pos); if (rot.isQuaternion) A.hand.quaternion.copy(rot); else A.hand.rotation.set(rot[0], rot[1], rot[2], 'YXZ'); A.pose(pose); A.elbow(elbow[0], elbow[1], elbow[2]); parent.add(A.hand); return A; }

/* where thumb and index meet, in the frame the arm is in */
function pinchPoint(A) { A.hand.updateWorldMatrix(true, true); const S = HAND.src[A.i], t = (b, f) => new THREE.Vector3(0, 0, -S.tips[f].distanceTo(S.rest[b]) * .75).applyMatrix4(A.bones[b].matrixWorld), p = t(4, 0).add(t(7, 1)).multiplyScalar(.5); if (A.hand.parent) { A.hand.parent.updateWorldMatrix(true, false); p.applyMatrix4(new THREE.Matrix4().copy(A.hand.parent.matrixWorld).invert()); } return p; }

// ---------- gripping: close the fingers until they touch ----------
/* points all over a surface near `c` (about every 4 mm), in the frame of `root` */
function surfaceCloud(root, c, r) {
  const out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), R2 = r * r; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4();
  root.traverse(o => { if (!o.isMesh || o.userData.noGrip || o.isSkinnedMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; M.multiplyMatrices(inv, o.matrixWorld);
    for (let t = 0; t + 2 < n; t += 3) { const g = k => ix ? ix.getX(t + k) : t + k; a.fromBufferAttribute(p, g(0)).applyMatrix4(M); b.fromBufferAttribute(p, g(1)).applyMatrix4(M); d.fromBufferAttribute(p, g(2)).applyMatrix4(M); const near = Math.min(a.distanceTo(c), b.distanceTo(c), d.distanceTo(c)), e = Math.max(a.distanceTo(b), b.distanceTo(d), d.distanceTo(a)); if (near - e > r) continue; const s = Math.min(40, Math.max(1, Math.ceil(e / .0045)));
      for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) { const w = s - u - v, x = (a.x * u + b.x * v + d.x * w) / s, y = (a.y * u + b.y * v + d.y * w) / s, z = (a.z * u + b.z * v + d.z * w) / s; const q = (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2; if (q < R2) out.push(x, y, z); } } });
  const seen = new Set(), th = []; for (let k = 0; k < out.length; k += 3) { const key = Math.round(out[k] / .003) * 1e6 + Math.round(out[k + 1] / .003) * 1e3 + Math.round(out[k + 2] / .003); if (!seen.has(key)) { seen.add(key); th.push(out[k], out[k + 1], out[k + 2]); } } return th;
}
/* the posed skin itself as points, so the other hand can close over it */
function skinCloud(A, root) { A.hand.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), p = A.mesh.geometry.attributes.position, v = new THREE.Vector3(), out = []; A.mesh.skeleton.update(); for (let k = 0; k < p.count; k++) { if (p.getZ(k) > .01) continue; v.fromBufferAttribute(p, k); A.mesh.boneTransform(k, v); v.applyMatrix4(A.mesh.matrixWorld).applyMatrix4(inv); out.push(v.x, v.y, v.z); } return out; }
/* is any point of the cloud within r of v? The points are sorted into 1 cm cells once */
const _ck = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512;
function cloudHit(cl, v, r) {
  let H = cl.cells; if (!H) { H = cl.cells = new Map(); for (let k = 0; k < cl.length; k += 3) { const q = _ck(Math.floor(cl[k] * 100), Math.floor(cl[k + 1] * 100), Math.floor(cl[k + 2] * 100)); const l = H.get(q); if (l) l.push(k); else H.set(q, [k]); } }
  const r2 = r * r, x0 = Math.floor((v.x - r) * 100), x1 = Math.floor((v.x + r) * 100), y0 = Math.floor((v.y - r) * 100), y1 = Math.floor((v.y + r) * 100), z0 = Math.floor((v.z - r) * 100), z1 = Math.floor((v.z + r) * 100);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let m = z0; m <= z1; m++) { const l = H.get(_ck(i, j, m)); if (l) for (const k of l) { const x = cl[k] - v.x, y = cl[k + 1] - v.y, z = cl[k + 2] - v.z; if (x * x + y * y + z * z < r2) return true; } } return false;
}
/* slide the hand along `dir` (in root's frame) until the palm rests on the surface */
function palmFit(A, cl, dir, far) {
  const S = HAND.src[A.i], g = S.geo, p = g.attributes.position, n = g.attributes.normal, J = g.attributes.skinIndex, pts = []; for (let k = 0; k < p.count; k += 2) if (J.getX(k) === 0 && n.getY(k) < -.5 && p.getZ(k) < -.035 && p.getZ(k) > -.1) pts.push(new THREE.Vector3().fromBufferAttribute(p, k)); const at = A.hand.position.clone(), v = new THREE.Vector3();
  for (let t = -far; t < far; t += .0015) { A.hand.position.copy(at).addScaledVector(dir, t); for (const q of pts) { v.copy(q); v.z += HAND_Z; v.applyQuaternion(A.hand.quaternion).add(A.hand.position); if (cloudHit(cl, v, .0035)) { A.hand.position.addScaledVector(dir, .0025); return true; } } } A.hand.position.copy(at); return false; /* the .0025: flesh gives a little */
}
/* each finger bends at all three joints; a joint stops when the bone beyond it touches */
function graspFit(A, cl, root, opt) {
  opt = opt || {}; const B = A.bones, S = HAND.src[A.i], inv = new THREE.Matrix4(), v = new THREE.Vector3(), R = [.0088, .0078, .0068], M = new THREE.Matrix4(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  const len = b => (((b - 2) % 3) < 2 ? S.rest[b + 1] : S.tips[Math.floor((b - 2) / 3)]).distanceTo(S.rest[b]), touch = (b, k) => { const L = len(b); M.multiplyMatrices(inv, B[b].matrixWorld); for (const u of k === 2 ? [.35, .7, .88] : [.4, .7, 1]) if (cloudHit(cl, v.set(0, k === 2 ? -.001 : 0, -L * u).applyMatrix4(M), R[k])) return true; return false; };
  /* the knuckle closes until the first bone touches; the two end joints start shut and open until they clear the surface, so they come round the far side of it */
  for (let f = 0; f < 4; f++) { if (opt.skip && opt.skip.includes(f)) continue; const o = f * 4, b0 = 5 + f * 3, top = opt.max || 1.35; A.cur[o + 1] = .9; A.cur[o + 2] = .5; let a = opt.from != null ? opt.from : -.1; for (; a < top; a += .05) { A.cur[o] = a; A.apply(); B[b0].updateMatrixWorld(true); if (touch(b0, 0)) break; } A.cur[o] = a;
    for (const k of [1, 2]) { let c = k === 1 ? 1.75 : 1.1; if (opt.cup) { for (c = k === 1 ? .1 : .05; c < (k === 1 ? 1.3 : .7); c += .05) { A.cur[o + k] = c; if (k === 1) A.cur[o + 2] = .1; A.apply(); B[b0].updateMatrixWorld(true); if (touch(b0 + k, k)) break; } } else for (; c > .08; c -= .05) { A.cur[o + k] = c; A.apply(); B[b0].updateMatrixWorld(true); if (!touch(b0 + k, k)) break; } A.cur[o + k] = c; } }
  /* fingers of one hand close together: pull each toward the middle of the group */
  for (let k = 0; k < 3; k++) { const l = [0, 1, 2, 3].filter(f => !(opt.skip && opt.skip.includes(f))), v = l.map(f => A.cur[f * 4 + k]).sort((a, b) => a - b), m = (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2; for (const f of l) A.cur[f * 4 + k] = lerp(A.cur[f * 4 + k], m + (f - 1.5) * .04, .65); }
  if (!opt.noThumb) { const t = opt.thumb || [.05, .1, 0], go = [true, true, true]; A.cur[16] = t[0]; A.cur[17] = t[1]; A.cur[18] = t[2]; A.cur[19] = A.cur[20] = 0; for (let n = 0; n < 50 && (go[0] || go[1] || go[2]); n++) { A.apply(); B[2].updateMatrixWorld(true); for (let k = 1; k < 3; k++) if (touch(2 + k, k)) for (let m = 0; m <= k; m++) go[m] = false; const mx = [t[0] + .7, .9, .9]; [[0, 16, .02], [1, 19, .03], [2, 20, .03]].forEach(([k, c, r]) => { if (go[k]) { A.cur[c] += r; if (A.cur[c] > mx[k]) go[k] = false; } }); } }
  A.apply(); return A.cur.slice();
}

// ---------- both hands on a gun ----------
const _ghq = (f, u) => { const z = new THREE.Vector3().fromArray(f).normalize().negate(), y = new THREE.Vector3().fromArray(u); y.addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); };
function gunHands(id, info, outfit) {
  const g = info.grip, f = info.fore, pistol = info.kind === 'pistol', pair = HAND.pair && HAND.pair.outfit === outfit ? HAND.pair : (HAND.pair && [HAND.pair.R, HAND.pair.L].forEach(armGone), HAND.pair = { outfit, R: makeArm(1, outfit), L: makeArm(0, outfit) }), { R, L } = pair, lean = info.lean != null ? info.lean : .28; let C = HAND.grasp[id]; const root = info.group;
  const rig = new THREE.Group(), left = new THREE.Group(); rig.add(R.hand); left.add(L.hand); const ln = Math.min(.5, lean * .8), s = Math.sin(ln), c = Math.cos(ln);
  if (!C) { C = HAND.grasp[id] = {}; const q0 = root.parent; if (q0) q0.remove(root); root.updateMatrixWorld(true);
    /* right: the front edge of the grip decides how far forward the hand sits; palm on its right, web of the thumb behind it, fingers round the front */
    const cl = surfaceCloud(root, new THREE.Vector3(g[0], g[1] - .01, g[2]), .13); let fr = 1e9; for (let k = 0; k < cl.length; k += 3) if (Math.abs(cl[k + 1] - g[1] + .012) < .012 && Math.abs(cl[k + 2] - g[2]) < .045) fr = Math.min(fr, cl[k + 2]); if (fr > 1e8) fr = g[2] - .025;
    R.hand.quaternion.copy(_ghq([-.2, -s, -c], [.98, 0, -.2])); R.hand.position.set(g[0] + .034, g[1] + .009, fr + .076); palmFit(R, cl, new THREE.Vector3(-1, 0, 0), .035);
    R.pose(POSES.open); graspFit(R, cl, rig, { skip: [0], thumb: [.1, .05, 0] }); const idx = [-.1, .2, .14, .06 + ln * .75]; for (let k = 0; k < 4; k++) R.cur[k] = idx[k]; R.apply(); C.r = { p: R.hand.position.clone(), q: R.hand.quaternion.clone(), safe: R.cur.slice() }; C.r.fire = C.r.safe.slice(); [.28, .95, .5, .04 + ln * .6].forEach((v, k) => C.r.fire[k] = v);
    /* left: wrapped over the right hand on a pistol, cupped under the handguard on anything longer */
    if (pistol) { rig.updateMatrixWorld(true); const cs = cl.concat(skinCloud(R, rig)); L.hand.quaternion.copy(_ghq([.22, -s - .22, -c], [-.95, -.1, -.2])); L.hand.position.set(g[0] - .05, g[1] - .014, fr + .058); palmFit(L, cs, new THREE.Vector3(1, 0, 0), .04); graspFit(L, cs, left, { thumb: [.0, .05, 0] }); }
    else if (info.foreV) { const cs = surfaceCloud(root, new THREE.Vector3(f[0], f[1] - .02, f[2]), .1); let ff = 1e9; for (let k = 0; k < cs.length; k += 3) if (Math.abs(cs[k + 1] - f[1] + .035) < .014 && Math.abs(cs[k + 2] - f[2]) < .05) ff = Math.min(ff, cs[k + 2]); if (ff > 1e8) ff = f[2] - .015; L.hand.quaternion.copy(_ghq([.25, 0, -1], [-1, 0, -.25])); L.hand.position.set(f[0] - .034, f[1] - .03, ff + .072); palmFit(L, cs, new THREE.Vector3(1, 0, 0), .035); graspFit(L, cs, left, { thumb: [.1, .05, 0] }); }
    else { const cs = surfaceCloud(root, new THREE.Vector3().fromArray(f), .12); L.hand.quaternion.copy(_ghq([.66, .12, -.74], [-.28, -.95, 0])); L.hand.position.set(f[0] - .016, f[1] - .05, f[2] + .03); palmFit(L, cs, new THREE.Vector3(0, 1, 0), .05); graspFit(L, cs, left, { cup: true, max: .75, thumb: [-.05, .25, 0] }); }
    C.l = { p: L.hand.position.clone(), q: L.hand.quaternion.clone(), pose: L.cur.slice() }; if (q0) q0.add(root); }
  R.hand.position.copy(C.r.p); R.hand.quaternion.copy(C.r.q); R.pose(C.r.safe); rig.add(R.hand); left.add(L.hand); R.elbow(g[0] + .13, g[1] - .17, g[2] + .36); L.hand.position.copy(C.l.p); L.hand.quaternion.copy(C.l.q); L.pose(C.l.pose); const le = pistol ? [g[0] - .19, g[1] - .17, g[2] + .33] : [f[0] - .17, f[1] - .21, f[2] + .3]; L.elbow(le[0], le[1], le[2]);
  return { R, L, C, le, right: rig, left };
}

// ======================================================================
//  Hook-up: everything that used to draw block hands
// ======================================================================
const armGone = A => { if (A.hand.parent) A.hand.parent.remove(A.hand); A.mesh.skeleton.dispose(); };
Object.assign(POSES, { card: [.42, .5, .3, .03, .46, .55, .3, 0, .52, .6, .32, 0, .6, .65, .35, 0, .55, -.1, -.2, .35, .1], cuffed: [.6, .8, .45, 0, .66, .86, .5, 0, .74, .9, .5, 0, .82, .95, .5, 0, .3, .05, -.1, .3, .3] });
/* bare hands, strikes, carjacking, climbing, surrender, the wheel: same calls as before, `open` may now name a pose */
{ const _ab = armsBuild; armsBuild = function () {
    if (!HAND.ok) return _ab(); const o = P.outfit || 'uniform'; if (ARMS.set && ARMS.outfit === o && ARMS.real) return; const old = ARMS.set, real = ARMS.real; ARMS.outfit = null; _ab(); for (const a of ARMS.set) vmScene.remove(a.hand, a.fore); if (old && real) old.forEach(armGone);
    ARMS.set = [0, 1].map(i => { const A = makeArm(i, o); A.fore = A.bones[1]; A.hand.visible = false; vmScene.add(A.hand); return A; }); ARMS.real = true; ARMS.outfit = o; handsRedress(); };
  const _aq = armToQ; armToQ = function (i, dt, x, y, z, q, ex, ey, ez, open, snap) { const A = ARMS.set[i]; if (!A.pose) return _aq(i, dt, x, y, z, q, ex, ey, ez, !!open, snap); A.open = A.fist = A.fore; _aq(i, dt, x, y, z, q, ex, ey, ez, !!open, snap); A.fore.visible = true; A.fore.position.set(0, 0, 0); const S = ARMS.s[i]; A.pose(typeof open === 'string' ? open : open ? 'open' : 'fist', 1 - Math.exp(-dt * 20)); A.elbow(S.e.x, S.e.y, S.e.z); }; }
/* a change of clothes: the other hands are made again when next needed */
function handsRedress() { for (const o of [typeof LPICK !== 'undefined' && LPICK, typeof SRCHVM !== 'undefined' && SRCHVM]) if (o && o.parent) o.parent.remove(o); LPICK = null; SRCHVM = null; if (CUFFS) { const v = CUFFS.visible; vmScene.remove(CUFFS); cuffHands(); CUFFS.visible = v; } if (CARDH) makeCardHand(); if (HAND.food) { armGone(HAND.food); HAND.food = null; } }

// ---------- guns ----------
{ const _gf = buildFPArms; buildFPArms = function (info, sl) { if (!HAND.ok) { VM.userData.arms = null; return _gf(info, sl); } const k = { build() {} }; k.left = { build() {} }; return k; };
  const _sv = setViewWeapon; setViewWeapon = function (id) { _sv(id); VM.userData.arms = null; if (!id || !HAND.ok || !VMINFO) return; const A = VM.userData.arms = gunHands(id, VMINFO, P.outfit || 'uniform'); VM.remove(VM.userData.left); VM.add(A.right, A.left); VM.userData.left = A.left; A.left.position.set(0, 0, 0); };
  /* the finger goes to the trigger when you aim or fire; in a reload the left hand lets go, and its elbow follows */
  const _vw = vmWeight; vmWeight = function (dt) { _vw(dt); const A = VM && VM.userData.arms, w = curW(); if (!A || !w || !VM.visible) return; const k = 1 - Math.exp(-dt * 20), re = P.reloadT > 0, hot = !re && (P.ads > .4 || INPUT.down || P.fireCd > -.35); A.R.pose(hot ? A.C.r.fire : A.C.r.safe, k);
    const u = re ? clamp(1 - P.reloadT / w.reload, 0, 1) : 0; A.L.pose(!re || u < .04 || u > .9 ? A.C.l.pose : u < .66 ? 'mag' : 'pinch', k); const p = A.left.position, e = A.le; A.L.elbow(e[0] - p.x * .6, e[1] - p.y * .6, e[2] - p.z * .6); }; }

// ---------- keycard, lock picks, rummaging, handcuffs, food ----------
{ const _ch = buildCardHand; buildCardHand = function (tex) { const g = _ch(tex); if (!HAND.ok) return g; const keep = g.children.slice(-2); while (g.children.length) g.remove(g.children[0]); const [card, strap] = keep; card.position.set(-.004, .034, -.082); card.rotation.set(.22, .1, 0); strap.position.set(.004, .004, .005); strap.rotation.set(-.25, 0, 0); g.add(card, strap); placeArm(g, 0, [0, -.014, 0], [0, 0, Math.PI], [-.16, -.18, .42], 'card'); return g; };
  const _bp = buildPickVM; buildPickVM = function () { _bp(); if (!HAND.ok) return; const U = LPICK.userData; for (const [g, i, tool] of [[U.L, 0, U.W], [U.R, 1, U.PK]]) { for (const c of g.children.slice()) if (c !== tool) g.remove(c); const s = i ? 1 : -1; const A = placeArm(g, i, [s * .024, .004, .012], [.32, s * .5, s * -.35], [s * .17, -.2, .36], 'pinch'), h = new THREE.Group(), n = new THREE.Group(); g.position.x = s * .046; h.position.copy(pinchPoint(A)); h.rotation.set(.5, s * .5, 0, 'YXZ'); n.position.z = .05; if (!i) tool.position.set(0, 0, -.045); g.add(h); h.add(n); n.add(tool);
      /* both tips meet at the keyhole (the origin of LPICK): find the tool's tip, aim it forward and inward, and put the hand where that leaves it */
      if (i) tool.rotation.set(.1, .05, 0); else tool.rotation.z = -.25; h.rotation.set(0, 0, 0); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); const top = LPICK.parent; if (top) top.remove(LPICK); const lp = LPICK.position.clone(), lr = LPICK.rotation.clone(), ls = LPICK.scale.clone(); LPICK.position.set(0, 0, 0); LPICK.rotation.set(0, 0, 0); LPICK.scale.setScalar(1); LPICK.updateMatrixWorld(true);
      const o = h.getWorldPosition(new THREE.Vector3()), v = new THREE.Vector3(), tip = new THREE.Vector3(); let far = -1; tool.traverse(q => { if (!q.isMesh) return; const a = q.geometry.attributes.position; for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k).applyMatrix4(q.matrixWorld).sub(o); if (v.length() > far) { far = v.length(); tip.copy(v); } } });
      const aim = new THREE.Vector3(-s * .5, i ? .5 : .34, -.8).normalize(); h.quaternion.setFromUnitVectors(tip.clone().normalize(), aim); g.position.copy(o).addScaledVector(aim, far).negate(); LPICK.position.copy(lp); LPICK.rotation.copy(lr); LPICK.scale.copy(ls); if (top) top.add(LPICK); } };
  const _bs = buildSearchVM; buildSearchVM = function () { _bs(); if (!HAND.ok) return; SRCHVM.userData.hands.forEach((g, i) => { for (const c of g.children.slice()) g.remove(c); placeArm(g, i, [0, 0, 0], [0, 0, 0], [(i ? 1 : -1) * .12, -.15, .42], 'open'); }); };
  const _sf = showFood; showFood = function (model) { _sf(model); if (!HAND.ok) return; const A = HAND.food || (HAND.food = makeArm(1)); if (A.hand.parent) A.hand.parent.remove(A.hand); const p0 = FOODVM.position.clone(), r0 = FOODVM.rotation.clone(), par = FOODVM.parent; par.remove(FOODVM); FOODVM.position.set(0, 0, 0); FOODVM.rotation.set(0, 0, 0); FOODVM.scale.setScalar(1); FOODVM.updateMatrixWorld(true); const cl = surfaceCloud(FOODVM, new THREE.Vector3(), .16);
    if (model === 'plate') { A.hand.quaternion.copy(_ghq([-.9, .05, -.45], [0, -1, 0])); A.hand.position.set(.085, -.03, .05); A.pose('open'); } else { A.hand.quaternion.copy(_ghq([-.25, 0, -1], [1, 0, -.25])); A.hand.position.set(.075, -.005, .035); FOODVM.add(A.hand); palmFit(A, cl, new THREE.Vector3(-1, 0, 0), .04); graspFit(A, cl, FOODVM, { thumb: [.1, .05, 0] }); } FOODVM.add(A.hand); A.elbow(.22, -.24, .36); FOODVM.position.copy(p0); FOODVM.rotation.copy(r0); FOODVM.scale.setScalar(VMS); par.add(FOODVM); };
  const _te = takeExt; takeExt = function (e) { const had = EXTVM; _te(e); if (!HAND.ok || !EXTVM || had) return; const s = EXTVM.scale.x; placeArm(EXTVM, 1, [.055, .195, -.13], _ghq([-.15, -.25, -1], [1, 0, -.15]), [.26, -.1, .3], 'grab'); placeArm(EXTVM, 0, [-.085, .02, .02], _ghq([.45, .1, -.9], [-.9, 0, -.45]), [-.3, -.25, .35], 'mag'); EXTVM.scale.setScalar(s); }; }
function cuffHands() { /* the real wrists in the same steel */
  CUFFS = new THREE.Group(); const C = new Kit(); for (const s of [-1, 1]) { C.add('metal', new THREE.TorusGeometry(.034, .0055, 8, 24), 0xc9ced4, s * .05, -.216, -.307, .25, 0, 0, 1, .86, 1); C.add('metal', rbox(.026, .01, .016, .003), 0xb9bec4, s * .05, -.187, -.3); } for (let i = 0; i < 3; i++) C.add('metal', new THREE.TorusGeometry(.009, .0024, 5, 12), 0xc9ced4, -.014 + i * .014, -.215, -.31, 0, i % 2 ? Math.PI / 2 : 0, 0); C.build(CUFFS);
  for (const i of [0, 1]) { const s = i ? 1 : -1; placeArm(CUFFS, i, [s * .05, -.2, -.373], [.2, s * .06, s * .25], [s * .2, -.45, .02], 'cuffed'); } CUFFS.visible = false; vmScene.add(CUFFS); }
{ const _ba = buildArrestVM; buildArrestVM = function () { _ba(); if (!HAND.ok) return; vmScene.remove(CUFFS); cuffHands(); }; }
