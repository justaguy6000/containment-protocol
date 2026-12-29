'use strict';
// ======================================================================
//  Real building exteriors (Sketchfab, CC-BY 4.0 — Daniel Zhabotinsky's Downtown, Brownstone, Mid City and
//  Industrial building sets; see assets/CREDITS.txt). When the city generator asks for a building, the lot is
//  filled with real buildings instead of a textured box: a tower on downtown's tall lots, otherwise a row of
//  buildings along the street, fronts to the road, packed side by side. Each one gets a collider, a working
//  street entrance (js/buildings.js) and a place in the far skyline.
// ======================================================================
const BLIB = { sets: {}, all: [], ok: false };
const BLIB_FILES = ['downtown', 'brownstone', 'midcity', 'industrial'];
// stand-alone skyscrapers (Sketchfab, CC-BY: see CREDITS), normalised to these heights in metres
const SKY_FILES = { sky_mp: 320, sky_atl: 215, sky_sg: 130, sky_res: 62 };
// glass that's merely "transparent" (no alpha texture) would be discarded whole by alphaTest: make it opaque, dark and shiny instead
function libMat(m) {
  m.vertexColors = false; m.vertexTangents = false; m.side = THREE.DoubleSide; m.envMapIntensity = .7; /* double-sided: some roofs and parapets are single faces facing in */
  const glass = /glass|window|wins/i.test(m.name || '');
  if (m.metalness > .5) { m.metalness = glass ? .3 : .22; m.roughness = Math.max(m.roughness, glass ? .2 : .45); } /* glass too: where the GPU gives no reflections, metal and mirror-glass read pitch black */
  if (!m.map && m.color && m.color.r + m.color.g + m.color.b < .12) m.color.setScalar(glass ? .3 : .16); /* untextured near-black surfaces */ // glTF's default metalness is 1: without reflections that renders black
  if (m.transparent || m.opacity < 1) { m.transparent = false;
    if (m.map && m.opacity >= .99) m.alphaTest = .45; // cut-out textures stay crisp
    else { m.opacity = 1; m.alphaTest = 0; if (glass) { if (m.color.r + m.color.g + m.color.b < .25) m.color.setHex(0x587085); else m.color.multiplyScalar(.75); m.metalness = .25; m.roughness = .2; } } } // see-through "glass" becomes opaque tinted glass
  m.needsUpdate = true; return m;
}
function prepSkyscraper(name, root, H) {
  const parts = bakeToWorld(root), b = new THREE.Box3(); for (const [g] of parts) { g.computeBoundingBox(); b.union(g.boundingBox); }
  const s0 = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = H / s0.y, T = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
  const byMat = new Map(); for (const [g, m] of parts) (byMat.get(m) || byMat.set(libMat(m), []).get(m)).push([g, T]);
  const e = { set: 'sky', name, parts: [...byMat].map(([mat, l]) => ({ mat, geo: mergeGeos(l) })), w: s0.x * k, d: s0.z * k, h: H, kind: 'tower', super: H > 150 };
  e.fp = streetFootprint(e); (BLIB.sets.sky = BLIB.sets.sky || []).push(e); BLIB.all.push(e); BLIB.ok = true;
}
function loadBuildingLibrary(gl, start, done) {
  for (const n in SKY_FILES) { start(); gl.load('assets/buildings/' + n + '.glb', g => { try { prepSkyscraper(n, g.scene, SKY_FILES[n]); } catch (e) { console.warn('skyscraper', n, e); } done(); }, undefined, () => done()); }
  for (const n of BLIB_FILES) { start(); gl.load('assets/buildings/' + n + '.glb', g => { try { prepBuildingSet(n, g.scene); } catch (e) { console.warn('building set', n, e); } done(); }, undefined, () => done()); }
}
function prepBuildingSet(set, scene) {
  scene.updateMatrixWorld(true); const nodes = [];
  scene.traverse(o => { if (/^(Downtown|Brownstone|MidCity|Industrial)_/.test(o.name) && !nodes.some(p => { let q = o.parent; while (q) { if (q === p) return true; q = q.parent; } return false; })) nodes.push(o); });
  const list = [];
  for (const node of nodes) {
    const parts = bakeToWorld(node), b = new THREE.Box3(); for (const [g] of parts) { g.computeBoundingBox(); b.union(g.boundingBox); }
    const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), T = new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z);
    const byMat = new Map(); for (const [g, m] of parts) { libMat(m); (byMat.get(m) || byMat.set(m, []).get(m)).push([g, T]); }
    const name = node.name.replace(/^(Downtown|Brownstone|MidCity|Industrial)_/, '');
    const e = { set, name, parts: [...byMat].map(([mat, l]) => ({ mat, geo: mergeGeos(l) })), w: s.x, d: s.z, h: s.y,
      kind: set === 'downtown' ? (s.y > 40 ? 'tower' : 'midrise') : set === 'brownstone' ? 'row' : set === 'midcity' ? 'shop' : 'industrial' };
    if (set === 'industrial' && /Tank|Crane|Radiotower|Watertower|Silo|Railroad|Trailer|Smth/.test(name)) continue; // keep the city to buildings
    e.fp = streetFootprint(e);
    list.push(e);
  }
  BLIB.sets[set] = list; BLIB.all.push(...list); BLIB.ok = BLIB.all.length > 0;
}
// the walls at street level (0.6–2.6 m up, ignoring the outermost 2% of points: lamps, railings, signs), so the collider and the
// front door sit on the actual wall rather than on a bounding box that includes cornices, awnings and stoops
function streetFootprint(e) {
  const xs = [], zs = [];
  for (const p of e.parts) { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]; if (y > .6 && y < 2.6) { xs.push(a[i]); zs.push(a[i + 2]); } } }
  if (xs.length < 12) return [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2];
  const q = (arr, f) => { arr.sort((p, q) => p - q); return arr[Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * f)))]; };
  const x0 = q(xs, .02), x1 = q(xs, .98), z0 = q(zs, .02), z1 = q(zs, .98);
  return x1 - x0 > e.w * .45 && z1 - z0 > e.d * .45 ? [x0, x1, z0, z1] : [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2];
}
// which kinds of building suit which part of town
function libPool(tall, glass) {
  const d = BUILD_DIST ? unitDistrict(BUILD_DIST) : 'lab', S = BLIB.sets;
  if (tall && (glass || d === 'downtown')) { const t = (S.downtown || []).filter(e => e.kind === 'tower'), sky = d === 'downtown' ? (S.sky || []).filter(e => e.h > 100) : []; return t.concat(sky, sky); } // downtown's tall lots: the real skyscrapers twice as often
  if (d === 'downtown') return (S.downtown || []).filter(e => e.kind === 'midrise').concat((S.brownstone || []).filter(e => e.h > 15));
  if (d === 'stores') return (S.midcity || []).concat(S.brownstone || [], S.midcity || []);
  if (d === 'commerce') return (S.brownstone || []).concat((S.downtown || []).filter(e => e.kind === 'midrise'), S.midcity || []);
  return (S.brownstone || []).concat(S.midcity || [], (S.downtown || []).filter(e => e.kind === 'midrise' && e.h < 30));
}
let LIB_NAMED = null; /* index of the named tower being built, if any */
let LIB_LAST = null; // footprint [x0, z0, x1, z1, h] of the last building placed
const LIB_LOD = { tower: 'f3', midrise: 'f4', row: 'f2', shop: 'f1', industrial: 'f6' };
// place one library building: (x, z) centre of its footprint, rotation r (multiple of 90°), uniform scale s
function placeLibBuilding(e, x, z, r, s) {
  const sw = Math.abs(Math.sin(r)) > .5, hw = (sw ? e.d : e.w) * s / 2, hd = (sw ? e.w : e.d) * s / 2;
  // collider and entrance on the street-level walls (rotated into place like the model: x' = x cos r + z sin r, z' = -x sin r + z cos r)
  const fp = e.fp || [-e.w / 2, e.w / 2, -e.d / 2, e.d / 2], c = Math.cos(r), sn = Math.sin(r); let fx0 = 1e9, fx1 = -1e9, fz0 = 1e9, fz1 = -1e9;
  for (const [lx, lz] of [[fp[0], fp[2]], [fp[1], fp[2]], [fp[0], fp[3]], [fp[1], fp[3]]]) { const wx = x + (lx * c + lz * sn) * s, wz = z + (-lx * sn + lz * c) * s; fx0 = Math.min(fx0, wx); fx1 = Math.max(fx1, wx); fz0 = Math.min(fz0, wz); fz1 = Math.max(fz1, wz); }
  LIB_LAST = [fx0, fz0, fx1, fz1, e.h * s];
  // after the bomb: buildings that came down (or stood inside the blast zone) are rubble when their unit loads again
  if (typeof AFTER !== 'undefined' && AFTER.phase && (AFTER.rubble.has(rubbleKey(x, z)) || (e.h * s > 25 && Math.hypot(x - AFTER.blast[0], z - AFTER.blast[1]) < TOWER_R && AFTER.t > 200))) {
    rubbleGeometry(fx0, fz0, fx1, fz1, e.h * s); solid(fx0 + 1, 0, fz0 + 1, fx1 - 1, Math.min(9, 3 + e.h * s * .04), fz1 - 1, { cover: true }); MAPR.push([fx0, fz0, fx1, fz1, '#6e665a']); return [hw * 2, hd * 2]; }
  const tag = { ranges: [] }, prevTag = BATCH_TAG; BATCH_TAG = tag; /* its geometry is tagged so it can be hidden when it collapses */
  try { for (const p of e.parts) sgeo(p.geo, p.mat, x, 0, z, 0, r, 0, s, s, s); } finally { BATCH_TAG = prevTag; }
  if (typeof aftRegister === 'function') aftRegister({ e, x, z, r, s, h: e.h * s, fp: [fx0, fz0, fx1, fz1], uid: BUILD_DIST, tag });
  solid(fx0, 0, fz0, fx1, e.h * s, fz1); contactShade(fx0, fz0, fx1, fz1);
  if (LOD_REC) LOD_REC.push([+x.toFixed(1), 0, +z.toFixed(1), +(hw * 2).toFixed(1), +(e.h * s).toFixed(1), +(hd * 2).toFixed(1), LIB_LOD[e.kind] || 'f2', 8, 0]);
  MAPR.push([fx0, fz0, fx1, fz1, '#2c3036']);
  if (typeof registerBuilding === 'function') registerBuilding(fx0, fz0, fx1, fz1, e.h * s, LIB_LOD[e.kind] === 'f3' ? MAT.f3 : MAT.f2, e.kind === 'tower');
  return [hw * 2, hd * 2];
}
/* baked contact shadow: a soft dark band on the ground along the foot of every wall (the light the sky can't reach) */
let _csMat = null;
function contactShade(x0, z0, x1, z1) {
  _csMat = _csMat || new THREE.MeshBasicMaterial({ map: ctex(8, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.35, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const W = 2.2, y = .025, band = (cx, cz, len, ry) => { const g = new THREE.PlaneGeometry(len, W); g.rotateX(-Math.PI / 2); g.translate(0, 0, W / 2); sgeo(g, _csMat, cx, y, cz, 0, ry, 0); };
  band((x0 + x1) / 2, z0, x1 - x0, Math.PI); band((x0 + x1) / 2, z1, x1 - x0, 0); band(x0, (z0 + z1) / 2, z1 - z0, -Math.PI / 2); band(x1, (z0 + z1) / 2, z1 - z0, Math.PI / 2);
}
// fill a lot with real buildings; returns false to fall back to the old box building
function libBuilding(x0, z0, x1, z1, h, mat, glass) {
  if (!BLIB.ok || !BUILD_DIST || !String(BUILD_DIST).includes('|') || VIDEO.libBuildings === false) return false;
  const w = x1 - x0, d = z1 - z0; if (w < 8 || d < 8) return false;
  const tall = h > 42, pool = libPool(tall, glass); if (!pool.length) return false;
  // the faces that look onto a road
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const faces = [{ nx: 0, nz: -1, len: w, dep: d }, { nx: 0, nz: 1, len: w, dep: d }, { nx: -1, nz: 0, len: d, dep: w }, { nx: 1, nz: 0, len: d, dep: w }]
    .map(f => Object.assign(f, { gap: roadGap(cx + f.nx * w / 2, cz + f.nz * d / 2, f.nx, f.nz) })).sort((a, b) => a.gap - b.gap);
  const front = faces[0]; if (front.gap > 60) return false;
  const ry = Math.atan2(front.nx, front.nz); // model +z (its front) turned toward the road
  if (tall) { // one real tower, scaled to roughly the lot's height, on a granite plaza
    const fit = pool.filter(e => Math.max(e.w, e.d) < Math.min(w, d) * 1.15); let e = pick(fit.length ? fit : pool);
    const sOf = e => clamp(Math.min(h / e.h, Math.min(w, d) * .95 / Math.max(e.w, e.d)), .7, LIB_NAMED != null ? 2.2 : 1.7);
    if (LIB_NAMED != null) { /* a named tower (the hotel and co.): the model that comes closest to its real height, a different one per tower */
      const uniq = [...new Set(pool)].sort((a, b) => Math.abs(a.h * sOf(a) - h) - Math.abs(b.h * sOf(b) - h)); e = uniq[LIB_NAMED % Math.min(3, uniq.length)]; }
    const s = sOf(e);
    sbox(cx, -.1, cz, w, .14, d, MAT.granite || MAT.concrete, false, 6); placeLibBuilding(e, cx, cz, ry, s); return true;
  }
  // a row along the front, and (if the back also faces a road) a row along the back; a plain core fills the middle
  const rows = [front]; const back = faces.find(f => f.nx === -front.nx && f.nz === -front.nz); if (back && back.gap < 14) rows.push(back);
  const depth = rows.length > 1 ? front.dep / 2 : front.dep;
  let minH = 1e9, placed = 0;
  for (const F of rows) {
    const ryF = Math.atan2(F.nx, F.nz), tx = F.nz !== 0 ? 1 : 0, tz = F.nx !== 0 ? 1 : 0; // along the face
    const fx = cx + F.nx * (F.nx ? w : d) / 2 * (F.nx ? 1 : 0), fz = cz + F.nz * d / 2;
    const ax0 = F.nz !== 0 ? x0 : z0, ax1 = F.nz !== 0 ? x1 : z1;
    let u = ax0;
    for (let guard = 0; guard < 12 && ax1 - u > 7; guard++) {
      const room = ax1 - u, cands = pool.filter(e => e.w <= room + 1 && e.d * .7 <= depth); if (!cands.length) break;
      const e = pick(cands), s = clamp(Math.min(depth / e.d, 1.25, room / e.w), .75, 1.25), ww = e.w * s, dd = e.d * s;
      const along = u + ww / 2, inward = dd / 2, px = F.nz !== 0 ? along : (F.nx > 0 ? x1 - inward : x0 + inward), pz = F.nz !== 0 ? (F.nz > 0 ? z1 - inward : z0 + inward) : along;
      placeLibBuilding(e, px, pz, ryF, s); minH = Math.min(minH, e.h * s); F.minDD = Math.min(F.minDD || 1e9, dd); u += ww; placed++;
    }
  }
  if (!placed) return false;
  // the space behind the rows: a lower core so nothing is see-through from the side streets
  if (minH < 1e9) { // tucked in behind the rows (it used to sit 1.5 m behind the fronts and show through every gap)
    let a0 = x0 + 1.5, a1 = x1 - 1.5, b0 = z0 + 1.5, b1 = z1 - 1.5;
    for (const F of rows) { const k = Math.max(0, (F.minDD || 0) - 2); if (F.nz < 0) b0 = Math.max(b0, z0 + k); else if (F.nz > 0) b1 = Math.min(b1, z1 - k); else if (F.nx < 0) a0 = Math.max(a0, x0 + k); else a1 = Math.min(a1, x1 - k); }
    if (a1 - a0 > 3 && b1 - b0 > 3) sbox((a0 + a1) / 2, 0, (b0 + b1) / 2, a1 - a0, Math.max(6, minH * .7), b1 - b0, pick([MAT.f2, MAT.f6, MAT.f1]), true, 8); }
  return true;
}
