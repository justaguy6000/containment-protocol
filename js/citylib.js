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
function loadBuildingLibrary(gl, start, done) {
  for (const n of BLIB_FILES) { start(); gl.load('assets/buildings/' + n + '.glb', g => { try { prepBuildingSet(n, g.scene); } catch (e) { console.warn('building set', n, e); } done(); }, undefined, () => done()); }
}
function prepBuildingSet(set, scene) {
  scene.updateMatrixWorld(true); const nodes = [];
  scene.traverse(o => { if (/^(Downtown|Brownstone|MidCity|Industrial)_/.test(o.name) && !nodes.some(p => { let q = o.parent; while (q) { if (q === p) return true; q = q.parent; } return false; })) nodes.push(o); });
  const list = [];
  for (const node of nodes) {
    const parts = bakeToWorld(node), b = new THREE.Box3(); for (const [g] of parts) { g.computeBoundingBox(); b.union(g.boundingBox); }
    const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), T = new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z);
    const byMat = new Map(); for (const [g, m] of parts) { m.vertexColors = false; if (m.transparent) { m.transparent = false; m.alphaTest = .45; } m.envMapIntensity = .7; (byMat.get(m) || byMat.set(m, []).get(m)).push([g, T]); }
    const name = node.name.replace(/^(Downtown|Brownstone|MidCity|Industrial)_/, '');
    const e = { set, name, parts: [...byMat].map(([mat, l]) => ({ mat, geo: mergeGeos(l) })), w: s.x, d: s.z, h: s.y,
      kind: set === 'downtown' ? (s.y > 40 ? 'tower' : 'midrise') : set === 'brownstone' ? 'row' : set === 'midcity' ? 'shop' : 'industrial' };
    if (set === 'industrial' && /Tank|Crane|Radiotower|Watertower|Silo|Railroad|Trailer|Smth/.test(name)) continue; // keep the city to buildings
    list.push(e);
  }
  BLIB.sets[set] = list; BLIB.all.push(...list); BLIB.ok = BLIB.all.length > 0;
}
// which kinds of building suit which part of town
function libPool(tall, glass) {
  const d = BUILD_DIST ? unitDistrict(BUILD_DIST) : 'lab', S = BLIB.sets;
  if (tall && (glass || d === 'downtown')) return (S.downtown || []).filter(e => e.kind === 'tower');
  if (d === 'downtown') return (S.downtown || []).filter(e => e.kind === 'midrise').concat((S.brownstone || []).filter(e => e.h > 15));
  if (d === 'stores') return (S.midcity || []).concat(S.brownstone || [], S.midcity || []);
  if (d === 'commerce') return (S.brownstone || []).concat((S.downtown || []).filter(e => e.kind === 'midrise'), S.midcity || []);
  return (S.brownstone || []).concat(S.midcity || [], (S.downtown || []).filter(e => e.kind === 'midrise' && e.h < 30));
}
const LIB_LOD = { tower: 'f3', midrise: 'f4', row: 'f2', shop: 'f1', industrial: 'f6' };
// place one library building: (x, z) centre of its footprint, rotation r (multiple of 90°), uniform scale s
function placeLibBuilding(e, x, z, r, s) {
  for (const p of e.parts) sgeo(p.geo, p.mat, x, 0, z, 0, r, 0, s, s, s);
  const sw = Math.abs(Math.sin(r)) > .5, hw = (sw ? e.d : e.w) * s / 2, hd = (sw ? e.w : e.d) * s / 2;
  solid(x - hw, 0, z - hd, x + hw, e.h * s, z + hd);
  if (LOD_REC) LOD_REC.push([+x.toFixed(1), 0, +z.toFixed(1), +(hw * 2).toFixed(1), +(e.h * s).toFixed(1), +(hd * 2).toFixed(1), LIB_LOD[e.kind] || 'f2', 8, 0]);
  MAPR.push([x - hw, z - hd, x + hw, z + hd, '#2c3036']);
  if (typeof registerBuilding === 'function') registerBuilding(x - hw, z - hd, x + hw, z + hd, e.h * s, LIB_LOD[e.kind] === 'f3' ? MAT.f3 : MAT.f2, e.kind === 'tower');
  return [hw * 2, hd * 2];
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
    const fit = pool.filter(e => Math.max(e.w, e.d) < Math.min(w, d) * 1.15); const e = pick(fit.length ? fit : pool);
    const s = clamp(Math.min(h / e.h, Math.min(w, d) * .95 / Math.max(e.w, e.d)), .7, 1.7);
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
      placeLibBuilding(e, px, pz, ryF, s); minH = Math.min(minH, e.h * s); u += ww; placed++;
    }
  }
  if (!placed) return false;
  // the space behind the rows: a lower core so nothing is see-through from the side streets
  if (minH < 1e9) { const inset = 1.5; sbox(cx, 0, cz, w - inset * 2, Math.max(6, minH * .8), d - inset * 2, pick([MAT.f2, MAT.f6, MAT.f1]), true, 8); }
  return true;
}
