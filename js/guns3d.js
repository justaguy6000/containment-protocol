'use strict';
// ======================================================================
//  Real gun models (Sketchfab, CC-BY 4.0 — TastyTony's series and N-Gon's P320; see assets/CREDITS.txt).
//  The guns are rigged (bolts, magazines), so each is baked to static geometry at its rest pose, turned so the
//  barrel runs along −z with the grip down, then fitted onto the game's own gun: same length, same bore line,
//  so the arms, muzzle flash and aiming line up. The sight line comes from the model's own rear sight.
// ======================================================================
const GUN_FILES = ['g17', 'p320', 'm9', 'fn57', 'deagle', 'r870', 'bm4', 'mp5', 'vector', 'apc9', 'p90', 'm4', 'akm', 'hk416', 'scarh'];
/* read off each model against a grid (game metres, before any shift): g [height of the middle of the firing hand, depth of the grip there], lean of the grip,
   f [underside, depth] where the other hand goes (v: a vertical foregrip). flip: modelled muzzle-backwards; tilt: modelled nose-down; k: size */
const GUN_FIT = {
  g17: { g: [-.02, .012], lean: .35 }, p320: { flip: true, g: [-.022, .0], lean: .2 }, m9: { g: [-.03, .01], lean: .3 }, fn57: { g: [-.03, .01], lean: .25 }, deagle: { g: [-.024, .008], lean: .17 },
  r870: { k: .8, g: [-.045, .29], lean: .75, f: [-.02, -.229] }, bm4: { g: [-.06, .056], lean: .2, f: [-.023, -.277] }, mp5: { g: [-.068, .037], lean: .35, f: [.02, -.235] }, vector: { g: [-.008, .014], lean: .45, f: [-.03, -.23], v: true }, apc9: { tilt: .14, k: .82, g: [.002, -.14], lean: .05, f: [-.005, -.26], v: true },
  p90: { g: [-.05, -.073], lean: .1, f: [-.08, -.15] }, m4: { g: [-.058, .115], lean: .5, f: [.005, -.2] }, akm: { g: [-.09, .09], lean: .2, f: [-.034, -.24] }, hk416: { g: [-.068, .1], lean: .35, f: [0, -.23] }, scarh: { g: [-.068, .065], lean: .5, f: [.005, -.21] } };
function loadGunModels(gl, start, done) {
  ASSETS.guns = {};
  for (const n of GUN_FILES) { start(); gl.load('assets/guns/' + n + '.glb', g => { try { ASSETS.guns[n] = prepGunModel(g.scene, GUN_FIT[n]); } catch (e) { console.warn('gun prep', n, e); } done(); }, undefined, () => done()); }
}
function bakeToWorld(root) {
  root.updateMatrixWorld(true); const list = [], v = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(), p = g.attributes.position;
    if (o.isSkinnedMesh) { o.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); } } else g.applyMatrix4(o.matrixWorld);
    const bits = gunBits(o, g); for (const a of ['skinIndex', 'skinWeight', 'tangent']) if (g.attributes[a]) g.deleteAttribute(a); g.computeVertexNormals();
    for (const k in bits) { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a].clone()); q.setIndex(bits[k]); list.push([q, o.material, k]); } });
  return list;
}
/* which triangles belong to the magazine ('mag') and to the slide, bolt or charging handle ('act'): the rig's own joints say */
const GUN_PIECE = n => /^mag(azine)?(?!.*(release|retainer|catch))|^bullet/i.test(n) ? 'mag' : /^(slide(?!.*(release|lever))|top_low|rearsight_low|frontsight_low|coverback|charginghandle)/i.test(n) ? 'act' : /^bolt(?!.*(release|unlock))/i.test(n) ? 'bolt' : 'body';
function gunBits(o, g) {
  const ix = g.index, n = ix ? ix.count : g.attributes.position.count, at = k => ix ? ix.getX(k) : k, out = {}; if (!o.isSkinnedMesh) { const l = []; for (let k = 0; k < n; k++) l.push(at(k)); out[GUN_PIECE((o.parent && o.parent.name) || o.name)] = l; return out; }
  const J = g.attributes.skinIndex, W = g.attributes.skinWeight, nm = o.skeleton.bones.map(b => GUN_PIECE(b.name)); for (let t = 0; t < n; t += 3) { const i = at(t), w = [W.getX(i), W.getY(i), W.getZ(i), W.getW(i)], j = [J.getX(i), J.getY(i), J.getZ(i), J.getW(i)], k = nm[j[w.indexOf(Math.max(...w))]] || 'body'; (out[k] || (out[k] = [])).push(i, at(t + 1), at(t + 2)); } return out;
}
/* four models are one solid piece: their magazine (and slide) is every loose part that fits inside these limits, in the finished gun's metres [x, y0, y1, z0, z1] */
const GUN_CUT = { mp5: { mag: [.016, -.175, .032, -.156, -.066], c: [0, .058, -.2] }, vector: { mag: [.016, -.145, .03, -.13, -.036], c: [.01, .05, -.17] }, fn57: { mag: [.0155, -.105, .048, -.033, .06], act: [.02, .0255, .072, -.182, .062] }, m9: { mag: [.0125, -.095, .048, -.034, .045], act: [.02, .0225, .07, -.185, .05] } };
function gunLoose(geo, M, cut) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, at = k => ix ? ix.getX(k) : k, par = new Int32Array(p.count).map((_, i) => i), f = q => { while (par[q] !== q) { par[q] = par[par[q]]; q = par[q]; } return q; }, key = new Map(), v = new THREE.Vector3(), V = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); V.push(v.x, v.y, v.z); const k = Math.round(v.x * 2e3) + ',' + Math.round(v.y * 2e3) + ',' + Math.round(v.z * 2e3), h = key.get(k); if (h == null) key.set(k, i); else par[f(i)] = f(h); }
  for (let t = 0; t < n; t += 3) { par[f(at(t))] = f(at(t + 1)); par[f(at(t + 1))] = f(at(t + 2)); } const B = {}; for (let k = 0; k < n; k++) { const i = at(k), r = f(i), b = B[r] || (B[r] = [0, 9, -9, 9, -9]); b[0] = Math.max(b[0], Math.abs(V[i * 3])); b[1] = Math.min(b[1], V[i * 3 + 1]); b[2] = Math.max(b[2], V[i * 3 + 1]); b[3] = Math.min(b[3], V[i * 3 + 2]); b[4] = Math.max(b[4], V[i * 3 + 2]); }
  const who = b => { for (const k of ['mag', 'act']) { const c = cut[k]; if (c && b[0] <= c[0] && b[1] >= c[1] && b[2] <= c[2] && b[3] >= c[3] && b[4] <= c[4]) return k; } return 'body'; }, out = {}; for (let t = 0; t < n; t += 3) { const k = who(B[f(at(t))]); (out[k] || (out[k] = [])).push(at(t), at(t + 1), at(t + 2)); } const res = {}; for (const k in out) { const q = new THREE.BufferGeometry(); for (const a in geo.attributes) q.setAttribute(a, geo.attributes[a]); q.setIndex(out[k]); res[k] = q; } return res;
}
function prepGunModel(scene, fit) {
  fit = fit || {};
  const list = bakeToWorld(scene), v = new THREE.Vector3(), b = new THREE.Box3();
  for (const [g] of list) { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count; for (let k = 0; k < n; k++) b.expandByPoint(v.fromBufferAttribute(p, ix ? ix.getX(k) : k)); }
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), ax = [['x', s.x], ['y', s.y], ['z', s.z]].sort((p, q) => q[1] - p[1]);
  const e = k => new THREE.Vector3(k === 'x' ? 1 : 0, k === 'y' ? 1 : 0, k === 'z' ? 1 : 0), X = e(ax[2][0]), Y = e(ax[1][0]), Z = e(ax[0][0]);
  // longest axis → z, next → y, thinnest → x; then half a turn so the muzzle points down −z (all of these models face +z that way)
  const M = new THREE.Matrix4().set(X.x, X.y, X.z, 0, Y.x, Y.y, Y.z, 0, Z.x, Z.y, Z.z, 0, 0, 0, 0, 1).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  if (!fit.flip) M.premultiply(new THREE.Matrix4().makeRotationY(Math.PI)); if (fit.tilt) M.premultiply(new THREE.Matrix4().makeRotationX(fit.tilt)); const len = ax[0][1];
  // normalise: muzzle at z = 0, gun extends back to +len; top of the gun at y = 0
  const byMat = new Map(); for (const [g, m, k] of list) { g.applyMatrix4(M); const K = byMat.get(m) || byMat.set(m, {}).get(m); (K[k] || (K[k] = [])).push(g); }
  const bb = new THREE.Box3(); for (const K of byMat.values()) for (const gs of Object.values(K)) for (const g of gs) { g.computeBoundingBox(); bb.union(g.boundingBox); }
  const T = new THREE.Matrix4().makeTranslation(0, -bb.max.y, -bb.min.z), parts = [];
  for (const [m, K] of byMat) { m.userData.gun = true; m.envMapIntensity = .9; m.vertexColors = false; m.vertexTangents = false; if (m.transparent && m.opacity > .6) m.opacity = .5; for (const k in K) parts.push({ geo: mergeGeos(K[k].map(g => [g, T])), mat: m, k }); }
  // bore height: middle of the muzzle end; sight height: top of the rear third, near the centre line
  let fy0 = 1e9, fy1 = -1e9, sy = -1e9; const H = bb.max.y - bb.min.y;
  for (const { geo } of parts) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < len * .04) { fy0 = Math.min(fy0, y); fy1 = Math.max(fy1, y); } if (z > len * .55 && z < len * .85 && Math.abs(x) < .15 * H) sy = Math.max(sy, y); } }
  return { parts, len, height: H, boreY: (fy0 + fy1) / 2, sightY: sy > -1e8 ? sy : 0 };
}
// fit the real gun onto the game's procedural one (called from gunModel for the player's own weapons)
function realGunGroup(id, info, procGeos) {
  const M = ASSETS.guns && ASSETS.guns[id]; if (!M) return null;
  const pb = new THREE.Box3(); for (const ch in procGeos) { procGeos[ch].computeBoundingBox(); pb.union(procGeos[ch].boundingBox); }
  const F = GUN_FIT[id] || {}, k = F.k || 1, s = (pb.max.z - pb.min.z) / M.len * k, g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  /* the whole gun slides along its barrel so that its real grip sits where your hand is */
  const by = info.muzzle[1], mz = info.muzzle[2], Y = y => by + (y - by) * k, Z = z => mz + (z - mz) * k, dz = F.g ? (info.kind === 'pistol' ? .012 : .06) - Z(F.g[1]) : 0, out = { muzzle: [0, by, mz + dz] }; if (F.g) { out.grip = [0, Y(F.g[0]), Z(F.g[1]) + dz]; out.lean = F.lean; } if (F.f) { out.fore = [0, Y(F.f[0]), Z(F.f[1]) + dz]; out.foreV = !!F.v; }
  inner.scale.setScalar(s); inner.position.set(0, info.muzzle[1] - M.boreY * s, mz + dz);
  inner.updateMatrix(); if (GUN_CUT[id] && !M.cut) { M.cut = true; M.parts = M.parts.flatMap(p => { const r = gunLoose(p.geo, inner.matrix, GUN_CUT[id]); return Object.keys(r).map(k => ({ geo: r[k], mat: p.mat, k })); }); }
  /* magazine and slide hang in holders of their own, in the gun's metres, so the reload can move them */
  const T = out.parts = { c: (GUN_CUT[id] || {}).c }, hold = {}, hasAct = M.parts.some(p => p.k === 'act'); for (const p of M.parts) { const k = p.k === 'bolt' ? (hasAct ? 'body' : 'act') : p.k, m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; if (k !== 'mag' && k !== 'act') { inner.add(m); continue; } let h = hold[k]; if (!h) { h = hold[k] = { g: new THREE.Group(), i: new THREE.Group() }; h.i.scale.copy(inner.scale); h.i.position.copy(inner.position); h.g.add(h.i); g.add(h.g); } h.i.add(m); }
  for (const k in hold) { const h = hold[k], b = new THREE.Box3(), v = new THREE.Vector3(); h.g.updateMatrixWorld(true); h.i.traverse(o => { if (!o.isMesh) return; const q = o.geometry.attributes.position, x = o.geometry.index; for (let i = 0, n = x ? x.count : q.count; i < n; i++) b.expandByPoint(v.fromBufferAttribute(q, x ? x.getX(i) : i).applyMatrix4(o.matrixWorld)); }); T[k] = { g: h.g, box: b, p0: new THREE.Vector3(), travel: info.kind === 'pistol' ? .034 : .05 }; if (k === 'mag') { const top = id === 'p90', w = T.mag.p0.set(0, top ? b.min.y : b.max.y, (b.min.z + b.max.z) / 2); h.i.position.sub(w); h.g.position.copy(w); } }
  const sight = info.muzzle[1] - M.boreY * s + M.sightY * s;
  const maxUp = info.kind === 'pistol' ? .03 : .085; // ignore optics/hammers that poke above the iron sights
  return { info: out, group: g, sight: clamp(sight, info.muzzle[1] + .008, info.muzzle[1] + maxUp) + (info.kind === 'pistol' ? .002 : .01) }; // eye a hair above the sights so the receiver doesn't fill the view
}
