'use strict';
// ======================================================================
//  The map is four districts in a 2×2 layout, loaded around you unit by
//  unit (see the world system below and Esc → Video Settings).
//    lab       x -390..390,  z -390..390   the institute's neighbourhood
//    stores    x  390..940,  z -390..390   Market District (shops)
//    commerce  x -390..390,  z  390..940   Civic District (police, hospital, gun store, pawn, rental…)
//    downtown  x  390..940,  z  390..940   Downtown (skyscrapers)
// ======================================================================
const NEW_LINES = [450, 540, 630, 720, 810, 900];
const DISTRICTS = {
  lab: { name: 'Helix District', x0: -390, x1: 390, z0: -390, z1: 390, seed: 11 },
  stores: { name: 'Market District', x0: 390, x1: 940, z0: -390, z1: 390, xr: NEW_LINES, zr: ROADS, seed: 23 },
  commerce: { name: 'Civic District', x0: -390, x1: 390, z0: 390, z1: 940, xr: ROADS, zr: NEW_LINES, seed: 37 },
  downtown: { name: 'Downtown', x0: 390, x1: 940, z0: 390, z1: 940, xr: NEW_LINES, zr: NEW_LINES, seed: 53 },
};
const districtAt = (x, z) => x < 390 ? (z < 390 ? 'lab' : 'commerce') : (z < 390 ? 'stores' : 'downtown');
const DIST = { streaming: true, cull: 140, cur: null, built: {}, labCity: false };
// ======================================================================
//  The world system (replaces the old district loading screens), modelled on Minecraft:
//  - The city is cut into units: every city block, every strip between districts, every stretch of the
//    city limit, plus one "base" per district (its roads, street lights and traffic). Each unit has its own
//    seed, so it always comes out the same no matter which order things load in.
//  - Render distance (in 64 m chunks): units inside it are built in the background, nearest first,
//    a little each frame (Chunk builder: Threaded / Semi-blocking / Fully blocking). Units that drift out of
//    range are hidden, and deleted once they are well outside it.
//  - Simulation distance: people and traffic beyond it are frozen. Entity distance: they're not drawn.
//  - Distant horizons: past the render distance the city is drawn from a cheap capture of its real layout.
//  - Only what you can see is drawn: every unit and skyline chunk is its own mesh, so anything off-screen is skipped.
// ======================================================================
const WORLD = { units: [], byId: {}, mapped: new Set(), propReg: {}, propDirty: new Set(), propMeshes: {}, propGroup: null, lodGroup: null, t: 0, mapT: 0, propT: 0, built: 0, lastMs: 0, blockShown: false };
const unitDistrict = id => String(id || '').split('|')[0];
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function entityRange() { return Math.round(140 * VIDEO.entity / 100); }
DIST.cull = entityRange();
// ---------- the unit list ----------
function defineUnits() {
  if (WORLD.units.length) return;
  const add = u => { WORLD.units.push(u); WORLD.byId[u.id] = u; };
  for (const [d, D] of Object.entries(DISTRICTS)) {
    if (D.x0 == null) continue;
    add({ id: d + '|base', d, kind: 'base', x0: D.x0, z0: D.z0, x1: D.x1, z1: D.z1 });
    const centers = d === 'lab' ? BLOCKS.flatMap(bx => BLOCKS.map(bz => [bx, bz])) : blockCenters(D);
    for (const [bx, bz] of centers) add({ id: `${d}|b${bx},${bz}`, d, kind: 'block', bx, bz, x0: bx - 45, z0: bz - 45, x1: bx + 45, z1: bz + 45 });
    gapSegments(d).forEach((g, k) => add(Object.assign({ id: `${d}|g${k}`, d, kind: 'gap' }, g)));
  }
  edgeSegments().forEach((g, k) => add(Object.assign({ id: `${g.d}|e${k}`, kind: 'edge' }, g)));
}
function unitDist(u, x, z) { const dx = Math.max(u.x0 - x, 0, x - u.x1), dz = Math.max(u.z0 - z, 0, z - u.z1); return Math.hypot(dx, dz); }
// ---------- build bookkeeping: everything a unit (or an interior) creates is tagged so it can be removed ----------
let BUILD_DIST = null;
{ const _ac = addCollider; addCollider = function (b) { if (BUILD_DIST) b.dist = BUILD_DIST; return _ac(b); }; }
function seeded(seed) { // mix the seed first so neighbouring seeds (room 701, 702…) give unrelated sequences
  let s = (seed ^ 0x9e3779b9) >>> 0; s = Math.imul(s ^ (s >>> 16), 0x85ebca6b) >>> 0; s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35) >>> 0; s = (s ^ (s >>> 16)) >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function beginBuild(id, seed) {
  const rec = { group: new THREE.Group(), lights: LIGHTPTS.length, doors: DOORS.length, panes: PANES.length, inter: INTERACTS.length, cover: COVER.length, actors: [], vehicles: [], shops: [], peds: [], mapr: MAPR.length };
  rec.realScene = scene; rec.rnd = Math.random; Math.random = seeded(seed != null ? seed : DISTRICTS[id].seed);
  scene = rec.group; BUILD_DIST = id; for (const k in PROP_PLACE) PROP_PLACE[k] = [];
  if (id.includes('|')) BATCH_CHUNK = 256; // a unit is at most ~90 m across: one mesh per material per unit keeps draw calls down
  return rec;
}
function endBuild(id, rec) {
  flushBatches(rec.group); BATCH_CHUNK = 0;
  if (id.includes('|')) { for (const k in PROP_PLACE) if (PROP_PLACE[k].length) { (WORLD.propReg[k] = WORLD.propReg[k] || new Map()).set(id, PROP_PLACE[k]); WORLD.propDirty.add(k); PROP_PLACE[k] = []; } }
  else buildPropInstances();
  if (WIRES.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(WIRES, 3)); rec.group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a1a1a }))); WIRES.length = 0; }
  Math.random = rec.rnd; scene = rec.realScene; BUILD_DIST = null;
  rec.group.traverse(o => { if (o.material && o.material.isMeshStandardMaterial && !o.material.vertexColors) o.material.envMapIntensity = .45; });
  scene.add(rec.group);
  rec.lightList = LIGHTPTS.slice(rec.lights); rec.doorList = DOORS.slice(rec.doors); rec.paneList = PANES.slice(rec.panes); rec.interList = INTERACTS.slice(rec.inter);
  for (const b of BOXES) if (b.dist === id && b.cover && b.y1 > .6 && b.y1 < 1.7) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; COVER.push([b.x0 - .55, cz], [b.x1 + .55, cz], [cx, b.z0 - .55], [cx, b.z1 + .55]); }
  rec.coverList = COVER.slice(rec.cover);
  DIST.built[id] = rec; WORLD.mapDirty = true; if (id === 'interior') buildMapCanvas();
}
function unloadDistrict(id) {
  const rec = DIST.built[id]; if (!rec) return;
  scene.remove(rec.group); rec.group.traverse(o => { if (o.geometry && !o.isInstancedMesh && !o.userData.sharedGeo) o.geometry.dispose(); }); /* knocked-over props share their prop's geometry */
  for (let i = BOXES.length - 1; i >= 0; i--) { const b = BOXES[i]; if (b.dist !== id) continue; BOXES.splice(i, 1);
    for (let ix = Math.floor(b.x0 / CELL); ix <= Math.floor(b.x1 / CELL); ix++) for (let iz = Math.floor(b.z0 / CELL); iz <= Math.floor(b.z1 / CELL); iz++) { const a = GRID.get(gkey(ix, iz)); if (a) { const j = a.indexOf(b); if (j >= 0) a.splice(j, 1); } } }
  const drop = (arr, list) => { const S = new Set(list); for (let i = arr.length - 1; i >= 0; i--) if (S.has(arr[i])) arr.splice(i, 1); };
  drop(LIGHTPTS, rec.lightList); drop(DOORS, rec.doorList); drop(PANES, rec.paneList); drop(INTERACTS, rec.interList); drop(COVER, rec.coverList);
  for (const V of rec.vehicles || []) if (V !== PCAR && !V.owned) V.g.traverse(o => { if (o.userData && o.userData.dg && o.geometry) o.geometry.dispose(); }); /* dented clones */
  for (const a of rec.actors.concat(rec.peds)) if (!a.gone) removeActor(a);
  for (const V of rec.vehicles) { if (V === PCAR || V.owned) continue; scene.remove(V.g); V.gone = true; drop(VEH, [V]); drop(TRAFFIC, [V]); V.g.traverse(o => { if (o.material && o.material.userData && o.material.userData.cloned) o.material.dispose(); }); } // the car you're driving (or own) comes with you
  for (const s of rec.shops) shopDespawn(s); drop(SHOPLIST, rec.shops);
  for (let i = STATIC_CARS.length - 1; i >= 0; i--) if (STATIC_CARS[i].dist === id) STATIC_CARS.splice(i, 1);
  for (const k in WORLD.propReg) if (WORLD.propReg[k].delete(id)) WORLD.propDirty.add(k);
  if (id === 'lab|base') { DIST.labCity = false; PEDS.length = 0; }
  delete DIST.built[id];
}
// ---------- building one unit ----------
function buildUnit(u) {
  const t0 = performance.now(), m0 = MAPR.length;
  const rec = beginBuild(u.id, strHash(u.id) ^ (DISTRICTS[u.d].seed * 2654435761 >>> 0));
  try {
    if (u.kind === 'base') { if (u.d === 'lab') { labBase(); DIST.labCity = true; } else newDistrictBase(u.d, rec); pavedUnderlay(u.d); }
    else if (u.kind === 'block') { if (u.d === 'lab') buildBlock(u.bx, u.bz); else newDistrictBlock(u.d, u.bx, u.bz, rec); }
    else if (u.kind === 'gap') buildGapSegment(u);
    else if (u.kind === 'edge') buildEdgeSegment(u);
    if (typeof placeEntrances === 'function') placeEntrances(u.id);
    if (typeof deadUnitDressing === 'function') deadUnitDressing(u, rec);
  } catch (e) { console.error('unit build failed', u.id, e); }
  finally { endBuild(u.id, rec); }
  if (WORLD.mapped.has(u.id)) MAPR.length = m0; else WORLD.mapped.add(u.id); // the minimap remembers what you've seen
  if (u.kind === 'base') { if (u.d === 'lab') { const t1 = TRAFFIC.length, a1 = ACTORS.length; spawnTraffic(); spawnPeds(); rec.vehicles = TRAFFIC.slice(t1); rec.peds = ACTORS.slice(a1); } else spawnDistrictLife(u.d, rec); }
  if (typeof AFTER !== 'undefined' && AFTER.dead && u.kind === 'base' && u.d === 'lab') { for (const V of rec.vehicles) { scene.remove(V.g); V.gone = true; } for (const a of rec.peds) removeActor(a); TRAFFIC.length = 0; }
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on) rec.group.visible = false;
  if (G && !P.inCar && P.alive && !(typeof INTERIOR !== 'undefined' && INTERIOR.on) && typeof freeSpot === 'function') freeSpot(P); // never trap the player inside something that just appeared
  WORLD.lastMs = performance.now() - t0; WORLD.built++;
}
function wantedUnits(px, pz) {
  const R = VIDEO.render * CHUNK, out = [];
  for (const u of WORLD.units) { if (DIST.built[u.id]) continue; const d = unitDist(u, px, pz); if (d <= R) out.push([u.kind === 'base' ? -1 : d, u]); }
  out.sort((a, b) => a[0] - b[0]); return out.map(e => e[1]);
}
function playerXZ() { return [P.inCar && PCAR ? PCAR.x : P.x, P.inCar && PCAR ? PCAR.z : P.z]; }
// called every frame; returns true only while "Fully blocking" is showing its loading screen
function worldTick(raw) {
  if (!G || G.ended || CUT.on) return false;
  defineUnits();
  const [px, pz] = playerXZ(), R = VIDEO.render * CHUNK;
  const d = districtAt(px, pz); if (d !== DIST.cur) { const first = DIST.cur == null; DIST.cur = d; if (!first) toast(DISTRICTS[d].name, 2.5); }
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on) return false;
  WORLD.t -= raw;
  if (WORLD.t <= 0) { WORLD.t = .25;
    for (const id of Object.keys(DIST.built)) { const u = WORLD.byId[id]; if (!u) continue; const rec = DIST.built[id], dd = unitDist(u, px, pz);
      const vis = dd <= R + 16; if (rec.group.visible !== vis) { rec.group.visible = vis; for (const k in WORLD.propReg) if (WORLD.propReg[k].has(id)) WORLD.propDirty.add(k); }
      if (dd > R + 150 && !(u.kind === 'base' && u.d === DIST.cur)) unloadDistrict(id); }
    lodTick(px, pz, R);
  }
  WORLD.mapT -= raw; if (WORLD.mapDirty && WORLD.mapT <= 0) { WORLD.mapT = 2; WORLD.mapDirty = false; buildMapCanvas(); }
  if (WORLD.treeAt && (px - WORLD.treeAt[0]) ** 2 + (pz - WORLD.treeAt[1]) ** 2 > 900) WORLD.propDirty.add('treeM'); /* trees swap model/impostor as you move */
  if (WORLD.nearAt && (px - WORLD.nearAt[0]) ** 2 + (pz - WORLD.nearAt[1]) ** 2 > 400) { WORLD.nearAt = null; for (const k in PROP_NEAR) if (WORLD.propReg[k]) WORLD.propDirty.add(k); }
  WORLD.propT -= raw; if (WORLD.propDirty.size && WORLD.propT <= 0) { WORLD.propT = .4; flushWorldProps(); }
  const pend = wantedUnits(px, pz);
  if (!pend.length) { if (WORLD.blockShown) { WORLD.blockShown = false; loadScreen(false); } return false; }
  if (VIDEO.builder === 'blocking') {
    if (!WORLD.blockShown) { WORLD.blockShown = true; loadScreen(true, 'Loading terrain…'); return true; }
    for (const u of pend) buildUnit(u); flushWorldProps(); WORLD.blockShown = false; loadScreen(false); CLOCK.getDelta(); return true;
  }
  if (VIDEO.builder === 'threaded' && WORLD.lastMs > 40 && !WORLD.skipped) { WORLD.skipped = true; return false; } // a slow block last frame: give this frame to the game
  WORLD.skipped = false;
  const budget = VIDEO.builder === 'semi' ? 28 : 6, t0 = performance.now();
  for (const u of pend) { buildUnit(u); if (performance.now() - t0 > budget) break; }
  return false;
}
// world props (lamps, hydrants, benches, trees…): one instanced mesh per model for everything loaded and in range
// ---------- far trees: a picture of the real tree on two crossed cards, rendered once from the model ----------
/* heavy indoor fittings (shop shelves are ~15k triangles each, and there are hundreds): drawn only within this many metres of you */
const PROP_NEAR = { lamp: 200, snackshelf: 45, bicycle: 70, scooter: 70, cafechair: 50, cafetable: 50, register: 55, shelfW: 50, payphone: 70, plant: 60, plant2: 60, plant3: 60, armchair: 50, microscope: 40, chemset: 40 };
const TREE_NEAR = 70; let _treeImp = null;
function treeImpostor() {
  if (_treeImp !== null) return _treeImp; const T = ASSETS.props.treeM; if (!T || !renderer) return null;
  try {
    const W = 256, Hh = 512, rt = new THREE.WebGLRenderTarget(W, Hh, { format: THREE.RGBAFormat }); rt.texture.encoding = THREE.sRGBEncoding;
    const S_ = new THREE.Scene(), g = new THREE.Group(); for (const p of T.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.applyMatrix4(p.m); g.add(m); } S_.add(g);
    S_.add(new THREE.HemisphereLight(0xffffff, 0x6a6a62, .42)); const dl = new THREE.DirectionalLight(0xffffff, .38); /* soft and dim: the card is lit again by the real sun, so a bright picture came out snow-white */ dl.position.set(3, 6, 5); S_.add(dl);
    const sz = T.size, hw = Math.max(sz.x, sz.z) / 2 * 1.05, h = sz.y * 1.03, cam = new THREE.OrthographicCamera(-hw, hw, h, 0, -50, 50); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
    /* square the card to the picture: the ortho frame is 2hw × h, the target W × Hh */
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), prevRT = renderer.getRenderTarget();
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; try { renderer.render(S_, cam); } finally { renderer.toneMapping = tm; } renderer.setRenderTarget(prevRT); renderer.setClearColor(cc, ca);
    const card = (ry) => { const q = new THREE.PlaneGeometry(hw * 2, h); q.translate(0, h / 2, 0); q.rotateY(ry); const n = q.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return q; }; /* normals up: lit like the canopy from above */
    const geo = mergeGeos([[card(0), new THREE.Matrix4()], [card(Math.PI / 2), new THREE.Matrix4()]]);
    const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(.68, .62, .7), map: rt.texture, alphaTest: .45, side: THREE.DoubleSide });
    _treeImp = { geo, mat, rt };
  } catch (e) { console.warn('tree impostor', e); _treeImp = false; }
  return _treeImp || null;
}
function flushWorldProps() {
  if (!WORLD.propGroup) { WORLD.propGroup = new THREE.Group(); scene.add(WORLD.propGroup); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  for (const k of WORLD.propDirty) {
    for (const im of WORLD.propMeshes[k] || []) { WORLD.propGroup.remove(im); im.dispose && im.dispose(); }
    WORLD.propMeshes[k] = []; const cullers = (WORLD.propCullers = WORLD.propCullers || {})[k] = []; /* render.js propCull */
    const P_ = ASSETS.props[k], reg = WORLD.propReg[k]; if (!P_ || !reg) continue;
    let L = []; for (const [id, list] of reg) { const rec = DIST.built[id]; if (rec && rec.group.visible) for (const e of list) L.push(e); }
    if (PROP_NEAR[k]) { const [px, pz] = playerXZ(), R2 = PROP_NEAR[k] ** 2; L = L.filter(e => (e[0] - px) ** 2 + (e[2] - pz) ** 2 < R2); WORLD.nearAt = [px, pz]; } /* shop fittings: only near you */
    if (k === 'treeM' && typeof treeImpostor === 'function') { /* near: the full model; far: a flat picture of it */
      const [px, pz] = playerXZ(), R2 = TREE_NEAR * TREE_NEAR, far = []; L = L.filter(e => { const n = (e[0] - px) ** 2 + (e[2] - pz) ** 2 < R2; if (!n) far.push(e); return n; });
      WORLD.treeAt = [px, pz]; const imp = treeImpostor(); if (imp && far.length) { const im = new THREE.InstancedMesh(imp.geo, imp.mat, far.length);
        far.forEach(([x, y, z, ry, s], i) => { E.set(0, ry, 0); Q.setFromEuler(E); V.set(x, y, z); S.set(s, s, s); M.compose(V, Q, S); im.setMatrixAt(i, M); });
        im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; WORLD.propGroup.add(im); WORLD.propMeshes[k].push(im); cullers.push(propCullRec([im])); } }
    if (!L.length) continue; const ims = [];
    for (const part of P_.parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, L.length); im.castShadow = k !== 'treeM' || (typeof QUALITY !== 'undefined' && QUALITY.cur === 'high'); im.receiveShadow = true;
      L.forEach(([x, y, z, ry, s, tip], i) => { E.set(tip || 0, ry, 0); Q.setFromEuler(E); V.set(x, y, z); if (Array.isArray(s)) S.set(s[0], s[1], s[2]); else S.set(s, s, s); M.compose(V, Q, S).multiply(part.m); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; WORLD.propGroup.add(im); WORLD.propMeshes[k].push(im); ims.push(im);
    }
    if (ims.length) cullers.push(propCullRec(ims));
  }
  WORLD.propDirty.clear();
}
// ---------- distant horizons: the captured real layout, in 128 m chunks, shown only past the render distance ----------
function buildWorldLOD() {
  if (WORLD.lodGroup || typeof LOD_DATA === 'undefined') return;
  const g = new THREE.Group(), prev = scene; scene = g;
  try { for (const id in LOD_DATA) buildLOD(LOD_DATA[id]); BATCH_CHUNK = 128; flushBatches(g); } finally { BATCH_CHUNK = 0; scene = prev; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.lod = true; } });
  WORLD.lodGroup = g; scene.add(g); lodTick(P.x, P.z, VIDEO.render * CHUNK);
}
function lodTick(px, pz, R) {
  if (!WORLD.lodGroup) return; const on = VIDEO.lod && !(typeof INTERIOR !== 'undefined' && INTERIOR.on);
  for (const m of WORLD.lodGroup.children) { const c = m.userData.ck; if (!c) continue; const cx = (c.x + .5) * c.C, cz = (c.z + .5) * c.C; m.visible = on && Math.hypot(cx - px, cz - pz) > R + 20; }
}
// ---------- fog, view distance and the rest of the video settings ----------
function applyVideo() {
  const R = VIDEO.render * CHUNK;
  DIST.cull = entityRange();
  if (scene && scene.fog && scene.fog.density != null) { const far = VIDEO.lod ? Math.max(R * 1.9, 760) : R * 1.02; scene.fog.density = VIDEO.fog ? 1.73 / far : .00045; }
  if (camera) { camera.far = Math.max(420, VIDEO.lod ? 1500 : R + 260); camera.fov = VIDEO.fov; camera.updateProjectionMatrix(); }
  if (renderer) { renderer.toneMappingExposure = .7 + VIDEO.bright / 100 * .45; if (renderer.shadowMap.enabled !== (VIDEO.shadows && (QUALITY.cur === 'high' || QUALITY.cur === 'mid'))) { renderer.shadowMap.enabled = VIDEO.shadows && (QUALITY.cur === 'high' || QUALITY.cur === 'mid'); scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); } }
  if (typeof PASSES !== 'undefined' && PASSES.ssao) PASSES.ssao.enabled = !!VIDEO.smooth;
  if (typeof PASSES !== 'undefined' && PASSES.grade && PASSES.grade.uniforms && PASSES.grade.uniforms.exposure) PASSES.grade.uniforms.exposure.value = .75 + VIDEO.bright / 100 * .5;
  const hud = document.getElementById('hud'); if (hud) hud.style.zoom = [1, .8, 1, 1.25, 1.5][VIDEO.gui] || 1;
  for (const k in ASSETS.tex) for (const s in ASSETS.tex[k]) { const t = ASSETS.tex[k][s]; if (t && t.anisotropy !== VIDEO.aniso) { t.anisotropy = VIDEO.aniso; t.needsUpdate = true; } }
  if (WORLD.lodGroup) lodTick(P.x, P.z, R);
  if (typeof SKY !== 'undefined' && scene && scene.fog) { SKY.fog0 = scene.fog.density; if (renderer) SKY.exp0 = renderer.toneMappingExposure; }
}
// the old loading screen is still used by interiors (and by the Fully blocking chunk builder)
function loadScreen(on, text) {
  let el = $('loadscr'); if (!el) { el = document.createElement('div'); el.id = 'loadscr'; el.innerHTML = '<div><b id="loadt"></b><i><s></s></i><small>Building…</small></div>'; document.body.appendChild(el); }
  el.hidden = !on; if (text) $('loadt').textContent = text;
}
// ---------- filling the city: paved ground under every district ----------
function pavedUnderlay(d) {
  const D = DISTRICTS[d], y = -.19, h = .04;
  if (d === 'lab') { // around the institute's own grounds
    for (const [a, b, c, e] of [[D.x0, D.z0, D.x1, -37], [D.x0, 37, D.x1, D.z1], [D.x0, -37, -37, 37], [37, -37, D.x1, 37]]) sbox((a + c) / 2, y, (b + e) / 2, c - a, h, e - b, MAT.sidewalk, false, 4);
  } else sbox((D.x0 + D.x1) / 2, y, (D.z0 + D.z1) / 2, D.x1 - D.x0, h, D.z1 - D.z0, MAT.sidewalk, false, 4);
}
// every road line across the whole map (for routing police and traffic)
const ALL_X = [...new Set([...ROADS, ...NEW_LINES])].sort((a, b) => a - b), ALL_Z = ALL_X;
function lodMat(k) { const [a, i] = k.split('.'); const m = i != null ? (MAT[a] && MAT[a][+i]) : MAT[a]; return m && m.isMaterial ? m : MAT.concrete; }
// the strips between a district's last road and its border (each district's last road is ~70 m short of it): every district
// fills its own side with sidewalks and buildings, on the borders with other districts and on the outer edge of the map
function gapSegments(id) {
  if (id === 'lab') return []; // the lab's city has its own ring of buildings along every edge
  const D = DISTRICTS[id], X = D.xr, Z = D.zr, tall = id === 'downtown', strips = [], out = [];
  if (D.x1 === 390) strips.push(['x', X[X.length - 1] + 8, 390, Z, D.z0, D.z1, false]);
  if (D.x0 === 390 || D.x0 === -390) strips.push(['x', D.x0, X[0] - 8, Z, D.z0, D.z1, false]);
  if (D.z1 === 390) strips.push(['z', Z[Z.length - 1] + 8, 390, X, D.x0, D.x1, true]);
  if (D.z0 === 390 || D.z0 === -390) strips.push(['z', D.z0, Z[0] - 8, X, D.x0, D.x1, true]);
  for (const [axis, a, b, cross, from, to, skipCorner] of strips) {
    const segs = [];
    for (let i = 0; i < cross.length - 1; i++) segs.push([cross[i] + 8, cross[i + 1] - 8]);
    if (Math.abs(from) === 390 && !skipCorner) segs.push([from, cross[0] - 8]);
    if (to === 390 && !skipCorner) segs.push([cross[cross.length - 1] + 8, 390]);
    for (const [u0, u1] of segs) { if (u1 - u0 < 12) continue; const r = axis === 'x' ? [a, u0, b, u1] : [u0, a, u1, b];
      out.push({ axis, a, b, u0, u1, tall, x0: Math.min(r[0], r[2]), z0: Math.min(r[1], r[3]), x1: Math.max(r[0], r[2]), z1: Math.max(r[1], r[3]) }); }
  }
  return out;
}
function buildGapSegment(g) {
  const { axis, a, b, u0, u1, tall } = g, lo = Math.min(a, b), hi = Math.max(a, b);
  const box = (p0, p1, q0, q1) => axis === 'x' ? [p0, q0, p1, q1] : [q0, p0, q1, p1]; // p across the strip, q along it
  const [sx0, sz0, sx1, sz1] = box(lo, hi, u0, u1); sbox((sx0 + sx1) / 2, -.12, (sz0 + sz1) / 2, sx1 - sx0, .14, sz1 - sz0, MAT.sidewalk, false, 4); MAPR.push([sx0, sz0, sx1, sz1, '#7d7a72']);
  const n = u1 - u0 > 50 ? 2 : 1, step = (u1 - u0) / n;
  for (let k = 0; k < n; k++) {
    const [x0, z0, x1, z1] = box(lo + 4.5, hi - 4.5, u0 + k * step + 4, u0 + (k + 1) * step - 4);
    building(x0, z0, x1, z1, tall ? rand(45, 110) : rand(14, 40), tall ? pick(MAT.towers && MAT.towers.length ? MAT.towers : [MAT.f3, MAT.f5]) : pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]));
  }
  const road = Math.abs(a) === 390 ? b : a, inward = road === lo ? 1 : -1; // trees on the side that faces the road
  if (u1 - u0 > 30) for (const q of [u0 + 6, u1 - 6]) { const [tx, tz] = axis === 'x' ? [road + inward * 2.4, q] : [q, road + inward * 2.4]; tree(tx, tz); }
}
// the city doesn't stop dead at the edge of the map: a continuous wall of buildings just past it closes every road end and corner
function edgeSegments() {
  const out = [], step = 95, A = -446, B = 1036;
  const band = { w: [-440, -391], s: [-440, -391], e: [941, 992], n: [941, 992] };
  for (const side of ['w', 'e', 's', 'n']) for (let t = A; t < B; t += step) {
    const along = side === 'w' || side === 'e' ? 'z' : 'x', [p0, p1] = band[side];
    // the west/east bands run past the ends and fill the corner squares; the south/north bands stop at them
    const ta = along === 'x' ? Math.max(t, -391) : t, t1 = along === 'x' ? Math.min(B, t + step, 941) : Math.min(B, t + step); if (t1 - ta < 5) continue;
    const x0 = along === 'z' ? p0 : ta, x1 = along === 'z' ? p1 : t1, z0 = along === 'z' ? ta : p0, z1 = along === 'z' ? t1 : p1;
    const d = districtAt(clamp((x0 + x1) / 2, -380, 930), clamp((z0 + z1) / 2, -380, 930));
    out.push({ d, side, along, t0: ta, t1, p0, p1, x0, z0, x1, z1 });
  }
  return out;
}
function buildEdgeSegment(g) {
  const tall = g.d === 'downtown';
  // real buildings (and, downtown, construction sites with cranes) instead of the old plain boxes
  if (typeof libBuilding === 'function' && BLIB.ok && VIDEO.libBuildings !== false) {
    const face = { e: [-1, 0], w: [1, 0], n: [0, -1], s: [0, 1] }[g.side];
    let t = g.t0; const site = tall && typeof constructionSite === 'function' && g.t1 - g.t0 > 60 ? rand(g.t0, g.t1 - 58) : null;
    while (t < g.t1 - 8) {
      if (site != null && t >= site - 1 && t < site + 1) { const len = Math.min(58, g.t1 - t); const [x0, z0, x1, z1] = g.along === 'z' ? [g.p0, t, g.p1, t + len] : [t, g.p0, t + len, g.p1]; constructionSite(x0, z0, x1, z1, face[0], face[1]); t += len; continue; }
      const len = Math.min(site != null && t < site ? Math.max(9, site - t) : rand(26, 44), g.t1 - t), a = t + .4, b = t + len - .4; if (b - a < 8) { t += len; continue; }
      if (g.side === 'e' && a < AIRPORT_ROAD_Z + 12 && b > AIRPORT_ROAD_Z - 12) { t += len; continue; } /* the airport road goes through here */
      const [x0, z0, x1, z1] = g.along === 'z' ? [g.p0, a, g.p1, b] : [a, g.p0, b, g.p1];
      building(x0, z0, x1, z1, tall ? rand(55, 150) : rand(14, 40), tall ? pick(MAT.towers && MAT.towers.length ? MAT.towers : [MAT.f3, MAT.f5]) : pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]));
      t += len;
    }
    return;
  }
  for (let t = g.t0; t < g.t1 - 4;) {
    const len = Math.min(rand(22, 42), g.t1 - t), a = t + .4, b = t + len - .4, h = tall ? rand(55, 150) : g.d === 'stores' || g.d === 'commerce' ? rand(16, 52) : rand(14, 44);
    const mat = tall ? pick(MAT.towers && MAT.towers.length ? MAT.towers : [MAT.f3, MAT.f5]) : pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]);
    const [x0, z0, x1, z1] = g.along === 'z' ? [g.p0, a, g.p1, b] : [a, g.p0, b, g.p1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (g.side === 'e' && a < AIRPORT_ROAD_Z + 12 && b > AIRPORT_ROAD_Z - 12) { t += len; continue; }
    sbox(cx, 0, cz, x1 - x0, h, z1 - z0, mat, true, 8); sbox(cx, h - .2, cz, x1 - x0 + .5, .55, z1 - z0 + .5, MAT.precast, false, 2);
    if (Math.random() < .6) sbox(cx + rand(-6, 6), h + .35, cz + rand(-6, 6), rand(3, 6), rand(2, 3.5), rand(3, 6), MAT.precast, false, 2);
    t += len;
  }
}
function lodGround(col) { const n = parseInt(String(col).slice(1, 7), 16); if (isNaN(n)) return MAT.sidewalk; const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return g > r + 12 && g > b + 12 ? MAT.grass : r + g + b < 330 ? MAT.asphalt : MAT.sidewalk; }
function buildLOD(L) {
  BATCH_CHUNK = 128; try {
  for (const [a, b, c, d, col] of L.flat) {
    const w = c - a, h = d - b, cx = (a + c) / 2, cz = (b + d) / 2;
    if (col === '#5d6166' && Math.min(w, h) < 17 && Math.max(w, h) > 30) { // a road: lane markings run along it
      const len = Math.max(w, h), g = new THREE.PlaneGeometry(len, Math.min(w, h)), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 16);
      sgeo(g, MAT.road, cx, -.075, cz, -Math.PI / 2, 0, w > h ? 0 : Math.PI / 2);
    } else if (col === '#5d6166' || col === '#4a4f55') sbox(cx, -.11, cz, w, .02, h, MAT.lot, false, 8);
    else if (col === '#7d7a72') sbox(cx, -.1, cz, w, .02, h, MAT.sidewalk, false, 4);
  }
  for (const [cx, y0, cz, w, h, d, k, uv, ry] of L.boxes) sbox(cx, y0, cz, w * .97, h * .985, d * .97, lodMat(k), false, uv, ry);
  } finally { BATCH_CHUNK = 0; }
}

// ---------- new districts: roads, blocks, buildings, shops ----------
function blockCenters(D) { const out = []; for (let i = 0; i < D.xr.length - 1; i++) for (let j = 0; j < D.zr.length - 1; j++) out.push([(D.xr[i] + D.xr[i + 1]) / 2, (D.zr[j] + D.zr[j + 1]) / 2]); return out; }
function newDistrictBase(id, rec) {
  const D = DISTRICTS[id], W = 16;
  // roads
  for (const z of D.zr) { const a = D.xr[0] - 8 - (D.x0 > 0 ? 135 : 0), b = D.x1 === 390 ? 392 : D.xr[D.xr.length - 1] + 8, len = b - a; const g = new THREE.PlaneGeometry(len, W), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 16); sgeo(g, MAT.road, (a + b) / 2, -.05, z, -Math.PI / 2, 0, 0); MAPR.push([a, z - W / 2, b, z + W / 2, '#5d6166']); }
  for (const x of D.xr) { const a = D.zr[0] - 8 - (D.z0 > 0 ? 135 : 0), b = D.z1 === 390 ? 392 : D.zr[D.zr.length - 1] + 8, len = b - a; const g = new THREE.PlaneGeometry(len, W), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 16); sgeo(g, MAT.road, x, -.05, (a + b) / 2, -Math.PI / 2, 0, Math.PI / 2); MAPR.push([x - W / 2, a, x + W / 2, b, '#5d6166']); }
  for (const x of D.xr) for (const z of D.zr) { sgeo(new THREE.PlaneGeometry(W, W), MAT.inter, x, -.045, z, -Math.PI / 2, 0, 0);
    for (let k = -3; k <= 3; k++) for (const [ox, oz, rx] of [[k * 1.6, 9.6, 0], [k * 1.6, -9.6, 0], [9.6, k * 1.6, 1], [-9.6, k * 1.6, 1]]) sbox(x + ox, -.04, z + oz, rx ? 2.8 : .7, .01, rx ? .7 : 2.8, MAT.white, false); // zebra crossings
    for (const [sx, sz] of [[1, 1], [-1, -1]]) { const px = x + sx * 9.2, pz = z + sz * 9.2; sbox(px, 0, pz, .2, 4.6, .2, MAT.dark, false); sbox(px - sx * .6, 4.2, pz, .36, .9, .36, MAT.yellow, false); }
  }
  // the outer edge of the map: road ends and barricades
  for (const z of D.zr) if (D.x1 > 900) { if (typeof AIRPORT_ROAD_Z !== 'undefined' && Math.abs(z - AIRPORT_ROAD_Z) < 1) { sbox(926, -.06, z, 40, .12, 14, MAT.road, false, 10); continue; } /* open through to the airport road */ sbox(912, 0, z, .6, .95, 12, MAT.jersey, { barricade: true }); sbox(912, .7, z, .1, .3, 10, MAT.hazard, false, 1); }
  for (const x of D.xr) if (D.z1 > 900) { sbox(x, 0, 912, 12, .95, .6, MAT.jersey, { barricade: true }); sbox(x, .7, 912, 10, .3, .1, MAT.hazard, false, 1); }
  // city-limit ring on the outside edges
  const ring = (x0, z0, x1, z1) => { const h = rand(14, 36); sbox((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0), h, Math.abs(z1 - z0), pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]), true, 8); };
  if (D.x1 > 900) for (let i = 0; i < D.zr.length - 1; i++) ring(922, D.zr[i] + 9, 980, D.zr[i + 1] - 9);
  if (D.z1 > 900) for (let i = 0; i < D.xr.length - 1; i++) ring(D.xr[i] + 9, 922, D.xr[i + 1] - 9, 980);
  // street lights and trees along every road
  for (const z of D.zr) for (let x = D.xr[0] + 25; x < D.xr[D.xr.length - 1]; x += 30) for (const s of [-1, 1]) { if (D.xr.some(q => Math.abs(q - x) < 12)) continue; if ((Math.round(x / 30)) % 2) streetLight(x, z + s * 10.2, s); else tree(x + 6, z + s * 10.2); }
  for (const x of D.xr) for (let z = D.zr[0] + 25; z < D.zr[D.zr.length - 1]; z += 30) for (const s of [-1, 1]) { if (D.zr.some(q => Math.abs(q - z) < 12)) continue; if ((Math.round(z / 30)) % 2) streetLight(x + s * 10.2, z, s, true); else tree(x + s * 10.2, z + 6); }
}
function newDistrictBlock(id, bx, bz, rec) {
  const specials = DISTRICT_SPECIALS[id] || {};
  sbox(bx, -.12, bz, 74, .14, 74, MAT.sidewalk, false, 4); MAPR.push([bx - 37, bz - 37, bx + 37, bz + 37, '#7d7a72']); streetFurniture(bx, bz);
  const sp = specials[bx + ',' + bz]; if (sp) { sp(bx, bz, rec); return; }
  if (id === 'downtown') { downtownBlock(bx, bz, rec); blockKiosks(bx, bz); } else if (id === 'stores') marketBlock(bx, bz, rec); else civicBlock(bx, bz, rec);
}
// a row of 3–4 enterable shops along the south edge of a block, offices behind
function shopRow(bx, bz, rec, types) {
  const n = types.length, w = 66 / n;
  for (let i = 0; i < n; i++) { const x0 = bx - 33 + i * w + .6, x1 = x0 + w - 1.2; makeShop(types[i], x0, bz - 33, x1, bz - 19, 's', rec); }
  building(bx - 33, bz - 16, bx + 33, bz + 33, rand(14, 30), pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]));
}
function parkingLot(bx, bz, rec, full) {
  sbox(bx, -.1, bz, 66, .14, 66, MAT.lot, false, 6); MAPR.push([bx - 33, bz - 33, bx + 33, bz + 33, '#5d6166']);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const x = bx - 29 + c * 6.4, z = bz - 24 + r * 16; for (const s of [-1, 1]) sbox(x - 3.2, -.035, z + s * 2.6, .12, .01, 5, MAT.white, false); if (Math.random() < (full ? .85 : .5)) parkedCar(x, z + (r % 2 ? 0 : 0), r % 2 ? Math.PI : 0, rec, Math.random() < .25); }
}
function marketBlock(bx, bz, rec) {
  const t = Math.random();
  if (t < .55) shopRow(bx, bz, rec, shuffle(['convenience', 'fastfood', 'coffee', 'electronics', 'pharmacy', 'jeweler', 'liquor', 'clothing']).slice(0, 3 + (Math.random() < .5)));
  else if (t < .75) { parkingLot(bx, bz + 14, rec, true); makeShop(pick(['convenience', 'fastfood']), bx - 30, bz - 33, bx + 30, bz - 14, 's', rec); }
  else if (t < .88) { sbox(bx, -.1, bz, 66, .14, 66, MAT.grass, false, 6); for (let i = 0; i < 14; i++) tree(bx + rand(-30, 30), bz + rand(-30, 30)); for (let i = 0; i < 6; i++) streetBench(bx + rand(-25, 25), bz + rand(-25, 25), rand(0, TAU)); }
  else { building(bx - 33, bz - 33, bx + 33, bz + 33, rand(16, 34), pick([MAT.f1, MAT.f2, MAT.f4])); }
}
function civicBlock(bx, bz, rec) {
  const t = Math.random();
  if (t < .45) shopRow(bx, bz, rec, shuffle(['convenience', 'fastfood', 'coffee', 'pharmacy', 'clothing', 'liquor']).slice(0, 3));
  else if (t < .65) parkingLot(bx, bz, rec, true);
  else { const xm = bx + rand(-8, 8); building(bx - 33, bz - 33, xm - 2, bz + 33, rand(12, 26), pick([MAT.f1, MAT.f2, MAT.brick || MAT.f4])); building(xm + 2, bz - 33, bx + 33, bz + 33, rand(12, 26), pick([MAT.f1, MAT.f2, MAT.f6])); }
}
function downtownBlock(bx, bz, rec) {
  const t = Math.random();
  if (t < .45) { building(bx - 33, bz - 12, bx + 33, bz + 33, rand(60, 120), pick(MAT.towers && MAT.towers.length ? MAT.towers : [MAT.f3, MAT.f5])); shopRow2(bx, bz, rec); }
  else if (t < .65) { sbox(bx, -.1, bz, 66, .14, 66, MAT.granite || MAT.concrete, false, 6); for (let i = 0; i < 8; i++) tree(bx + rand(-28, 28), bz + rand(-28, 28)); sgeo(new THREE.CylinderGeometry(5, 5.4, .7, 24), MAT.concrete, bx, .35, bz); solid(bx - 5, 0, bz - 5, bx + 5, .7, bz + 5); cornerBoard(bx, bz, 11.5); }
  else if (t < .8) { parkingLot(bx, bz, rec, true); cornerBoard(bx, bz, 9.5); }
  else building(bx - 33, bz - 33, bx + 33, bz + 33, rand(70, 140), pick(MAT.towers && MAT.towers.length ? MAT.towers : [MAT.f3, MAT.f5]));
}
function shopRow2(bx, bz, rec) { const types = shuffle(['coffee', 'fastfood', 'convenience', 'jeweler', 'clothing']).slice(0, 3); const w = 22; types.forEach((ty, i) => makeShop(ty, bx - 33 + i * w + .6, bz - 33, bx - 33 + (i + 1) * w - .6, bz - 15, 's', rec)); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- life: traffic, pedestrians, crosswalks ----------
function spawnDistrictLife(id, rec) {
  if (typeof AFTER !== 'undefined' && AFTER.dead) return; // the dead city: nobody left
  const D = DISTRICTS[id], blocks = blockCenters(D), busy = id === 'downtown' ? 1.6 : id === 'stores' ? 1.25 : 1, packed = id === 'downtown' && typeof ambWanted === 'function' && ambWanted(); // downtown's crowds come from ambient.js
  const nCars = packed ? 0 : Math.round(34 * busy);
  for (let i = 0; i < nCars; i++) {
    const [bx, bz] = pick(blocks), c = [[bx - 45, bz - 45], [bx + 45, bz - 45], [bx + 45, bz + 45], [bx - 45, bz + 45]], dirn = Math.random() < .5 ? c : c.slice().reverse();
    const pts = laneOffset([dirn[3], ...dirn, dirn[0]], 3.4).slice(1, 5), tr = Math.random(), type = tr < .12 ? 'van' : tr < .27 ? 'suv' : 'sedan';
    const V = makeVehicle(type, pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0x2e5d3b, 0xc9a227, 0x8a8d91, 0xe8e8e6, 0x111111])); V.path = new Path(pts, 10, true); V.s = rand(0, V.path.len); V.spd = rand(8, 12); V.cur = V.spd; V.traffic = true; V.occupied = true;
    const p = V.path.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); TRAFFIC.push(V); rec.vehicles.push(V);
  }
  if (typeof spawnPatrols === 'function' && !packed) spawnPatrols(id, rec, id === 'downtown' ? 3 : 2); /* downtown's packed traffic has its own police cars */
  const nPeds = packed ? 0 : Math.round(18 * busy);
  for (let i = 0; i < nPeds; i++) {
    const [bx, bz] = pick(blocks), e = 35.3 + (i % 2) * .9, c = [[bx - e, bz - e], [bx + e, bz - e], [bx + e, bz + e], [bx - e, bz + e]];
    const a = spawnActor({ look: 'civilian', name: 'Pedestrian', team: 'civ', role: 'ped', x: 0, z: 0, h: 0, hp: 60, speed: 1.3, app: { fem: Math.random() < .45 } });
    a.path2 = new Path(i % 2 ? c : c.slice().reverse(), 2, true); a.ps = rand(0, a.path2.len); a.pspd = rand(1.05, 1.45); a.panic = 0; const p = a.path2.at(a.ps); a.x = p.x; a.z = p.z; a.h = p.h; rec.peds.push(a); PEDS.push(a);
  }
  // crosswalk crossers: people walking back and forth over the zebra crossings
  const nX = Math.round(8 * busy);
  for (let i = 0; i < nX; i++) {
    const x = pick(D.xr), z = pick(D.zr), ax = Math.random() < .5, s = Math.random() < .5 ? 1 : -1;
    const pts = ax ? [[x - 11, z + s * 9.6], [x + 11, z + s * 9.6]] : [[x + s * 9.6, z - 11], [x + s * 9.6, z + 11]];
    const a = spawnActor({ look: 'civilian', name: 'Pedestrian', team: 'civ', role: 'ped', x: 0, z: 0, h: 0, hp: 60, speed: 1.3, app: { fem: Math.random() < .45 } });
    a.path2 = new Path([pts[0], pts[1]], .5, true); /* there and back */ a.ps = rand(0, a.path2.len); a.pspd = rand(1.1, 1.5); a.panic = 0; a.crosser = true; const p = a.path2.at(a.ps); a.x = p.x; a.z = p.z; a.h = p.h; rec.peds.push(a); PEDS.push(a);
  }
}
// people far behind you are removed (Settings → distance); district loops keep the streets busy
function cullTick(dt) {
  if (!DIST.cull || !G) return; cullTick.t = (cullTick.t || 0) - dt; if (cullTick.t > 0) return; cullTick.t = 1;
  const px = P.inCar ? PCAR.x : P.x, pz = P.inCar ? PCAR.z : P.z, R = DIST.cull;
  for (const a of ACTORS) { if (a.gone || a.role !== 'ped') continue; const far = Math.abs(a.x - px) > R || Math.abs(a.z - pz) > R; a.m.g.visible = !far; a.culled = far; }
  for (const V of TRAFFIC) { const far = Math.abs(V.x - px) > R * 1.5 || Math.abs(V.z - pz) > R * 1.5; V.g.visible = !far || V === PCAR; }
}
