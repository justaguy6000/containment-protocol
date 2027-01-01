'use strict';
// ======================================================================
//  External assets: Microsoft Rocketbox avatars (MIT), Poly Haven props,
//  textures and HDRI sky (CC0). Everything falls back to the procedural
//  versions if a file can't be loaded.
// ======================================================================
const ASSETS = { avatars: {}, clips: {}, props: {}, tex: {}, sky: null, env: null, ok: false };
const AVATAR_FILES = ['Security_Male_01', 'Security_Female_01', 'Police_Male_01', 'Police_Male_03', 'Police_Female_01', 'Police_Male_02', 'Military_Male_02', 'Military_Male_04',
  'Medical_Female_02', 'Medical_Female_01', 'Medical_Male_03', 'Medical_Male_01', 'Medical_Female_03', 'Business_Female_01', 'Business_Female_02', 'Business_Male_04',
  'Business_Male_02', 'Male_Adult_08', 'Male_Adult_05', 'Female_Adult_01', 'Chef_Female_01', 'Construction_Male_01', 'Construction_Male_02'];
const PROP_FILES = { hydrant: ['fire_hydrant', .82], trash: ['metal_trash_can', 1.0], lamp: ['street_lamp_01', 7.6], barrier: ['concrete_road_barrier', .95], plant: ['potted_plant_01', 1.25], plant2: ['potted_plant_04', .9], bench: ['modular_street_seating', .5], planter: ['planter_box_01', .7],
  // Sketchfab (CC-BY / CC-BY-NC, see CREDITS): shop fittings and construction plant
  snackshelf: ['snack_shelf', 1.85], hotdog: ['hotdog_roller', .3], payphone: ['payphone', .55], crane: ['tower_crane', 0], scaffold: ['scaffolding', 0], excavator: ['excavator', 3.3], mixer: ['concrete_mixer_truck', 3.7], bricks: ['brick_stack', 1.0],
  // Poly Haven (CC0) models at their real-world size (height 0 = keep native scale)
  sofa: ['sofa_02', 0], armchair: ['modern_arm_chair_01', 0], desk: ['metal_office_desk', 0], shelfW: ['steel_frame_shelves_01', 2.1], shelfN: ['steel_frame_shelves_02', 0],
  register: ['CashRegister_01', .45], cafetable: ['round_wooden_table_01', .76], cafechair: ['dining_chair_02', 0], wetsign: ['WetFloorSign_01', 0], pullstation: ['fire_alarm', 0],
  ext: ['korean_fire_extinguisher_01', .6], cam: ['security_camera_02', 0], medbox: ['medical_box', 0], clock: ['wall_clock', 0], microscope: ['industrial_microscope', 0],
  chemset: ['chemistry_set', 0], crate: ['plastic_crate_01', 0], box: ['cardboard_box_01', 0], ammo: ['ammo_box', 0], milcrate: ['wooden_military_crate', 0], clipboard: ['clipboard', 0],
  plant3: ['potted_plant_02', 0], projector: ['projector_screen', 0], microwave: ['vintage_microwave', .32], stool: ['metal_stool_01', .7], seclight: ['security_light', 0],
  ubox1: ['utility_box_01', 0], ubox2: ['utility_box_02', 0], aircon: ['exterior_aircon_unit', 0], manhole: ['water_manhole_cover', 0], carcover: ['covered_car', 0], tyre: ['old_tyre', 0],
  shutter: ['rollershutter_door', 0], barrier2: ['concrete_road_barrier_02', 0], hedge: ['shrub_02', 0], treeM: ['linden_tree', 7.5], scooter: ['scooter', 1.15], bicycle: ['bicycle', 1.05], cessna: ['plane_cessna', 2.7], jetP: ['plane_jet', 4.3] };
const TEX_FILES = ['asphalt_02', 'concrete_pavement', 'concrete_tile_facade', 'brick_wall_001', 'painted_plaster_wall', 'floor_tiles_04', 'sparse_grass', 'metal_plate', 'rectangular_facade_tiles', 'concrete', 'asphalt_04',
  // building fronts baked from Poly Haven's modular facade kits (real 3D window modules rendered to textures)
  'kit_apt_double', 'kit_brick_grid', 'kit_apt_large', 'kit_brick_double',
  // photographed skyscraper facades (ambientCG, CC0)
  'facade001', 'facade006', 'facade018a', 'facade019a', 'facade020a', 'facade021a'];
// furniture for the tower interiors (Poly Haven, CC0): loaded only when you walk into a tower, freed from the GPU when you leave
const INTERIOR_PROPS = { bedG: ['GothicBed_01', 0], sofa1: ['Sofa_01', 0], sofa3: ['sofa_03', 0], armchair2: ['ArmChair_01', 0], lounge: ['mid_century_lounge_chair', 0], ctable: ['modern_coffee_table_01', 0], sidetable: ['side_table_01', 0], nightstand: ['ClassicNightstand_01', 0], chandelier: ['Chandelier_01', 0], pendant: ['modern_ceiling_lamp_01', 0], frame: ['hanging_picture_frame_02', 0], frameS: ['standing_picture_frame_01', 0], mirror: ['ornate_mirror_01', 0], drawers: ['drawer_cabinet', 0], sideboard: ['modern_wooden_cabinet', 0], pillows: ['throw_pillows_01', 0], stove: ['electric_stove', 0], coffeecart: ['CoffeeCart_01', 0], suitcase: ['vintage_suitcase', 0], laptop: ['classic_laptop', 0], fan: ['ceiling_fan', 0],
  // flats and offices (added for the enterable buildings)
  dtable: ['dining_table', 0], shelfB: ['wooden_bookshelf_worn', 0], cabinetP: ['painted_wooden_cabinet', 0], wardrobeG: ['GothicCabinet_01', 0], nstand2: ['painted_wooden_nightstand', 0],
  vase: ['ceramic_vase_01', 0], frameH: ['hanging_picture_frame_01', 0], frameF: ['fancy_picture_frame_01', 0], lamp2: ['desk_lamp_arm_01', 0], crt: ['television_02', 0],
  kettle: ['vintage_electric_kettle', 0], board: ['wooden_cutting_board', 0], pot: ['pot_enamel_01', 0], wine: ['wine_bottles_01', 0],
  plunger: ['plunger', 0], cleaner: ['all_purpose_cleaner', 0], duck: ['rubber_duck_toy', 0], basket: ['wicker_basket_01', 0],
  notepads: ['office_notepads', 0], stationery: ['stationery_supplies', 0], binder: ['binder_notebook', 0], stapler: ['vintage_stapler', 0], console: ['gaming_console', 0], boombox: ['boombox', 0], alarm: ['alarm_clock_01', 0] };
function loadInteriorProps() {
  if (!THREE.GLTFLoader) return Promise.resolve(); const gl = new THREE.GLTFLoader();
  return Promise.all(Object.entries(INTERIOR_PROPS).map(([k, [f, h]]) => ASSETS.props[k] ? null : new Promise(res => gl.load('assets/props/' + f + '.glb', g => { ASSETS.props[k] = normProp(g.scene, h); res(); }, undefined, () => res()))));
}
// free the furniture's GPU memory (geometry and textures re-upload automatically next time they're drawn)
function freeInteriorProps() { for (const k in INTERIOR_PROPS) { const P_ = ASSETS.props[k]; if (!P_) continue; for (const p of P_.parts) { p.geo.dispose(); const m = p.mat; for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[t]) m[t].dispose(); } } }
// look -> avatar pools [male, female]
const AVATAR_BY_LOOK = {
  guard: [['Security_Male_01'], ['Security_Female_01']], guardRifle: [['Security_Male_01'], ['Security_Female_01']],
  police: [['Police_Male_01', 'Police_Male_03'], ['Police_Female_01']], swat: [['Military_Male_02'], ['Police_Female_01']], robber: [['Police_Male_02'], ['Police_Male_02']],
  armorer: [['Military_Male_04'], ['Military_Male_04']], sci: [['Medical_Male_03', 'Medical_Male_01'], ['Medical_Female_02', 'Medical_Female_01']], suit: [['Medical_Female_03'], ['Medical_Female_03']],
  manager: [['Business_Male_02'], ['Business_Female_01']], director: [['Business_Male_04'], ['Business_Female_01']], reception: [['Business_Male_02'], ['Business_Female_02']],
  civilian: [['Male_Adult_05', 'Male_Adult_08', 'Business_Male_02'], ['Female_Adult_01', 'Business_Female_02']],
};

function loadAssets(onProgress) {
  return new Promise(resolve => {
    if (!THREE.GLTFLoader) { resolve(false); return; }
    const mgr = new THREE.LoadingManager();
    const bytes = {}, total = {};
    const report = () => { let a = 0, b = 0; for (const k in total) { a += bytes[k] || 0; b += total[k]; } onProgress && onProgress(a, b, Object.keys(total).length); };
    const gl = new THREE.GLTFLoader(mgr), tl = new THREE.TextureLoader(mgr);
    let pending = 0, failed = 0;
    const start = () => pending++, done = () => { if (--pending === 0) { ASSETS.ok = failed < 6; resolve(ASSETS.ok); } };
    const prog = k => e => { if (e && e.total) { total[k] = e.total; bytes[k] = e.loaded; report(); } };
    const fail = k => e => { failed++; console.warn('asset failed', k, e); done(); };
    for (const n of AVATAR_FILES) { start(); total[n] = 2e6; gl.load('assets/avatars/' + n + '.glb', g => { prep(g.scene); ASSETS.avatars[n] = g; done(); }, prog(n), fail(n)); }
    start(); gl.load('assets/avatars/anims.glb', g => { for (const c of g.animations) ASSETS.clips[c.name] = cleanClip(c); done(); }, prog('anims'), fail('anims'));
    for (const k in PROP_FILES) { start(); gl.load('assets/props/' + PROP_FILES[k][0] + '.glb', g => { ASSETS.props[k] = mergePropParts(normProp(g.scene, PROP_FILES[k][1])); if (k === 'treeM') for (const p of ASSETS.props[k].parts) { const m = p.mat; if (m.transparent || m.alphaMode === 'BLEND') { m.transparent = false; m.alphaTest = .5; m.depthWrite = true; } if (m.name === 'leaf' && m.color) { m.color.setScalar(.72); if (m.glossiness != null) m.glossiness = .08; else m.roughness = .95; m.envMapIntensity = .25; } /* sunlit leaves had a glossy sheen that washed them out to white */ m.side = THREE.DoubleSide; m.needsUpdate = true; } done(); }, prog(k), fail(k)); }
    for (const t of TEX_FILES) for (const s of ['diff', 'nor', 'rough']) { start(); tl.load('assets/tex/' + t + '_' + s + '.jpg', tx => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; if (s === 'diff') tx.encoding = THREE.sRGBEncoding; (ASSETS.tex[t] = ASSETS.tex[t] || {})[s] = tx; done(); }, undefined, () => { done(); }); }
    if (typeof loadVehicleModels === 'function') loadVehicleModels(gl, start, done, prog);
    if (typeof loadGunModels === 'function') loadGunModels(gl, start, done);
    if (typeof loadHands === 'function') loadHands(gl, start, done);
    if (typeof loadBuildingLibrary === 'function') loadBuildingLibrary(gl, start, done);
    if (typeof loadKits === 'function') loadKits(gl, start, done);
    if (typeof loadGasStation === 'function') loadGasStation(gl, start, done);
    if (typeof loadPeopleModels === 'function') loadPeopleModels(gl, start, done);
    start(); tl.load('assets/tex/sky.jpg', tx => { tx.encoding = THREE.sRGBEncoding; ASSETS.sky = tx; done(); }, prog('sky'), fail('sky'));
    if (THREE.RGBELoader) { start(); new THREE.RGBELoader(mgr).setDataType(THREE.UnsignedByteType).load('assets/tex/sky_1k.hdr', tx => { ASSETS.env = tx; done(); }, prog('hdr'), fail('hdr')); }
  });
}
function prep(root) {
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = false;
      if (o.isSkinnedMesh) { o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius *= 2; } // generous bounds so animated limbs never pop, but off-screen people are skipped
      const m = o.material; if (m && /machinegun|shotgun/i.test(m.name || '')) m.visible = false;
      if (m && typeof addRimSSS === 'function') addRimSSS(m, /head/i.test(m.name || ''));
      if (m) { m.envMapIntensity = .55; if (m.map) m.map.anisotropy = 4; if (m.alphaTest > 0 || m.transparent) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; } }
    }
  });
}
// keep rotations (and the pelvis position) so clips retarget across male/female skeletons
function cleanClip(c) {
  c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion') || (t.name.endsWith('.position') && /Pelvis/.test(t.name)));
  // the source clips carry the walker's forward travel in the hips; pin the hips horizontally so
  // the cycle plays in place (otherwise characters slide ahead and snap back every loop)
  for (const t of c.tracks) if (t.name.endsWith('.position')) {
    const v = t.values, n = v.length / 3; // pelvis-local: y is vertical (bob / sit / crouch), x is the forward travel
    for (let i = 0; i < n; i++) { v[i * 3] = 0; v[i * 3 + 2] = 0; }
  }
  return c;
}
/* a prop made of dozens of meshes becomes one mesh per material (fewer draw calls) */
function mergePropParts(P_) { if (!P_ || P_.parts.length <= 24 || typeof mergeGeos !== 'function') return P_; const by = new Map(); for (const p of P_.parts) (by.get(p.mat) || by.set(p.mat, []).get(p.mat)).push([p.geo, p.m]);
  P_.parts = [...by].map(([mat, l]) => { mat.vertexTangents = false; mat.vertexColors = false; return { geo: mergeGeos(l), mat, m: new THREE.Matrix4() }; }); return P_; }
function normProp(root, targetH) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), h = box.max.y - box.min.y || 1, s = targetH ? targetH / h : 1;
  const parts = [];
  root.traverse(o => { if (o.isMesh) { const m = o.matrixWorld.clone(); parts.push({ geo: o.geometry, mat: o.material, m }); o.material.envMapIntensity = .6; } });
  const base = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2));
  for (const p of parts) { p.m.premultiply(base);
    if (p.m.determinant() < 0) { /* mirrored part: bake the mirror into its own geometry so instances keep a right-handed matrix */
      const F = new THREE.Matrix4().makeScale(-1, 1, 1); p.geo = fixWinding((p.geo.index ? p.geo.toNonIndexed() : p.geo.clone()).applyMatrix4(F), F); p.m.multiply(F); } }
  return { parts, s, size: box.getSize(new THREE.Vector3()).multiplyScalar(s) };
}

// ---------- prop placement (instanced) ----------
const PROP_PLACE = {};
function placeProp(k, x, y, z, ry, s) { (PROP_PLACE[k] = PROP_PLACE[k] || []).push([x, y, z, ry || 0, s || 1]); return !!ASSETS.props[k]; }
// fit a prop into a w × h × d box (metres; any of them 0 = keep proportional to the others)
function propFit(k, w, h, d) { const P_ = ASSETS.props[k]; if (!P_) return 1; const S = P_.size, u = w ? w / S.x : h ? h / S.y : d / S.z; return [w ? w / S.x : u, h ? h / S.y : u, d ? d / S.z : u]; }
// a standalone copy (for props that move or disappear, like an extinguisher you can pick up)
function propClone(k) { const P_ = ASSETS.props[k]; if (!P_) return null; const g = new THREE.Group(); for (const part of P_.parts) { const m = new THREE.Mesh(part.geo, part.mat); m.applyMatrix4(part.m); m.castShadow = true; g.add(m); } return g; }
function buildPropInstances() {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  for (const k in PROP_PLACE) {
    const P_ = ASSETS.props[k], L = PROP_PLACE[k]; if (!P_ || !L.length) continue;
    for (const part of P_.parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, L.length); im.castShadow = true; im.receiveShadow = true;
      L.forEach(([x, y, z, ry, s, tip], i) => { E.set(tip || 0, ry, 0); /* tip: knocked over */ Q.setFromEuler(E); V.set(x, y, z); if (Array.isArray(s)) S.set(s[0], s[1], s[2]); else S.set(s, s, s); M.compose(V, Q, S).multiply(part.m); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere(); im.frustumCulled = false; scene.add(im);
    }
  }
  for (const k in PROP_PLACE) PROP_PLACE[k] = []; // placed; districts build their own later
}

// ---------- photo textures onto existing materials ----------
function photoMat(mat, name, repeat, opts) {
  const T = ASSETS.tex[name]; if (!T || !T.diff || !mat) return;
  opts = opts || {};
  const set = (tx) => { if (!tx) return null; const c = tx.clone(); c.needsUpdate = true; c.repeat.set(repeat, repeat); return c; };
  if (!opts.keepMap) mat.map = set(T.diff);
  if (T.nor) { mat.normalMap = set(T.nor); mat.normalScale = new THREE.Vector2(opts.ns || .8, opts.ns || .8); }
  if (T.rough) { mat.roughnessMap = set(T.rough); mat.roughness = opts.r || 1; if (opts.metal) { mat.metalnessMap = mat.roughnessMap; mat.metalness = 1; } }
  if (opts.color) mat.color.setHex(opts.color).convertSRGBToLinear(); else if (!opts.keepMap) mat.color.setRGB(1, 1, 1);
  mat.needsUpdate = true;
}
// composite a photo texture under canvas-drawn markings (roads, facades with windows)
function photoCanvas(name, w, h, drawOver, tiles) {
  const T = ASSETS.tex[name]; if (!T || !T.diff || !T.diff.image) return null;
  return ctex(w, h, (x) => { const im = T.diff.image, n = tiles || 1; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) x.drawImage(im, i * w / n, k * h / n, w / n, h / n); drawOver && drawOver(x, w, h); });
}
