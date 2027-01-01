'use strict';
// ======================================================================
//  Real vehicle models (Sketchfab, CC-BY 4.0 — Daniel Zhabotinsky's fictional-brand cars; see assets/CREDITS.txt).
//  Each model is split into a body (one mesh per material, so crashes can still dent it) and four wheel pivots
//  that spin and are shot out like before. Traffic is repainted in a spread of colours; police, SWAT and the
//  ambulance keep their liveries. The real model is drawn within ~45 m; past that the light procedural car takes
//  over, so a street full of traffic stays cheap on an old GPU. Parked (static) cars near you are swapped for
//  real ones too.
// ======================================================================
const VEHICLE_FILES = ['fairheaven', 'cop', 'negotiator', 'lct95', 'shvan', 'armored', 'taxi', 'ambulance', 'riverside', 'kiri'];
/* newer real-world cars (Sketchfab, CC-BY / CC-BY-NC-SA): fronts on +z in the files, so turned a quarter and scaled to their real length */
const VEHICLE_EXTRA = { x_model3: { len: 4.69 }, x_corolla: { len: 4.55 }, x_smart: { len: 2.7 }, x_cybertruck: { len: 5.68, oneOfTwo: true }, x_escalade: { len: 5.7 } };
const VEHICLE_MODELS = { sedan: ['fairheaven', 'negotiator', 'riverside', 'kiri', 'fairheaven', 'taxi', 'x_model3', 'x_corolla', 'x_smart', 'x_model3'], police: ['cop'], interceptor: ['negotiator'], suv: ['shvan', 'x_cybertruck', 'x_escalade', 'shvan'], van: ['lct95', 'shvan', 'ambulance'], swat: ['armored'] };
const NO_TINT = new Set(['cop', 'taxi', 'ambulance', 'armored']);
const VEH_NEAR = 45, _vfr = new THREE.Frustum(), _vpm = new THREE.Matrix4(), _vsp = new THREE.Sphere();
function loadVehicleModels(gl, start, done, prog) {
  ASSETS.veh = {};
  setTimeout(() => gl.load('assets/vehicles/semi.glb', g => { try { ASSETS.semi = prepSemi(g.scene); } catch (e) { console.warn(e); } }), 12000); // only the ending needs it
  for (const n of VEHICLE_FILES) { start(); gl.load('assets/vehicles/' + n + '.glb', g => { try { ASSETS.veh[n] = prepVehicle(g.scene, n); } catch (e) { console.warn('vehicle prep', n, e); } done(); }, prog && prog('veh_' + n), () => done()); }
  for (const n in VEHICLE_EXTRA) { start(); gl.load('assets/vehicles/' + n + '.glb', g => { try { const M = prepVehicle(normExtraVehicle(g.scene, VEHICLE_EXTRA[n]), n); M.sizeFromModel = true; ASSETS.veh[n] = M; } catch (e) { console.warn('vehicle prep', n, e); } done(); }, prog && prog('veh_' + n), () => done()); }
}
/* some files hold all their windows in one mesh: cut it into connected pieces, so that a shot breaks the window it hits and not all of them */
function splitPanes(geo, hgt) {
  const pos = geo.attributes.position, ix = geo.index, n = ix ? ix.count : pos.count, at = i => ix ? ix.getX(i) : i, id = new Map(), par = [], key = new Int32Array(n), find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < n; i++) { const v = at(i), k = Math.round(pos.getX(v) * 250) + ',' + Math.round(pos.getY(v) * 250) + ',' + Math.round(pos.getZ(v) * 250); let q = id.get(k); if (q == null) { q = par.length; par.push(q); id.set(k, q); } key[i] = q; }
  for (let i = 0; i + 2 < n; i += 3) { const a = find(key[i]); par[find(key[i + 1])] = a; par[find(key[i + 2])] = a; }
  const C = new Map(); for (let i = 0; i + 2 < n; i += 3) { const r = find(key[i]); let c = C.get(r); if (!c) C.set(r, c = { t: [], b: new THREE.Box3() }); c.t.push(i); for (let k = 0; k < 3; k++) c.b.expandByPoint(_spV.fromBufferAttribute(pos, at(i + k))); }
  /* inner and outer skins of one window lie on top of each other: one pane */
  const panes = [], rest = []; for (const c of C.values()) { const s = c.b.getSize(new THREE.Vector3()), m = c.b.getCenter(new THREE.Vector3()); if (m.y < hgt * .5 || Math.hypot(s.x, s.y, s.z) < .3) { rest.push(...c.t); continue; } const same = panes.find(p => p.m.distanceTo(m) < .14); if (same) { same.t.push(...c.t); same.b.union(c.b); } else panes.push({ t: c.t.slice(), b: c.b, m }); }
  while (panes.length > 10) { panes.sort((a, b) => a.t.length - b.t.length); const p = panes.shift(), q = panes.reduce((a, b) => b.m.distanceTo(p.m) < a.m.distanceTo(p.m) ? b : a); q.t.push(...p.t); }
  if (panes.length === 1 && !rest.length) return [{ geo, pane: true, c: panes[0].m }];
  const cut = t => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) { const a = geo.attributes[k], s = a.itemSize, A = new a.array.constructor(t.length * 3 * s); let o = 0; for (const i of t) for (let q = 0; q < 3; q++) { const v = at(i + q); for (let c = 0; c < s; c++) A[o++] = a.array[v * s + c]; } g.setAttribute(k, new THREE.BufferAttribute(A, s, a.normalized)); } return g; };
  const out = panes.map(p => ({ geo: cut(p.t), pane: true, c: p.m })); if (rest.length) out.push({ geo: cut(rest) }); return out;
}
const _spV = new THREE.Vector3();
function prepVehicle(root, name) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3());
  // game frame: the model's front (+x) becomes +z, its left (−z) becomes +x; centred and standing on the ground
  const base = new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const body = new Map(), wparts = [], glassParts = [], steerParts = []; let steer = null, paintMat = null, paintArea = 0;
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = base.clone().multiply(o.matrixWorld), names = [o.name, o.parent && o.parent.name, o.parent && o.parent.parent && o.parent.parent.name].join(' ').toLowerCase();
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(m), cc = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    if (/wheel|tire|tyre|rim|hubcap/.test(names) && cc.y < .75 && sz.y < 1.3 && sz.z < 1.5 && sz.x < 1.2) { /* one wheel; a mesh spanning the car is body */ wparts.push({ geo: o.geometry, mat: o.material, m, c: cc }); return; }
    if (/steer|wheel/.test(names) && cc.y >= .75) { if (!steer) steer = cc.clone(); if (Math.max(sz.x, sz.y, sz.z) < .6 && !o.material.transparent) { steerParts.push([o.geometry, m, o.material]); return; } } /* on its own, so it can make way for the one your hands hold */
    if (name === 'cop' && /lightbar/.test(names)) return; // the police cruiser gets the game's own flashing bar instead
    const mn = (o.material.name || '').toLowerCase();
    if (/body|paint/.test(mn) || /body/.test(names)) { const a = sz.x * sz.z + sz.y * sz.z; if (/body|paint/.test(mn) && a > paintArea) { paintArea = a; paintMat = o.material; } }
    if (o.material.transparent || /glass/.test(mn)) { o.material.transparent = true; o.material.depthWrite = false; if (o.material.opacity > .6) o.material.opacity = .45; o.material.envMapIntensity = .9; glassParts.push({ geo: o.geometry, m, mat: o.material, c: cc }); return; } /* each pane kept on its own so a shot breaks one window */
    o.material.envMapIntensity = .9;
    (body.get(o.material) || body.set(o.material, []).get(o.material)).push([o.geometry, m]);
  });
  const parts = []; for (const [mat, list] of body) { mat.vertexColors = false; mat.vertexTangents = false; parts.push({ mat, geo: mergeGeos(list), paint: mat === paintMat }); } // merged geometry has no vertex colours
  /* real windows, each pane on its own; number plates, badges and lamp lenses are see-through too, but they are not windows */
  const hgt = box.max.y - box.min.y; for (const gp of glassParts) { gp.mat.vertexColors = false; gp.mat.vertexTangents = false; const G0 = mergeGeos([[gp.geo, gp.m]]); if (/plate|badge|orange|red|yellow|light_?f/i.test(gp.mat.name || '')) { parts.push({ mat: gp.mat, geo: G0, lens: true }); continue; }
    for (const q of splitPanes(G0, hgt)) parts.push(q.pane ? { mat: gp.mat, geo: q.geo, glass: true, c: q.c } : { mat: gp.mat, geo: q.geo, lens: true }); }
  for (const [geo, m, mat] of steerParts) { mat.vertexColors = false; mat.vertexTangents = false; parts.push({ mat, geo: mergeGeos([[geo, m]]), steer: true }); }
  // wheels: one pivot per corner at the tyre centre; the axle is the game's x axis
  const corners = {};
  for (const w of wparts) { const k = (w.c.x > 0 ? 'L' : 'R') + (w.c.z > 0 ? 'F' : 'B'); (corners[k] = corners[k] || []).push(w); }
  const wheels = Object.values(corners).map(list => {
    const cen = new THREE.Vector3(); let n = 0; for (const w of list) { cen.add(w.c); n++; } cen.multiplyScalar(1 / n);
    const byMat = new Map(); for (const w of list) { const mm = new THREE.Matrix4().makeTranslation(-cen.x, -cen.y, -cen.z).multiply(w.m); (byMat.get(w.mat) || byMat.set(w.mat, []).get(w.mat)).push([w.geo, mm]); }
    return { c: cen, parts: [...byMat].map(([mat, l]) => { mat.vertexColors = false; mat.vertexTangents = false; return { mat, geo: mergeGeos(l) }; }) };
  });
  const size = box.getSize(new THREE.Vector3()); // model frame: x = length
  const st = steer ? new THREE.Vector3(steer.x, steer.y, steer.z) : new THREE.Vector3(.4, .9, 1.2);
  return { name, parts, wheels, len: size.x, wid: size.z, height: size.y, roofY: size.y, noSteer: !steer, cam: steer ? null : { x: .4, y: Math.max(1.22, size.y * .72), z: .65 }, /* their windscreens are solid from inside: you look out from in front of it */ eye: steer ? { x: st.x, y: st.y + .32, z: st.z - .55 } : { x: size.z * .21, y: Math.min(size.y * .8, size.y - .24), z: size.x * .03 } }; /* no wheel in the file: sit where the front seat would be */
}
function pickVehicleModel(type) { const L = VEHICLE_MODELS[type]; if (!L || !ASSETS.veh) return null; if (pickVehicleModel.force && ASSETS.veh[pickVehicleModel.force]) return ASSETS.veh[pickVehicleModel.force]; /* a crowd car becoming real keeps its model */ const n = pick(L); return ASSETS.veh[n] || null; }
// called by makeVehicle once the light procedural car exists: add the real model alongside it
/* a downloaded car in its own frame → the game's: front +x, real length; keep only one if the file holds a pair */
function normExtraVehicle(root, cfg) {
  root.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(root);
  if (cfg.oneOfTwo) { const mid = (b.min.x + b.max.x) / 2, side = { lo: [], hi: [] }, tri = { lo: 0, hi: 0 }; root.traverse(o => { if (o.isMesh) { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), k = c.x > mid ? 'hi' : 'lo'; side[k].push(o); tri[k] += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); for (const o of side[tri.hi >= tri.lo ? 'lo' : 'hi']) o.parent.remove(o); /* keep the detailed truck */ root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root); }
  const s = cfg.len / Math.max(b.max.z - b.min.z, .001), w = new THREE.Group(); w.add(root); root.scale.multiplyScalar(s); w.rotation.y = Math.PI / 2; /* +z (front) → +x */ w.updateMatrixWorld(true); return w;
}
function attachVehicleModel(V, type, color, loList) {
  const M = pickVehicleModel(type); if (!M) return; if (M.sizeFromModel) { V.l = M.len; V.w = M.wid; } /* collision box from the real car */
  const hi = [];
  for (const p of M.parts) {
    let mat = p.mat;
    if (p.paint && !NO_TINT.has(M.name)) { mat = p.mat.clone(); mat.color = lin(color != null ? color : 0x8a8d91).multiplyScalar(1.15); mat.userData.cloned = true; }
    const m = new THREE.Mesh(p.geo, mat); m.castShadow = !p.glass && !p.lens; m.userData.hi = true; if (p.lens) m.userData.lens = true; if (p.glass) { m.userData.glass = true; m.userData.gc = p.c; } if (p.steer) m.userData.steer = true; V.g.add(m); hi.push(m);
  }
  for (const w of M.wheels) {
    const piv = new THREE.Group(); piv.position.copy(w.c); for (const p of w.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; piv.add(m); }
    piv.userData.hi = true; V.g.add(piv); hi.push(piv); V.wheels.push(piv);
  }
  V.model = M; V.hiParts = hi; V.loParts = loList; V._eye = { x: M.eye.x, y: M.eye.y, z: M.eye.z };
  // move the procedural light bar up onto the real roof
  if (V.bar && V.bar.length) { const S = VSPEC[type], dy = M.roofY - Math.max(...S.cab.map(p => p[1])); for (const o of V.g.children) if (o.userData.barPart) o.position.y += dy; }
  setVehicleDetail(V, true);
}
function setVehicleDetail(V, near) {
  if (!V.model || V.near === near) return; V.near = near;
  for (const o of V.hiParts) o.visible = near; for (const o of V.loParts) o.visible = !near; if (V.door) V.door.visible = near;
  if (V.glassLv >= 2) V.g.traverse(o => { if (o.isMesh && o.userData.glass && (o.userData.lv >= 2 || !o.userData.gc)) o.visible = false; }); /* broken panes stay broken */
}
// every few frames: real models near the camera, light ones far away
function vehicleDetailTick(dt) {
  vehicleDetailTick.t = (vehicleDetailTick.t || 0) - dt; if (vehicleDetailTick.t > 0) return; vehicleDetailTick.t = .2;
  const cx = camera.position.x, cz = camera.position.z, far = VIDEO.carDetail || 120;
  // the real model whenever the car is on screen; the light stand-in only while it's out of view
  camera.updateMatrixWorld(); _vpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _vfr.setFromProjectionMatrix(_vpm);
  for (const V of VEH) if (V.model) { const d = Math.hypot(V.x - cx, V.z - cz); _vsp.center.set(V.x, 1, V.z); _vsp.radius = 3.4; setVehicleDetail(V, V === PCAR || d < 12 || (d < far && _vfr.intersectsSphere(_vsp))); }
  parkedShowroomTick(cx, cz);
}
// ---------- parked (static, batched) cars: the nearest ones become real models ----------
const SHOWROOM = { slots: [], max: 10 };
function parkedShowroomTick(cx, cz) {
  if (!ASSETS.veh || typeof STATIC_CARS === 'undefined') return;
  const near = STATIC_CARS.filter(s => !s.taken && Math.abs(s.x - cx) < 32 && Math.abs(s.z - cz) < 32).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, SHOWROOM.max);
  const want = new Set(near);
  for (let i = SHOWROOM.slots.length - 1; i >= 0; i--) { const S = SHOWROOM.slots[i]; if (want.has(S.rec) && STATIC_CARS.includes(S.rec)) continue; if (S.g.parent) S.g.parent.remove(S.g); S.g.traverse(o => { if (o.material && o.material.userData.cloned) o.material.dispose(); }); if (STATIC_CARS.includes(S.rec)) showTagged(S.rec); SHOWROOM.slots.splice(i, 1); }
  for (const rec of near) {
    if (SHOWROOM.slots.some(S => S.rec === rec)) continue;
    const M = pickVehicleModelSeeded(rec); if (!M) continue;
    const g = new THREE.Group();
    for (const p of M.parts) { let mat = p.mat; if (p.paint && !NO_TINT.has(M.name)) { mat = p.mat.clone(); mat.userData.cloned = true; mat.color = lin(rec.hex != null ? rec.hex : 0x8a8d91).multiplyScalar(1.15); } const m = new THREE.Mesh(p.geo, mat); m.castShadow = true; g.add(m); }
    for (const w of M.wheels) { const piv = new THREE.Group(); piv.position.copy(w.c); for (const p of w.parts) piv.add(new THREE.Mesh(p.geo, p.mat)); g.add(piv); }
    g.position.set(rec.x, 0, rec.z); g.rotation.y = rec.h;
    const grp = rec.dist && DIST.built[rec.dist] ? DIST.built[rec.dist].group : scene; grp.add(g);
    hideTaggedKeep(rec); SHOWROOM.slots.push({ rec, g });
  }
}
function pickVehicleModelSeeded(rec) {
  const L = rec.type === 'police' ? VEHICLE_MODELS.police : rec.type === 'suv' ? VEHICLE_MODELS.suv : rec.type === 'interceptor' ? VEHICLE_MODELS.interceptor : VEHICLE_MODELS.sedan;
  const k = Math.abs(Math.round(rec.x * 7.3 + rec.z * 3.1)) % L.length; return ASSETS.veh[L[k]] || null;
}
// hide a tagged static batch but keep a copy so it can be shown again
function hideTaggedKeep(t) {
  if (!t.saved) t.saved = t.ranges.map(([g, s, n]) => g.attributes.position.array.slice(s * 3, (s + n) * 3));
  for (const [g, s, n] of t.ranges) { g.attributes.position.array.fill(0, s * 3, (s + n) * 3); g.attributes.position.needsUpdate = true; }
}
function showTagged(t) {
  if (!t.saved) return; t.ranges.forEach(([g, s], i) => { g.attributes.position.array.set(t.saved[i], s * 3); g.attributes.position.needsUpdate = true; });
}

// the freight truck of the ending (Sketchfab "Logistics Semi-Truck", CC-BY): baked, cab toward +z like the old one, standing on the ground
function prepSemi(scene) {
  const list = bakeToWorld(scene), b = new THREE.Box3(); for (const [g] of list) { g.computeBoundingBox(); b.union(g.boundingBox); }
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = 18 / Math.max(s.x, s.z), rot = s.x > s.z ? new THREE.Matrix4().makeRotationY(-Math.PI / 2) : new THREE.Matrix4();
  const M = new THREE.Matrix4().makeScale(k, k, k).multiply(rot).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
  const byMat = new Map(); for (const [g, m] of list) (byMat.get(m) || byMat.set(m, []).get(m)).push([g, M]);
  for (const m of byMat.keys()) { if (m.metalness != null) { m.metalness = Math.min(m.metalness, .35); m.roughness = Math.max(m.roughness, .35); } m.envMapIntensity = 1; if (m.color && m.color.r + m.color.g + m.color.b < .05 && m.map) m.color.setRGB(1, 1, 1); m.vertexColors = false; if (m.transparent) { m.transparent = false; m.depthWrite = true; m.alphaTest = .45; } m.needsUpdate = true; } // fully metallic paint reads as black without reflections; one blended material for the whole truck sorts badly, so cut it out instead
  return [...byMat].map(([mat, l]) => { mat.vertexTangents = false; return { mat, geo: mergeGeos(l) }; });
}
