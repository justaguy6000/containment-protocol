'use strict';
// ======================================================================
//  AFTERMATH — what happens when the robbers' truck bomb goes off.
//  1. The blast, live in the real downtown: white-out, fireball, a shockwave you can watch cross the city,
//     a dust plume that stays in the sky. Towers facing the blast crumble, the far ones fold; every damaged
//     tower is down within 3 minutes and takes its nearest neighbours with it.
//  2. Where you were decides what happens to you: near it outside, the blast throws you and you die; far out,
//     the shockwave knocks you down and you black out; inside a downtown tower, by the windows you're gone,
//     deeper in you have 3 minutes to get down the stairs (the lifts are dead), out, and drive clear.
//  3. You wake in Mercy General. The army wants the original strain out of the Helix lab vault.
//  4. A checkpoint at the edge of downtown: hazmat suit, a loadout, magazines, a radio. Then the dead city:
//     wrecks, debris, blood, doors hanging open, and the infected (real rigged models with their own
//     animations): normal, weak, axe, pistol, riot shield, runner. They bite; more than 5 bites and you turn.
//  5. In the lab the power is out: doors are jammed (kick or pry with F) or stuck half-open (squeeze through).
//     Get the vial from the vault and carry it back to the checkpoint.
// ======================================================================
// the 5th kit's sidearm option: a .357 revolver (model loaded with the aftermath assets)
if (typeof WEAPONS !== 'undefined' && !WMAP.r357) { const R = { id: 'r357', name: '.357 Magnum revolver', type: 'Pistol', cal: '.357 Magnum', price: 900, dmg: 52, rpm: 150, auto: false, acc: .87, mag: 6, reload: 2.9, wt: 1.1, rw: .016, slot: 'side', col: 0x2b2b2b }; WEAPONS.push(R); WMAP.r357 = R; }
const AFTER = { phase: null, blast: [630, 630], t: 0, dead: false, vial: false, bites: 0, infected: false, infT: 0, rubble: new Set(), reg: [], falling: [], fx: null, plume: null, cp: null, shield: null, inf: [], spawnT: 0, kit: null };
const AFTER_CP = { x: 384, z: 450 }; // the checkpoint: Civic/Downtown border, on the avenue at z 450
const AFTER_SAFE = (x, z) => x < 380 && z > 400 && x > -60; // the hospital side of the checkpoint (no infected)
const BLAST_KILL = 450, TOWER_R = 380;

// ---------------------------------------------------------------- assets (loaded when the blast happens)
const INF_DEF = {
  zr1: { idle: 'Idle', walk: 'Walk1', attack: 'Attack1.001' },
  zr2: { idle: 'idle', walk: 'walk', attack: 'attack', death: 'death' },
  zr3: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', death: 'death' },
  zr4: { walk: 'mixamo.com' },
  zr5: { idle: 'idle01', walk: 'walk01', run: 'run', attack: 'attack01', death: 'death', eat: 'eat' },
  zhaz: { idle: 'Zombie_Idle', walk: 'Zombie_Walk_Root', attack: 'Zombie_Skill', spot: 'Zombie_EnemySpotted' },
};
const INF_TYPES = {
  normal: { models: ['zr1', 'zr2', 'zr5'], hp: 110, dmg: 14, spd: 1, w: 5 },
  weak: { models: ['zr4', 'zr1'], hp: 33, dmg: 10, spd: .95, w: 2 },
  axe: { models: ['zr2', 'zr5'], hp: 110, dmg: 30, spd: 1, w: 1.2, hold: 'axe' },
  pistol: { models: ['zr5', 'zr1'], hp: 110, dmg: 9, spd: .9, w: .8, hold: 'pistol' },
  shield: { models: ['zhaz'], hp: 110, dmg: 14, spd: .85, w: .8, hold: 'shield' },
  runner: { models: ['zr3'], hp: 110, dmg: 14, spd: 1.1, w: 1.5 },
};
const AFT_PROPS = { hbed: 0, monitor: 0, shield: 0, revolver: 0, ural: 0, sandbags: 0, axe: 0, vials: 0 };
let AFT_LOADING = null;
function loadAftermath() {
  if (AFT_LOADING) return AFT_LOADING; const gl = new THREE.GLTFLoader(); ASSETS.inf = ASSETS.inf || {}; ASSETS.aft = ASSETS.aft || {};
  const one = (url, fn) => new Promise(res => gl.load(url, g => { try { fn(g); } catch (e) { console.warn('aftermath asset', url, e); } res(); }, undefined, () => res()));
  return AFT_LOADING = Promise.all([
    ...Object.keys(INF_DEF).map(n => one('assets/infected/' + n + '.glb', g => { ASSETS.inf[n] = prepInfected(n, g); })),
    ...Object.keys(AFT_PROPS).map(n => one('assets/after/' + n + '.glb', g => { ASSETS.aft[n] = n === 'shield' ? oneShield(g.scene) : g.scene; if (n === 'revolver' && typeof prepGunModel === 'function') ASSETS.guns.r357 = prepGunModel(g.scene); })),
    one('assets/infected/anim_run_mixamo.glb', g => { ASSETS.infRunMixamo = g.animations[0]; ASSETS.infRunRoot = g.scene; }),
  ]).then(() => { try { buildRunClips(); } catch (e) { console.warn('run clips', e); } try { warmInfected(); } catch (e) { console.warn('warm infected', e); } });
}
/* the shield file holds three variants on top of each other, lying flat: keep one, stand it up (long side vertical, face forward), centred */
function oneShield(root) {
  let m = null; root.traverse(o => { if (o.isMesh && !m && /riot1/.test(o.name)) m = o; }); if (!m) root.traverse(o => { if (o.isMesh && !m) m = o; }); if (!m) return root;
  const geo = m.geometry.clone(); geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI); /* it was modelled window-down; now the window is at the top and the strap and handle are on the +z side */
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, m.material)); return g;
}
/* compile the infected materials once, behind the loading/ward, so the first spawn doesn't stall the GPU */
function warmInfected() {
  if (!renderer || !ASSETS.inf) return; const g = new THREE.Group(); g.position.set(camera.position.x, -50, camera.position.z);
  for (const n in ASSETS.inf) { const c = THREE.SkeletonUtils.clone(ASSETS.inf[n].scene); c.traverse(o => { o.frustumCulled = false; }); g.add(c); }
  scene.add(g); try { renderer.compile(scene, camera); } finally { scene.remove(g); }
}
/* a run for every infected: Mixamo-rigged ones (zr4, the hazmat one) share a Mixamo sprint; zr2 borrows zr3's biped run.
   Bones are matched by name (minus the 'mixamorig' prefix and the exporter's _NN suffix); rotations only. */
/* Auto-Rig Pro bone names (zr1) → Mixamo names, after three.js strips the dots */
const RIG_ALIAS = { rootx: 'hips', spine_01x: 'spine', spine_02x: 'spine1', spine_03x: 'spine2', neckx: 'neck', headx: 'head',
  shoulderl: 'leftshoulder', arm_stretchl: 'leftarm', forearm_stretchl: 'leftforearm', handl: 'lefthand', shoulderr: 'rightshoulder', arm_stretchr: 'rightarm', forearm_stretchr: 'rightforearm', handr: 'righthand',
  thigh_stretchl: 'leftupleg', leg_stretchl: 'leftleg', footl: 'leftfoot', toes_01l: 'lefttoebase', thigh_stretchr: 'rightupleg', leg_stretchr: 'rightleg', footr: 'rightfoot', toes_01r: 'righttoebase' };
function retargetClip(clip, srcRoot, tgtRoot, name) {
  /* world-space retarget: each mapped bone gets the source bone's rotation relative to its rest pose, applied on top of the
     target's own rest pose, then converted back to a local rotation under the (animated) target parent. Works across rigs
     whose bones point different ways at rest, as long as both stand in a similar pose. Rotations only. */
  const key = s => { const k = String(s).replace(/^mixamorig[:_]?/i, '').replace(/_\d+$/, '').toLowerCase(); return RIG_ALIAS[k] || k; };
  const used = new Set(clip.tracks.map(t => t.name.slice(0, t.name.lastIndexOf('.'))));
  const src = {}; srcRoot.traverse(o => { if (used.has(o.name)) { const k = key(o.name); if (k && !(k in src)) src[k] = o; } });
  const bones = []; tgtRoot.traverse(o => { if (o.isBone) bones.push(o); });
  const map = new Map(); for (const b of bones) { const o = src[key(b.name)]; if (o) map.set(b, o); }
  if (map.size < 10) return null;
  const save = new Map(); srcRoot.traverse(o => save.set(o, o.quaternion.clone()));
  srcRoot.updateMatrixWorld(true); tgtRoot.updateMatrixWorld(true);
  const wq = o => o.getWorldQuaternion(new THREE.Quaternion());
  const restS = new Map(), restT = new Map(), restL = new Map(), outer = new Map();
  for (const [b, o] of map) restS.set(b, wq(o).invert());
  for (const b of bones) { restT.set(b, wq(b)); restL.set(b, b.quaternion.clone()); if (!b.parent || !b.parent.isBone) outer.set(b, b.parent ? wq(b.parent) : new THREE.Quaternion()); }
  const mixer = new THREE.AnimationMixer(srcRoot), act = mixer.clipAction(clip); act.play();
  const fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1), times = [], vals = new Map([...map.keys()].map(b => [b, []]));
  for (let i = 0; i < n; i++) { const t = Math.min(clip.duration, i / fps); times.push(t); mixer.setTime(t); srcRoot.updateMatrixWorld(true);
    const cur = new Map();
    for (const b of bones) { const pW = outer.has(b) ? outer.get(b) : cur.get(b.parent); const o = map.get(b);
      const w = o ? wq(o).multiply(restS.get(b)).multiply(restT.get(b)) : pW.clone().multiply(restL.get(b)); cur.set(b, w);
      if (o) { const l = pW.clone().invert().multiply(w); vals.get(b).push(l.x, l.y, l.z, l.w); } } }
  act.stop(); mixer.uncacheRoot(srcRoot); for (const [o, q] of save) o.quaternion.copy(q); srcRoot.updateMatrixWorld(true);
  return new THREE.AnimationClip(name, clip.duration, [...map.keys()].map(b => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, vals.get(b))));
}
function buildRunClips() {
  const I = ASSETS.inf || {};
  if (ASSETS.infRunMixamo && ASSETS.infRunRoot) for (const n of ['zr4', 'zhaz', 'zr1']) { const M = I[n]; if (!M || M.def.run) continue; const c = retargetClip(ASSETS.infRunMixamo, ASSETS.infRunRoot, M.scene, 'run_rt'); if (c) { M.clips.run_rt = c; M.def = Object.assign({}, M.def, { run: 'run_rt' }); } }
  const Z3 = I.zr3, src = Z3 && Z3.clips[Z3.def.run], M2 = I.zr2; if (src && M2 && !M2.def.run) { const c = retargetClip(src, Z3.scene, M2.scene, 'run_rt'); if (c) { M2.clips.run_rt = c; M2.def = Object.assign({}, M2.def, { run: 'run_rt' }); } }
}
// a rigged infected: normalised to 1.78 m, feet on the ground, facing +z; root motion locked so the AI does the moving
function prepInfected(n, g) {
  const root = g.scene; root.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(root);
  // skinned models: measure the skeleton, not the bind-pose mesh (some files keep the mesh in cm under a scaled armature)
  const bones = []; root.traverse(o => { if (o.isBone) bones.push(o); });
  if (bones.length > 8) { const bb = new THREE.Box3(), v = new THREE.Vector3(); for (const o of bones) bb.expandByPoint(o.getWorldPosition(v)); const hb = bb.max.y - bb.min.y; if (hb > 1e-4) { bb.max.y += hb * .07; bb.min.y -= hb * .02; b = bb; } }
  const h = b.max.y - b.min.y || 1, k = 1.78 / h;
  const light = typeof QUALITY !== 'undefined' && QUALITY.tier === 'low'; /* old GPUs (the HD 3000) choke on skinned + normal-mapped PBR: a plain textured material instead */
  root.traverse(o => { if (!o.isMesh) return; o.castShadow = !light;
    o.frustumCulled = false; /* skinned bounds are unreliable here (some rigs keep the mesh in other units than the skeleton): visibility is decided per infected in infectedTick */
    const fix = m => { if (!m) return m; if (light) { const L = new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff, skinning: !!o.isSkinnedMesh, side: m.side, alphaTest: m.alphaTest || (m.transparent ? .4 : 0) }); L.name = m.name; return L; }
      if (m.metalness != null) { m.metalness = Math.min(m.metalness, .2); m.roughness = Math.max(m.roughness, .5); } if (m.transparent && m.opacity > .9) { m.transparent = false; m.alphaTest = .4; } return m; };
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material); });
  const clips = {}; for (const c of g.animations) { for (const t of c.tracks) if (/\.position$/.test(t.name) && /root|hips|bip01(_|$)|pelvis|armature/i.test(t.name)) { const v = t.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } } clips[c.name] = c; }
  return { scene: root, clips, k, y0: -b.min.y * k, cx: -(b.min.x + b.max.x) / 2 * k, cz: -(b.min.z + b.max.z) / 2 * k, def: INF_DEF[n] };
}

// ---------------------------------------------------------------- the blast
function aftermathStart() {
  if (AFTER.phase || !G || G.ended) return;
  AFTER.phase = 'blast'; AFTER.t = 0; G.phase = 'after'; if (G.ui) closeUI(); loadAftermath(); G.hideT = null;
  const [bx, bz] = AFTER.blast, inside = typeof INTERIOR !== 'undefined' && INTERIOR.on, T = inside ? INTERIOR.tower : null;
  const wp = inside ? (T.x != null ? [T.x, T.z] : T.door) : playerXZ(), d = Math.hypot(wp[0] - bx, wp[1] - bz);
  AFTER.ctx = { inside, T, d, wx: wp[0], wz: wp[1] };
  whiteOut(inside ? .7 : 1, d < 1500 ? 2.8 : 1.6); AU.tone(38, 4, 'sine', .5); AU.tone(55, 2.5, 'sawtooth', .25, .05);
  blastFX(); markDamagedTowers(); dustWall();
  if (!inside && !P.inCar && d < 2600) { const [px, pz] = playerXZ(); AFTER.look = { t: 0, yaw: Math.atan2(-(bx - px), -(bz - pz)), pitch: clamp(Math.atan2(420, d), .12, .75) }; /* eyes up to the cap */ } /* your head turns to the flash */
  if (typeof panicAround === 'function') panicAround(bx, bz, 3000);
  if (inside && districtAt(wp[0], wp[1]) === 'downtown') {
    if (INTERIOR.floor > 0 && nearOuterWall(2.2)) { /* up in the tower, right at the glass */ AFTER.phase = 'over'; vaporize(); later(1.15, () => endGame('lose', { mode: 'after', reason: 'You were standing by the windows when the truck bomb went off downtown. The glass, the wall and everything near it were gone in a heartbeat.' }, .25)); return; }
    AFTER.trapped = { T, deadline: G.time + 180 }; P.kick = (P.kick || 0) + 1.2; shakeFor(5, 1.4);
    later(1.2, () => { say('You', 'What the hell was that?!', false, 2); toast('The building is coming down. The lifts are dead — find the stairs and get out. You have about 3 minutes.', 6); setObj('Get down the stairs and out of the building — then drive clear of downtown.'); });
    return;
  }
  const hitAt = d < BLAST_KILL ? Math.max(.25, d / 343) : clamp(d / 343, 4.5, 6);
  later(hitAt, () => shockwaveHitsPlayer(d));
}
function whiteOut(peak, dur) {
  let el = $('aftflash'); if (!el) { el = document.createElement('div'); el.id = 'aftflash'; el.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;opacity:0;transition:opacity .08s'; document.body.appendChild(el); }
  el.style.transition = 'opacity .06s'; el.style.opacity = peak; setTimeout(() => { el.style.transition = `opacity ${dur}s ease-out`; el.style.opacity = 0; }, 160);
}
function shakeFor(sec, amp) { AFTER.shake = { t: sec, amp }; }
function shockwaveHitsPlayer(d) {
  if (!G || G.ended || AFTER.phase !== 'blast') return;
  AU.tone(30, 3, 'sawtooth', .6); AU.tone(70, 1.2, 'square', .3);
  if (d < BLAST_KILL && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) { // thrown ~15 m
    AFTER.phase = 'over'; if (P.inCar) { P.inCar = null; }
    const [bx, bz] = AFTER.blast, dx = P.x - bx, dz = P.z - bz, L = Math.hypot(dx, dz) || 1; AFTER.throw = { t: 0, vx: dx / L * 17, vz: dz / L * 17, vy: 9 };
    launchDebris(dx / L, dz / L);
    later(3.4, () => endGame('lose', { mode: 'after', reason: `The truck bomb went off ${Math.round(d)} m from you. The shockwave picked you up and threw you fifteen metres down the street.` }, .6));
    return;
  }
  // far enough: knocked flat, ears ringing, the world fades out
  shakeFor(3.5, 1.1); P.kick = (P.kick || 0) + .8; AFTER.fall = { t: 0 }; toast('The shockwave knocks you off your feet…', 3);
  if (P.inCar && PCAR) PCAR.v *= .2;
  later(8.5, () => { $('fade').style.opacity = 1; }); later(10.8, () => aftermathWake()); /* time to see the plume and the dust wall from the ground */
}
/* something huge and far away (the plume, the dust wall) would be cut off past the view distance: draw it nearer, scaled
   so it looks exactly as big from where you stand */
const _pullV = new THREE.Vector3();
function pullIn(s, base) {
  const cam = camera.position, maxD = (camera.far || 600) * .82; _pullV.copy(s.position); if (base) _pullV.add(base);
  const d = _pullV.distanceTo(cam); if (d <= maxD) return; const k = maxD / d;
  _pullV.sub(cam).multiplyScalar(k).add(cam); if (base) _pullV.sub(base); s.position.copy(_pullV); s.scale.multiplyScalar(k);
}
// the dust wall: a ring of huge dust clouds rolling out along the ground with the shockwave
function dustWall() {
  const [bx, bz] = AFTER.blast, mat = new THREE.SpriteMaterial({ map: smokeTex('smoke'), transparent: true, depthWrite: false, fog: false, color: 0xc9b89f }); const list = [];
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(mat.clone()); s.userData = { a: i / 40 * TAU + rand(-.05, .05), y: rand(10, 40), k: rand(.85, 1.1) }; s.position.set(bx, 0, bz); s.scale.setScalar(1); scene.add(s); list.push(s); }
  AFTER.dustWall = { list, t: 0 };
}
function dustWallTick(dt) {
  const W = AFTER.dustWall; if (!W) return; W.t += dt; const [bx, bz] = AFTER.blast, R = Math.min(1500, 20 + W.t * 300);
  for (const s of W.list) { const u = s.userData; s.position.set(bx + Math.cos(u.a) * R * u.k, u.y + W.t * 1.5, bz + Math.sin(u.a) * R * u.k); s.scale.setScalar(Math.min(180, 40 + W.t * 9)); s.material.opacity = clamp(.85 - W.t / 40, 0, .85); pullIn(s, null); }
  if (W.t > 34) { for (const s of W.list) scene.remove(s); AFTER.dustWall = null; }
}
// too close: you fly — and so do the cars, the trees and everything loose around you
function launchDebris(ux, uz) {
  const F = AFTER.flyers = AFTER.flyers || []; const [px, pz] = playerXZ();
  for (const V of VEH) { if (V.gone || !V.g.visible || V === G.heli) continue; const d = Math.hypot(V.x - px, V.z - pz); if (d > 90) continue;
    V.crashed = true; if (V.amb) V.amb.crashed = true; V.flying = true; if (V === PCAR && P.inCar) P.inCar = null;
    const sp = rand(10, 20) * (1 - d / 160); F.push({ o: V.g, V, x: V.x, y: 0, z: V.z, vx: ux * sp + rand(-3, 3), vy: rand(5, 11), vz: uz * sp + rand(-3, 3), rx: 0, rz: 0, h: V.h, sx: rand(-3, 3), sz: rand(-3, 3), t: 0 }); }
  const treeOf = () => { const g = typeof propClone === 'function' && ASSETS.props.treeM ? propClone('treeM') : null; if (g) { g.scale.setScalar(rand(1, 1.3)); return g; }
    const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, 3, 7), MAT.trunk)); t.children[0].position.y = 1.5; const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), MAT.leaf); l.position.y = 3.6; t.add(l); return t; };
  for (let i = 0; i < 7; i++) { const g = treeOf(); const a = rand(-1.2, 1.2), r = rand(6, 30), x = px - ux * r + Math.cos(a) * rand(-14, 14), z = pz - uz * r + Math.sin(a) * rand(-14, 14); g.position.set(x, 0, z); scene.add(g);
    F.push({ o: g, x, y: 0, z, vx: ux * rand(12, 20), vy: rand(4, 9), vz: uz * rand(12, 20), rx: 0, rz: 0, h: rand(0, TAU), sx: rand(-4, 4), sz: rand(-4, 4), t: 0, tmp: true }); }
  const mats = [MAT.concrete || MAT.dark, MAT.dark, MAT.glass || MAT.dark, MAT.steel || MAT.dark];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(rand(.2, 1.2), rand(.1, .6), rand(.2, 1.4)), pick(mats)); const x = px - ux * rand(2, 25) + rand(-10, 10), z = pz - uz * rand(2, 25) + rand(-10, 10); m.position.set(x, rand(0, 3), z); scene.add(m);
    F.push({ o: m, x, y: m.position.y, z, vx: ux * rand(14, 26), vy: rand(2, 10), vz: uz * rand(14, 26), rx: 0, rz: 0, h: rand(0, TAU), sx: rand(-8, 8), sz: rand(-8, 8), t: 0, tmp: true }); }
}
function flyTick(dt) {
  const F = AFTER.flyers; if (!F || !F.length) return;
  for (const f of F) { f.t += dt; if (f.rest) { f.o.position.set(f.x, f.y, f.z); f.o.rotation.set(f.rx, f.h, f.rz); continue; }
    f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rx += f.sx * dt; f.rz += f.sz * dt; f.vx *= .99; f.vz *= .99;
    if (f.y <= 0 && f.vy < 0) { f.y = 0; f.vy *= -.25; f.vx *= .55; f.vz *= .55; f.sx *= .5; f.sz *= .5; if (Math.hypot(f.vx, f.vz) < 1 && Math.abs(f.vy) < 1) f.rest = true; }
    if (f.V) { f.V.x = f.x; f.V.z = f.z; f.V.v = 0; f.V.cur = 0; } f.o.position.set(f.x, f.y, f.z); f.o.rotation.set(f.rx, f.h, f.rz); }
}
// one second at the glass: the windows blow in, the room fills with fire, and everything burns out to white
function vaporize() {
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const c = camera.position, mat = new THREE.MeshBasicMaterial({ color: 0xcfe6f2, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false }), F = AFTER.flyers = AFTER.flyers || [];
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rand(.05, .35), rand(.05, .35)), mat); const x = c.x + fwd.x * rand(3, 7) + rand(-2.5, 2.5), y = c.y + rand(-1.2, 1.4), z = c.z + fwd.z * rand(3, 7) + rand(-2.5, 2.5); m.position.set(x, y, z); scene.add(m);
    const sp = rand(14, 30); F.push({ o: m, x, y, z, vx: -fwd.x * sp + rand(-2, 2), vy: rand(-1, 2), vz: -fwd.z * sp + rand(-2, 2), rx: rand(0, 3), rz: rand(0, 3), h: rand(0, TAU), sx: rand(-12, 12), sz: rand(-12, 12), t: 0, tmp: true }); }
  let el = $('aftvap'); if (!el) { el = document.createElement('div'); el.id = 'aftvap'; document.body.appendChild(el); }
  const fl = $('aftflash'); if (fl) { fl.style.transition = 'none'; fl.style.opacity = 0; }
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:41;opacity:0;background:radial-gradient(circle at 50% 55%,rgba(255,236,170,.95) 0%,rgba(255,150,50,.9) 22%,rgba(210,70,15,.75) 45%,rgba(90,20,5,.35) 70%,rgba(0,0,0,0) 100%);transform:scale(.2);transition:opacity .3s ease-in,transform .9s cubic-bezier(.4,0,.2,1)';
  requestAnimationFrame(() => { el.style.opacity = 1; el.style.transform = 'scale(2.8)'; });
  setTimeout(() => { el.style.transition = 'background .25s, opacity .25s'; el.style.background = '#fff8ec'; }, 820);
  setTimeout(() => { el.style.transition = 'opacity 1.2s'; el.style.opacity = 0; }, 1500);
  setTimeout(() => el.remove(), 2900);
  shakeFor(1.2, 2.4); P.kick = (P.kick || 0) + 1.6; AU.tone(26, 2.5, 'sawtooth', .7); AU.tone(90, .8, 'square', .35); AU.tone(2400, .35, 'triangle', .12, .02); /* the boom, and the glass */
}
function nearOuterWall(m) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const b of BOXES) if (b.dist === 'interior' && b.y1 > 2) { x0 = Math.min(x0, b.x0); z0 = Math.min(z0, b.z0); x1 = Math.max(x1, b.x1); z1 = Math.max(z1, b.z1); }
  if (x0 > x1) return false; return Math.min(P.x - x0, x1 - P.x, P.z - z0, z1 - P.z) < m;
}
// fireball, shockwave ring and the plume (the plume never goes away)
const _fxTex = {};
function smokeTex(k) {
  return _fxTex[k] || (_fxTex[k] = ctex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); const c = k === 'fire' ? ['rgba(255,240,190,1)', 'rgba(255,140,40,.85)', 'rgba(120,40,10,0)'] : ['rgba(120,110,100,.9)', 'rgba(90,82,74,.55)', 'rgba(60,55,50,0)']; g.addColorStop(0, c[0]); g.addColorStop(.45, c[1]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; x.beginPath(); x.arc(rand(20, 108), rand(20, 108), rand(4, 16), 0, TAU); x.fill(); } }));
}
function blastFX() {
  const [bx, bz] = AFTER.blast, g = new THREE.Group(); g.name = 'aftermathFX'; scene.add(g); AFTER.fxGroup = g;
  const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, .7), toneMapped: false, transparent: true, opacity: 1, depthWrite: false })); fire.position.set(bx, 0, bz); g.add(fire);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 96), new THREE.MeshBasicMaterial({ color: 0xd8cbb8, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(bx, 2, bz); g.add(ring);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xc8b8a2, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false })); wall.position.set(bx, 8, bz); g.add(wall);
  /* no extra light: adding one recompiles every shader (a long freeze on old GPUs); the glow is the sky flash */
  AFTER.fx = { fire, ring, wall, t: 0 };
  // the plume: a column of smoke billboards and a mushroom cap that keeps slowly growing and drifting
  const P_ = new THREE.Group(); P_.position.set(bx, 0, bz); scene.add(P_); AFTER.plume = P_; const mat = k => new THREE.SpriteMaterial({ map: smokeTex(k), transparent: true, depthWrite: false, fog: false, color: 0xffffff });
  for (let i = 0; i < 46; i++) { const cap = i > 30, s = new THREE.Sprite(mat(i < 6 ? 'fire' : 'smoke')); const y = cap ? rand(540, 720) : i * 20; s.userData = { y, r: cap ? rand(90, 230) : rand(6, 40), a: rand(0, TAU), sz: cap ? rand(240, 400) : 90 + i * 6, cap }; /* a column ~600 m tall under a mushroom cap ~450 m across */ s.position.set(0, 0, 0); s.scale.setScalar(1); P_.add(s); }
}
function blastTick(dt) {
  const F = AFTER.fx; if (F) { F.t += dt; const t = F.t;
    const r = Math.min(140, 30 + t * 60); F.fire.scale.setScalar(r); F.fire.position.y = Math.min(260, t * 35); F.fire.material.opacity = clamp(1.6 - t / 4, 0, 1); F.fire.visible = F.fire.material.opacity > .01;
    const R = 20 + t * 343; F.ring.scale.setScalar(R); F.ring.material.opacity = clamp(.6 - t / 9, 0, .6); F.wall.scale.set(R, 16 + Math.min(40, t * 6), R); F.wall.material.opacity = clamp(.35 - t / 10, 0, .35);
    if (typeof SKY !== 'undefined' && t < 4) SKY.flash = Math.max(SKY.flash || 0, .45 * (1 - t / 4)); if (t > 12) { AFTER.fxGroup.remove(F.fire, F.ring, F.wall); AFTER.fx = null; } }
  if (AFTER.plume) { const k = Math.min(1, (AFTER.t || 0) / 22 + .2); AFTER.plume.children.forEach((s, i) => { const u = s.userData; u.a += dt * .03; const y = u.y * (u.cap ? k : Math.min(1, k * 1.4)); s.position.set(Math.cos(u.a) * u.r * (u.cap ? k : 1), y, Math.sin(u.a) * u.r * (u.cap ? k : 1)); s.scale.setScalar(u.sz * (.4 + .6 * k)); s.material.opacity = u.cap ? .85 : .75; pullIn(s, AFTER.plume.position); }); }
  if (AFTER.shake) { const S = AFTER.shake; S.t -= dt; if (S.t <= 0) AFTER.shake = null; else { const a = S.amp * Math.min(1, S.t); camera.position.x += rand(-.12, .12) * a; camera.position.y += rand(-.1, .1) * a; camera.rotation.z += rand(-.04, .04) * a; } }
  if (AFTER.throw) { const T_ = AFTER.throw; T_.t += dt; P.x += T_.vx * dt; P.z += T_.vz * dt; T_.vy -= 14 * dt; P.y = Math.max(0, (P.y || 0) + T_.vy * dt); T_.vx *= .985; T_.vz *= .985; camera.position.set(P.x, P.y + 1.2 - Math.min(1, T_.t) * .9, P.z); camera.rotation.z += dt * 1.8 * Math.max(0, 1 - T_.t / 2.5); camera.rotation.x += dt * 1.1 * Math.max(0, 1 - T_.t / 2.5); }
  flyTick(dt); dustWallTick(dt);
  if (AFTER.look) { const Lk = AFTER.look; Lk.t += dt; if (Lk.t > 1.6 || P.inCar) AFTER.look = null; else { const k = Math.min(1, dt * 3); P.yaw += angWrap(Lk.yaw - P.yaw) * k; P.pitch = lerp(P.pitch, Lk.pitch, k); } }
  if (AFTER.fall) { const f = AFTER.fall; f.t += dt; const k = Math.min(1, f.t / .8); camera.position.y = lerp(camera.position.y, (P.y || 0) + .35, k); camera.rotation.z = lerp(camera.rotation.z, .32, k * .5); }
}

// ---------------------------------------------------------------- towers coming down
// every library building registers itself (citylib.js); a collapsed one is remembered, so a reloaded unit shows rubble
function aftRegister(rec) { AFTER.reg = AFTER.reg.filter(q => !(q.uid === rec.uid && Math.abs(q.x - rec.x) < .5 && Math.abs(q.z - rec.z) < .5)); /* a rebuilt block replaces its old entries */ AFTER.reg.push(rec); if (AFTER.reg.length > 2500) AFTER.reg = AFTER.reg.filter(r => DIST.built[r.uid]); }
const rubbleKey = (x, z) => Math.round(x) + ',' + Math.round(z);
function markDamagedTowers() {
  const [bx, bz] = AFTER.blast; AFTER.reg = AFTER.reg.filter(r => DIST.built[r.uid]);
  const hit = AFTER.reg.filter(r => Math.hypot(r.x - bx, r.z - bz) < TOWER_R && r.h > 25).sort((a, b) => Math.hypot(a.x - bx, a.z - bz) - Math.hypot(b.x - bx, b.z - bz));
  const all = new Set();
  for (const r of hit) { all.add(r); AFTER.reg.filter(q => q !== r && Math.hypot(q.x - r.x, q.z - r.z) < 120).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z)).slice(0, 4).forEach(q => all.add(q)); }
  for (const r of all) { const d = Math.hypot(r.x - bx, r.z - bz), facing = d < 220, at = facing ? rand(6, 50) : rand(40, 175); r.facing = facing; AFTER.rubble.add(rubbleKey(r.x, r.z)); later(at, () => collapseBuilding(r)); }
  AFTER.pending = all.size; AFTER.queue = [...all];
}
function trappedTowerIs(r) { const T = (AFTER.trapped || AFTER.escape || {}).T; if (!T || !r) return false; const tx = T.x != null ? T.x : T.door[0], tz = T.x != null ? T.z : T.door[1]; return Math.hypot(r.x - tx, r.z - tz) < 40; }
function collapseBuilding(r) {
  if (!r.down && AFTER.trapped && !AFTER.trapped.escaped && trappedTowerIs(r) && G.time < AFTER.trapped.deadline - .5) { later(AFTER.trapped.deadline - G.time, () => collapseBuilding(r)); return; }
  if (!r.down && AFTER.trapped && AFTER.trapped.escaped && trappedTowerIs(r) && G.time - AFTER.trapped.exitT < 8) { later(8 - (G.time - AFTER.trapped.exitT), () => collapseBuilding(r)); return; } /* a head start once you're out */ /* the tower you're in holds until your time runs out */
  if (r.down || !DIST.built[r.uid]) { r.down = true; return; } r.down = true;
  if (typeof hideTagged === 'function' && r.tag) hideTagged(r.tag);
  for (const b of BOXES) if (b.dist === r.uid && Math.abs(b.x0 - r.fp[0]) < .6 && Math.abs(b.z0 - r.fp[1]) < .6 && b.y1 > 8) b.off = true;
  const g = new THREE.Group(); g.position.set(r.x, 0, r.z); g.rotation.y = r.r; for (const p of r.e.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.scale.setScalar(r.s); g.add(m); } scene.add(g);
  const [bx, bz] = AFTER.blast, ang = Math.atan2(r.x - bx, r.z - bz);
  AFTER.falling.push({ r, g, t: 0, v: 0, tilt: (r.facing ? 1 : -1) * rand(.06, .16), ang, dustT: 0 });
  const d = Math.hypot(r.x - P.x, r.z - P.z); if (d < 700) { AU.tone(40, 5, 'sawtooth', clamp(.5 - d / 1600, .05, .45)); shakeFor(2.5, clamp(1.2 - d / 500, .15, 1)); }
  if (trappedTowerIs(r)) { /* the tower you were in: inside, you die; outside, only if you're still standing under it */
    if (INTERIOR.on) aftTrappedDie();
    else { const [px, pz] = playerXZ(), fp = r.fp, gx = Math.max(fp[0] - px, 0, px - fp[2]), gz = Math.max(fp[1] - pz, 0, pz - fp[3]); if (Math.hypot(gx, gz) < 10 && !P.inCar) aftTrappedDie(true); else toast('Behind you, the tower you were in comes down.', 3); } }
}
function fallTick(dt) {
  for (let i = AFTER.falling.length - 1; i >= 0; i--) { const F = AFTER.falling[i]; F.t += dt;
    if (F.t < 2) { F.g.position.x = F.r.x + rand(-.15, .15); continue; } // the shudder before it goes
    F.v += 3.2 * dt; F.g.position.y -= F.v * dt; const tl = Math.min(1, (F.t - 2) / 10) * F.tilt; F.g.rotation.x = Math.cos(F.ang) * tl; F.g.rotation.z = -Math.sin(F.ang) * tl;
    F.dustT -= dt; if (F.dustT <= 0) { F.dustT = .25; dustBurst(F.r.x, F.r.z, F.r.h * F.r.s0 || 40); }
    if (-F.g.position.y > F.r.h * .9) { scene.remove(F.g); AFTER.falling.splice(i, 1); rubbleAt(F.r.fp, F.r.h, F.r.uid); }
  }
  for (let i = AFTER.dust.length - 1; i >= 0; i--) { const D = AFTER.dust[i]; D.t += dt; D.s.position.x += D.vx * dt; D.s.position.z += D.vz * dt; D.s.position.y += D.vy * dt; D.s.scale.setScalar(D.r0 + D.t * 6); D.s.material.opacity = clamp(.7 - D.t / 14, 0, .7); if (D.t > 14) { scene.remove(D.s); AFTER.dust.splice(i, 1); } }
}
AFTER.dust = [];
function dustBurst(x, z, h) { if (AFTER.dust.length > 140) return; const m = new THREE.SpriteMaterial({ map: smokeTex('smoke'), transparent: true, depthWrite: false, color: 0xcfc2ae }); for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(m.clone()); s.position.set(x + rand(-20, 20), rand(2, 18), z + rand(-20, 20)); scene.add(s); const a = rand(0, TAU); AFTER.dust.push({ s, t: 0, r0: rand(14, 26), vx: Math.cos(a) * rand(3, 9), vz: Math.sin(a) * rand(3, 9), vy: rand(.5, 2.5) }); } }
// rubble: a low, broken mound with slabs and rebar where the building stood (built into a persistent group)
function rubbleAt(fp, h, uid) {
  const [x0, z0, x1, z1] = fp, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, prev = scene, g = new THREE.Group(); scene = g;
  try { rubbleGeometry(x0, z0, x1, z1, h); flushBatches(g); } finally { scene = prev; }
  scene.add(g); (AFTER.rubbleGroups = AFTER.rubbleGroups || []).push(g);
  solid(x0 + 1, 0, z0 + 1, x1 - 1, Math.min(9, 3 + h * .04), z1 - 1, { cover: true });
}
function rubbleGeometry(x0, z0, x1, z1, h) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, top = Math.min(10, 3 + h * .05);
  sbox(cx, 0, cz, w * .96, top * .45, d * .96, MAT.concrete, false, 6); sbox(cx + rand(-2, 2), top * .45, cz + rand(-2, 2), w * .7, top * .35, d * .7, MAT.concrete, false, 6);
  for (let i = 0; i < 14; i++) { const sx = cx + rand(-w / 2, w / 2) * .9, sz = cz + rand(-d / 2, d / 2) * .9; sbox(sx, rand(0, top * .7), sz, rand(3, 9), rand(.3, .6), rand(2, 6), pick([MAT.concrete, MAT.precast || MAT.concrete, MAT.f2 || MAT.concrete]), false, 2, rand(0, 3)); }
  for (let i = 0; i < 10; i++) { const sx = cx + rand(-w / 2, w / 2) * .8, sz = cz + rand(-d / 2, d / 2) * .8; sbox(sx, top * .6, sz, .06, rand(2, 6), .06, MAT.dark, false, 1, rand(0, 3)); }
  for (let i = 0; i < 2; i++) { sbox(cx + rand(-w / 4, w / 4), 0, cz + rand(-d / 4, d / 4), rand(4, 7), rand(8, 20), rand(4, 7), MAT.concrete, false, 4); } // a stump of the core still standing
}

// ---------------------------------------------------------------- trapped inside a tower
function aftTrappedTick() {
  const T_ = AFTER.trapped; if (!T_ || T_.escaped) return;
  if (!INTERIOR.on) { T_.escaped = true; T_.exitT = G.time; aftEscapeStart(T_); return; } /* you made it out of the building */
  const left = T_.deadline - G.time; if (Math.random() < .02) { shakeFor(.8, .5); AU.tone(rand(40, 70), .8, 'sawtooth', .12); } if (Math.random() < .01) toast(`The building groans. ${Math.max(0, Math.ceil(left))} s.`, 1.5);
  if (left <= 0) aftTrappedDie();
}
// ---------------------------------------------------------------- out of the tower: the city comes apart around you
function aftEscapeStart(T_) {
  AFTER.escape = { T: T_.T, t0: G.time, next: 0, blastAt: G.time + 45, outT: null, done: false }; AFTER.panic = true;
  toast("You're out! Get away from the towers — run, or grab a car.", 4); setObj('Get clear of the falling towers — run or drive away from downtown.');
  const [px, pz] = playerXZ(); let n = 0;
  /* every tall building still standing nearby starts to go, one after another */
  const cand = AFTER.reg.filter(r => !r.down && r.h > 30 && DIST.built[r.uid] && !trappedTowerIs(r) && Math.hypot(r.x - px, r.z - pz) < 520).sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
  for (const r of cand) { if (n++ >= 14) break; r.facing = Math.hypot(r.x - AFTER.blast[0], r.z - AFTER.blast[1]) < 220; AFTER.rubble.add(rubbleKey(r.x, r.z)); later(rand(2, 30), () => collapseBuilding(r)); }
}
function escapeTick(dt) {
  const E = AFTER.escape; if (!E) return;
  if (AFTER.fx2) { const F = AFTER.fx2; F.t += dt; F.m.scale.setScalar(6 + F.t * 40); F.m.material.opacity = clamp(1.2 - F.t / 1.5, 0, 1); if (F.t > 2) { scene.remove(F.m); AFTER.fx2 = null; } }
  if (E.done) return;
  const [px, pz] = playerXZ();
  if (G.time > E.next) { E.next = G.time + 2.5; /* people run every which way */
    if (typeof panicAround === 'function') panicAround(px + rand(-30, 30), pz + rand(-30, 30), 220);
    if (typeof AMB !== 'undefined' && AMB.peds) for (const p of AMB.peds) if (Math.abs(p.x - px) < 240 && Math.abs(p.z - pz) < 240) p.panic = 6; }
  const out = districtAt(px, pz) !== 'downtown' || Math.hypot(px - AFTER.blast[0], pz - AFTER.blast[1]) > 520;
  if (out && E.outT == null) { E.outT = G.time; toast('You made it out of downtown…', 3); }
  if (G.time > E.blastAt || (E.outT != null && G.time - E.outT > 5)) secondBlast();
}
// a second explosion (a gas main, a fuel tanker) puts you down; you wake up in hospital
function secondBlast() {
  const E = AFTER.escape; E.done = true; AFTER.trapped = null;
  const [px, pz] = playerXZ(), a = Math.atan2(AFTER.blast[0] - px, AFTER.blast[1] - pz) + rand(-.7, .7), sx = px + Math.sin(a) * 60, sz = pz + Math.cos(a) * 60;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, .5), toneMapped: false, transparent: true, depthWrite: false })); m.position.set(sx, 3, sz); scene.add(m); AFTER.fx2 = { m, t: 0 };
  if (AFTER.dust) { dustBurst(sx, sz, 30); dustBurst(sx, sz, 18); }
  whiteOut(.95, 2.4); AU.tone(32, 3, 'sawtooth', .6); AU.tone(80, 1.2, 'square', .3); shakeFor(3, 1.5); P.kick = (P.kick || 0) + .9;
  if (P.inCar && PCAR) PCAR.v *= .1;
  toast('A second blast tears through the street…', 3); AFTER.fall = { t: 0 };
  later(2.6, () => { $('fade').style.opacity = 1; }); later(4.6, () => { AFTER.panic = false; AFTER.escape = null; aftermathWake(); });
}
function aftTrappedDie(outside) { if (AFTER.phase === 'over') return; AFTER.phase = 'over'; AFTER.trapped = null; shakeFor(3, 2); endGame('lose', { mode: 'after', reason: outside ? 'You got out, but not far enough. The tower came down on top of the street.' : 'The floors above you gave way. You never made it to the bottom of the stairs.' }, 1.5); }

// ---------------------------------------------------------------- waking up in Mercy General
function aftermathWake() {
  if (AFTER.phase === 'over' || AFTER.phase === 'hospital' || AFTER.phase === 'mission') return;
  AFTER.phase = 'hospital'; G.phase = 'after'; AFTER.trapped = null; AFTER.throw = null; AFTER.fall = null; AFTER.shake = null;
  if (AFTER.flyers) { for (const f of AFTER.flyers) if (f.tmp) scene.remove(f.o); AFTER.flyers = null; } AFTER.look = null;
  /* never wait on the downloads forever: after 25 s carry on with whatever arrived */
  Promise.race([loadAftermath(), new Promise(r => setTimeout(r, 25000))]).then(() => {
    if (!G || G.ended) { $('fade').style.opacity = 0; return; }
    try {
      if (P.inCar) { P.inCar = null; } if (typeof exitInteriorNow === 'function') exitInteriorNow();
      deadCitySwitch();
      P.hp = 70; P.legInjured = false; P.stunT = 0; P.alive = true; if (P.wounds) for (const z in P.wounds) P.wounds[z] = [];
      Object.assign(WANTED, { stars: 0, hot: false, cold: false }); G.rogue = false; G.copKilled = false;
      buildWard(); camera.rotation.set(0, 0, 0);
      later(2, () => { if (AFTER.phase === 'hospital' && !G.ended) saveGame('auto'); }); /* checkpoint: awake in the ward */
    } catch (e) { console.log('ERR aftermathWake ' + (e && e.stack || e)); }
    finally { G.paused = false; $('hud').hidden = false; const fl = $('aftflash'); if (fl) fl.style.opacity = 0; setTimeout(() => { $('fade').style.opacity = 0; }, 400); }
    AFTER.wakeT = 0;
    later(3.5, () => say('Dr. Okoye', `${G.name}? Can you hear me? Don't try to sit up yet.`, false, 4));
    later(8, () => wardTalk());
  });
}
// ---------------------------------------------------------------- loading an Aftermath save
function aftRestore(S) {
  const A = S.after; G.phase = 'after'; AFTER.t = 999; AFTER.rubble = new Set(A.rubble || []); AFTER.briefed = A.briefed; AFTER.bites = A.bites; AFTER.vial = A.vial; if (A.drop) dropVial(A.drop);
  $('fade').style.opacity = 1;
  if (A.phase === 'hospital') { AFTER.phase = 'blast'; aftermathWake(); later(3, () => { P.hp = S.p.hp; }); return; }
  Promise.race([loadAftermath(), new Promise(r => setTimeout(r, 25000))]).then(() => {
    try {
      if (typeof exitInteriorNow === 'function' && INTERIOR.on) exitInteriorNow();
      deadCitySwitch(); blastFX(); if (AFTER.fxGroup) AFTER.fxGroup.visible = false; AFTER.fx = null; /* the plume still hangs over downtown */
      AFTER.phase = 'blast'; const k = A.kit || { id: 'mp5', side: 'g17', mags: 4 }; giveKit(k.id, k.side, k.mags, { shield: k.shield, restore: true });
      if (A.shieldHp != null && AFTER.shield) AFTER.shield.hp = A.shieldHp;
      if (S.ammo) G.ammo = S.ammo; if (S.mags) G.mags = S.mags; if (S.ifak != null) G.ifak = S.ifak;
      if (A.infected) { turnInfected(); AFTER.infT = A.infT; }
      placePlayer(S.p.x, S.p.z, S.p.y || 0); P.yaw = S.p.yaw || 0; P.hp = S.p.hp; setViewWeapon(curId());
    } catch (e) { console.log('ERR aftRestore ' + (e && e.stack || e)); }
    finally { setTimeout(() => { $('fade').style.opacity = 0; }, 300); }
  });
}
function buildWard() {
  INTERIOR.tower = { i: 'ward', name: 'Mercy General Hospital — Ward 4', short: 'Mercy General', kind: 'ward', floors: 0, out: [180, 459.5], outYaw: 0, door: [180, 462] };
  DISTRICTS.interior.seed = 4242; const rec = beginBuild('interior'); const ox = INTERIOR.ox, oz = INTERIOR.oz, W = 16, Dp = 11, x0 = ox - W / 2, x1 = ox + W / 2, z0 = oz - Dp / 2, z1 = oz + Dp / 2;
  try {
    if (typeof interiorMats === 'function') interiorMats();
    sbox(ox, -.1, oz, W, .1, Dp, MAT.tile || MAT.concrete, false, 2.4); sbox(ox, 3.1, oz, W, .12, Dp, MAT.ceil, false, 1.2);
    wall('x', z0, x0, x1, [{ c: ox - 5, w: 1.2, h: 2.2 }], MAT.wall); wall('x', z1, x0, x1, [], MAT.wall); wall('z', x0, z0, z1, [], MAT.wall); wall('z', x1, z0, z1, [], MAT.wall);
    for (const e of [-4, 0, 4]) { const p = typeof windowView === 'function' ? windowView(ox + e, 1.7, z1 - .12, Math.PI, 2.4, 1.5) : null; if (p) p.material.color.setHex(0x8f7a66); } // the sky outside is brown with dust
    ceilingLights(x0 + .6, z0 + .6, x1 - .6, z1 - .6, 4);
    const beds = [[ox - 4.5, oz + 2], [ox, oz + 2], [ox + 4.5, oz + 2], [ox - 4.5, oz - 2.6], [ox + 4.5, oz - 2.6]];
    beds.forEach(([bx, bz], i) => { const B = ASSETS.aft.hbed; if (B) { const m = B.clone(); fitObj(m, 2.1, 0); m.position.set(bx, 0, bz); m.rotation.y = i < 3 ? Math.PI : 0; scene.add(m); } else sbox(bx, 0, bz, 1, .6, 2.1, MAT.white, false);
      solid(bx - .5, 0, bz - 1.05, bx + .5, .7, bz + 1.05, {}); const M = ASSETS.aft.monitor; if (M && i < 3) { const m2 = M.clone(); fitObj(m2, 0, 2.2); m2.position.set(bx + 1.1, 0, bz + .6); m2.rotation.y = Math.PI; scene.add(m2); } });
    AFTER.bed = beds[1];
    const doc = spawnActor({ look: 'sci', name: 'Dr. Okoye', team: 'civ', role: 'civ', x: ox + 1.2, z: oz + .4, h: Math.PI * .8, hp: 60, app: { fem: true } }); doc.home = [doc.x, doc.z, doc.h]; rec.actors.push(doc); AFTER.doc = doc;
    const cap = spawnActor({ look: 'armorer', name: 'Captain Reyes', team: 'civ', role: 'civ', x: ox - 1.4, z: oz - .6, h: 0, hp: 100, pose: 'cross' }); cap.home = [cap.x, cap.z, cap.h]; rec.actors.push(cap); AFTER.cap = cap;
    addInteract(ox - 5, 1.3, z0 + .6, '', () => { if (AFTER.briefed) { leaveBuilding(); later(.8, () => setObj('Walk to the army checkpoint where the avenue enters downtown (follow the yellow marker).')); } else toast('Captain Reyes wants a word first.', 2); }, { r: 1.8, dyn: () => 'Leave the ward' });
    addInteract(cap.x, 1.4, cap.z, '', () => wardTalk(), { r: 2.2, dyn: () => 'Talk to Captain Reyes' });
  } finally { endBuild('interior', rec); }
  if (typeof onInteriorBuilt === 'function') onInteriorBuilt(); /* indoor nav grid for the doctor and the captain */
  hideCity(true); INTERIOR.on = true; placePlayer(AFTER.bed[0], AFTER.bed[1], 0); P.yaw = 0; P.pitch = .9; AFTER.lying = 4;
}
function fitObj(o, len, h) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); const k = h ? h / s.y : len / Math.max(s.x, s.z); o.scale.multiplyScalar(k); o.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(o); o.position.y -= b2.min.y; o.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material && typeof kitMat === 'function') kitMat(m.material); } }); return o; }
function wardTalk() {
  if (AFTER.phase !== 'hospital' || G.ui) return;
  dlg('Captain Reyes', `"Two days ago a truck bomb went off at Kessler and Fifth. Half of downtown is gone. Whatever was in that truck was carrying what your robbers took from Helix — people are turning. We've walled off everything past the avenue."`, [
    ['"What do you need from me?"', () => dlg('Captain Reyes', `"The cure team needs the original strain — a reference vial in the Helix vault. You know that building better than any of my people. Get in, get the vial, get it back to my checkpoint."`, [
      ['"Where\'s the checkpoint?"', () => dlg('Captain Reyes', '"Where the avenue crosses into downtown, east of here. Sergeant Okafor will suit you up. Hazmat suit, a weapon, a radio. Don\'t get bitten — more than a few bites and you\'re one of them."', [['"I\'ll do it."', () => { closeUI(); AFTER.briefed = true; toast('Leave the ward and head to the checkpoint.', 4); setObj('Leave the ward, then walk to the army checkpoint at the edge of downtown.'); }]])]])],
    ['"Give me a minute."', closeUI]]);
}

// ---------------------------------------------------------------- the dead city
function deadCitySwitch() {
  AFTER.dead = true;
  for (const a of ACTORS.slice()) if (!a.gone) removeActor(a);
  for (const V of VEH.slice()) if (V !== PCAR) { scene.remove(V.g); V.gone = true; }
  VEH.length = 0; TRAFFIC.length = 0; PURSUERS.length = 0; if (PCAR) { scene.remove(PCAR.g); PCAR = null; }
  if (typeof AMB !== 'undefined' && AMB.group) { AMB.group.visible = false; }
  for (const id of Object.keys(DIST.built)) if (id !== 'interior') unloadDistrict(id); // everything rebuilds as the dead city
  if (typeof SKY !== 'undefined') { SKY.after = true; SKY.h = 22.4; SKY.cloud = 1; SKY.rain = .85; }
  grimeCity(); AFTER.fires = [];
  if (scene.fog) scene.fog.color.setHex(0x8a7a66);
  buildCheckpoint();
}
// ---------------------------------------------------------------- the city falling apart
/* everything is dirtier and darker after the bomb: soot, dust, no maintenance */
function grimeCity() {
  if (AFTER.grimed) return; AFTER.grimed = true; const seen = new Set(), tint = new THREE.Color(.6, .56, .5);
  const dirty = m => { if (!m || seen.has(m) || !m.color || m.emissiveIntensity > 1 || m === MAT.lamp) return; seen.add(m); m.userData.cClean = m.color.clone(); m.color.multiply(tint); };
  for (const v of Object.values(MAT)) (Array.isArray(v) ? v : [v]).forEach(dirty);
  if (typeof BLIB !== 'undefined') for (const e of BLIB.all) for (const p of e.parts) dirty(p.mat);
}
const _aftTex = {};
function sootTex() { return _aftTex.soot || (_aftTex.soot = ctex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 70, 6, 64, 64, 62); g.addColorStop(0, 'rgba(8,6,5,.95)'); g.addColorStop(.5, 'rgba(14,11,9,.7)'); g.addColorStop(1, 'rgba(20,16,12,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .25})`; x.beginPath(); x.arc(rand(10, 118), rand(0, 80), rand(3, 14), 0, TAU); x.fill(); } })); }
const _aftMat = {};
function sootMat() { return _aftMat.soot || (_aftMat.soot = new THREE.MeshBasicMaterial({ map: sootTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); }
function holeMat() { return _aftMat.hole || (_aftMat.hole = new THREE.MeshBasicMaterial({ color: 0x070605, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide })); }
function glowMat() { return _aftMat.glow || (_aftMat.glow = new THREE.SpriteMaterial({ map: smokeTex('fire'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0xffa040 })); }
function fumeMat() { return _aftMat.fume || (_aftMat.fume = new THREE.SpriteMaterial({ map: smokeTex('smoke'), transparent: true, depthWrite: false, fog: true, color: 0x3a3430, opacity: .8 })); }
/* soot on the walls, blown-out windows, rubble at the foot of the walls; some buildings burn, some smoke from the roof */
function damageBuilding(R, r) {
  const [x0, z0, x1, z1] = R.fp, H = Math.min(R.h, 60), faces = [[x0, z0, x1, z0, 0, -1], [x0, z1, x1, z1, 0, 1], [x0, z0, x0, z1, -1, 0], [x1, z0, x1, z1, 1, 0]];
  for (const [ax, az, bx, bz, nx, nz] of faces) { const L = Math.hypot(bx - ax, bz - az); if (L < 4) continue; const ry = Math.atan2(nx, nz);
    const at = (t, y, w, h, m, o) => sgeo(new THREE.PlaneGeometry(w, h), m, ax + (bx - ax) * t + nx * o, y, az + (bz - az) * t + nz * o, 0, ry, 0);
    for (let i = 0, n = Math.round(L / 9); i < n; i++) at(r(.05, .95), r(1.5, H * .8), r(3, 9), r(3, 10), sootMat(), .18); // soot streaks
    for (let i = 0, n = Math.round(L / 6); i < n; i++) { const t = r(.1, .9), y = r(3.5, H * .9); at(t, y, r(1, 1.6), r(1.3, 1.9), holeMat(), .16); if (Math.random() < .5) at(t, y + 1.4, r(2, 3), r(2, 3.5), sootMat(), .2); } // windows blown out, soot above
    for (let i = 0, n = Math.round(L / 7); i < n; i++) { const t = r(.05, .95), px = ax + (bx - ax) * t + nx * r(.6, 2.2), pz = az + (bz - az) * t + nz * r(.6, 2.2); sbox(px, 0, pz, r(.5, 2.2), r(.15, .7), r(.5, 1.8), MAT.concrete, false, 2, r(0, 3)); } // rubble at the foot of the wall
  }
  const burn = Math.random() < .25, roof = Math.random() < .33; if (!burn && !roof) return;
  const f = pick(faces), t = r(.2, .8), y = burn ? r(4, Math.min(H * .7, 30)) : R.h, fx = burn ? f[0] + (f[2] - f[0]) * t + f[4] * .4 : (x0 + x1) / 2, fz = burn ? f[1] + (f[3] - f[1]) * t + f[5] * .4 : (z0 + z1) / 2;
  const F = { x: fx, y, z: fz, glow: null, fumes: [], burn, t: r(0, 10), uid: BUILD_DIST };
  if (burn) { const g = new THREE.Sprite(glowMat()); g.position.set(fx, y, fz); g.scale.setScalar(5); scene.add(g); F.glow = g; }
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(fumeMat()); s.userData = { k: i / 6 }; s.position.set(fx, y, fz); scene.add(s); F.fumes.push(s); }
  (AFTER.fires = AFTER.fires || []).push(F);
}
/* the fires flicker and their smoke climbs and leans with the wind; far ones are left alone */
function firesTick(dt) {
  if (!AFTER.fires || !AFTER.fires.length) return; const [px, pz] = playerXZ();
  if ((AFTER.firePrune = (AFTER.firePrune || 0) - dt) <= 0) { AFTER.firePrune = 1; AFTER.fires = AFTER.fires.filter(F => !F.uid || DIST.built[F.uid]); } // unloaded with their unit
  for (const F of AFTER.fires) { const d = Math.hypot(F.x - px, F.z - pz), on = d < 160; if (F.glow) F.glow.visible = on; for (const q of F.fumes) q.visible = on && (q.userData.k < .67 || QUALITY.tier !== 'low'); if (!on) continue; F.t += dt;
    if (F.glow && !F.lamp) { const b = F.barrel ? 2.2 : 4.5; F.glow.scale.setScalar(b + Math.sin(F.t * 9) * b * .13 + Math.sin(F.t * 23) * b * .09); F.glow.material.opacity = .85; }
    for (const s of F.fumes) { const k = (s.userData.k + F.t * .05) % 1, h = k * 55; s.position.set(F.x + h * .35 + Math.sin(F.t + k * 6) * 1.5, F.y + h, F.z + h * .12); s.scale.setScalar(4 + k * 13); } }
}
/* the light pool (no street lamps any more) hangs at the nearest fires, flickering orange */
function fireLights(cx, cz) {
  const L = (AFTER.fires || []).filter(F => F.burn).map(F => [(F.x - cx) ** 2 + (F.z - cz) ** 2, F]).filter(a => a[0] < 6400).sort((a, b) => a[0] - b[0]);
  LPOOL.forEach((l, i) => { const e = L[i]; if (e) { const F = e[1]; l.position.set(F.x, F.y, F.z); if (F.lamp) { l.intensity = 3.2; l.distance = 34; l.color.setRGB(1, .96, .88); } else { l.intensity = 2.2 + Math.sin(F.t * 11) * .5 + Math.sin(F.t * 29) * .3; l.distance = F.barrel ? 12 : 26; l.color.setRGB(1, .55, .22); } } else l.intensity = 0; });
  return true;
}
// the units' own dressing in the dead city (called from spawnDistrictLife and every block)
function deadUnitDressing(u, rec) {
  if (!AFTER.dead) return;
  const D = DISTRICTS[u.d]; const r = (a, b) => a + Math.random() * (b - a);
  if (u.kind === 'base' && D && D.xr) {
    // wrecks on the roads: abandoned at angles, crashed into each other, some burnt out
    for (let i = 0; i < 26; i++) { const alongX = Math.random() < .5, line = pick(alongX ? D.zr : D.xr), t = r(alongX ? D.x0 + 20 : D.z0 + 20, alongX ? D.x1 - 20 : D.z1 - 20), lat = r(-6, 6);
      const x = alongX ? t : line + lat, z = alongX ? line + lat : t; if (AFTER_SAFE(x, z) || Math.hypot(x - AFTER_CP.x, z - AFTER_CP.z) < 40 || (AFTER.nearRoute && AFTER.nearRoute(x, z))) continue; /* the main road has its own wreckage, with a way through (after2.js) */
      parkedCar(x, z, (alongX ? Math.PI / 2 : 0) + r(-.9, .9) + (Math.random() < .5 ? Math.PI : 0), rec, Math.random() < .35); }
    // cracks in the asphalt and blood on the ground
    for (let i = 0; i < 40; i++) { const alongX = Math.random() < .5, line = pick(alongX ? D.zr : D.xr), t = r(alongX ? D.x0 : D.z0, alongX ? D.x1 : D.z1), x = alongX ? t : line + r(-7, 7), z = alongX ? line + r(-7, 7) : t; if (AFTER_SAFE(x, z)) continue;
      sgeo(new THREE.PlaneGeometry(r(3, 9), r(.3, 1.2)), crackMat(), x, -.038, z, -Math.PI / 2, 0, r(0, 3)); }
  }
  if (u.kind !== 'base') for (const R of AFTER.reg) if (R.uid === u.id && !R.down && !AFTER.rubble.has(rubbleKey(R.x, R.z))) damageBuilding(R, r);
  if (u.kind === 'block' || u.kind === 'gap') { const cx = (u.x0 + u.x1) / 2, cz = (u.z0 + u.z1) / 2; if (AFTER_SAFE(cx, cz)) return;
    for (let i = 0; i < 6; i++) { const x = r(u.x0, u.x1), z = r(u.z0, u.z1); if (pointSolid(x, .5, z)) continue; if (Math.random() < .5) placeProp(pick(['bricks', 'trash', 'barrier']), x, 0, z, r(0, 3)); else sbox(x, 0, z, r(.6, 2.4), r(.2, .7), r(.6, 2.4), MAT.concrete, false, 2, r(0, 3)); }
    for (let i = 0; i < 5; i++) { const x = r(u.x0, u.x1), z = r(u.z0, u.z1); if (!pointSolid(x, .5, z)) sgeo(new THREE.PlaneGeometry(r(.8, 2.6), r(.8, 2.6)), bloodMat(), x, -.03, z, -Math.PI / 2, 0, r(0, 3)); }
  }
}
function crackMat() { return crackMat.m || (crackMat.m = new THREE.MeshStandardMaterial({ map: ctex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(15,15,15,.9)'; x.lineWidth = 3; for (let k = 0; k < 3; k++) { x.beginPath(); let px = 0, py = h / 2 + rand(-8, 8); x.moveTo(px, py); while (px < w) { px += rand(8, 22); py = clamp(py + rand(-10, 10), 4, h - 4); x.lineTo(px, py); } x.stroke(); x.lineWidth = 1.5; } }), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); }
function bloodMat() { return bloodMat.m || (bloodMat.m = new THREE.MeshStandardMaterial({ map: ctex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); for (let k = 0; k < 18; k++) { x.fillStyle = `rgba(${rand(70, 110) | 0},8,6,${rand(.5, .9)})`; x.beginPath(); x.ellipse(64 + rand(-30, 30), 64 + rand(-30, 30), rand(4, 26), rand(3, 18), rand(0, 3), 0, TAU); x.fill(); } }), transparent: true, depthWrite: false, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 })); }
// the army checkpoint: barriers across the avenue, sandbags, trucks, floodlights, a tent and soldiers
function buildCheckpoint() {
  if (AFTER.cp) return; const g = new THREE.Group(); g.name = 'checkpoint'; const prev = scene; scene = g; const { x, z } = AFTER_CP;
  try {
    for (let k = -3; k <= 3; k++) if (Math.abs(k) > 0) sbox(x, 0, z + k * 2.2, .6, .95, 2.1, MAT.jersey || MAT.concrete, { barricade: true });
    sbox(x - .2, .95, z, .1, .12, 2.4, MAT.hazard || MAT.yellow, false, 1);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const sx = x + 6 + k * 3.2, sz = z + s * 9; const S = ASSETS.aft.sandbags; if (S) { const m = S.clone(); fitObj(m, 3, 0); m.position.set(sx, 0, sz); scene.add(m); } else sbox(sx, 0, sz, 3, 1, .9, MAT.wood, false); solid(sx - 1.5, 0, sz - .5, sx + 1.5, 1.05, sz + .5, { cover: true }); }
    for (const [tx, tz, ry] of [[x - 12, z - 6, .2], [x - 14, z + 6.5, -.15]]) { const U = ASSETS.aft.ural; if (U) { const m = U.clone(); fitObj(m, 7.4, 0); m.position.set(tx, 0, tz); m.rotation.y = ry; scene.add(m); } solid(tx - 3.6, 0, tz - 1.4, tx + 3.6, 3, tz + 1.4, { cover: true }); }
    sbox(x - 6, 0, z - 13, 6, 2.6, 4.5, lam(0x5b6143, { roughness: .9 }), true, 2); sbox(x - 6, 2.6, z - 13, 6.4, .35, 4.9, lam(0x4b5136, { roughness: .9 }), false, 2); // command tent
    for (const [lx, lz] of [[x + 2, z - 10], [x + 2, z + 10]]) { sbox(lx, 0, lz, .16, 6, .16, MAT.dark, false); sbox(lx, 6, lz, 1.2, .4, .3, MAT.lamp || MAT.white, false); LIGHTPTS.push([lx, lz]); }
    sign('QUARANTINE ZONE — AUTHORISED PERSONNEL ONLY', x + .4, 1.4, z - 4.4, Math.PI / 2, 4.2, .5, '#8a1c14', '#ffffff');
    flushBatches(g);
  } finally { scene = prev; }
  scene.add(g); AFTER.cp = g;
  { const flood = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.6), toneMapped: false }), beam = new THREE.MeshBasicMaterial({ color: 0xfff2d8, transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (const [lx, lz] of [[x + 2, z - 10], [x + 2, z + 10], [x - 10, z]]) { const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, .5, .4), flood); head.position.set(lx, 6.3, lz); g.add(head);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 7, 18, 1, true), beam); cone.position.set(lx, 3, lz); g.add(cone); /* light falling through the rain */
      (AFTER.fires = AFTER.fires || []).push({ x: lx, y: 5.8, z: lz, glow: head, fumes: [], burn: true, lamp: true, t: 0 }); }
    for (const [bx, bz] of [[x + 4, z - 4], [x + 4, z + 4.5], [x - 8, z - 9]]) { sbox(bx, 0, bz, .6, .9, .6, MAT.dark || MAT.concrete, false); const gl = new THREE.Sprite(glowMat()); gl.position.set(bx, 1.3, bz); gl.scale.setScalar(2.2); g.add(gl);
      (AFTER.fires = AFTER.fires || []).push({ x: bx, y: 1.3, z: bz, glow: gl, fumes: [], burn: true, barrel: true, t: rand(0, 9) }); } }
  const sold = [[x - 3, z - 3, 'Soldier'], [x - 3, z + 3, 'Soldier'], [x - 9, z - 9, 'Soldier'], [x + 3.5, z + 8, 'Soldier']];
  AFTER.soldiers = sold.map(([sx, sz, n]) => { const a = spawnActor({ look: 'armorer', name: n, team: 'army', role: 'idle', x: sx, z: sz, h: Math.PI / 2, hp: 100, weapon: 'rifle', pose: 'cross' }); a.home = [sx, sz, Math.PI / 2]; return a; });
  const sg = spawnActor({ look: 'armorer', name: 'Sgt. Okafor', team: 'army', role: 'idle', x: x - 5, z: z - 10.4, h: Math.PI / 2, hp: 100, pose: 'cross' }); sg.home = [sg.x, sg.z, sg.h]; AFTER.sgt = sg;
  addInteract(x - 4, 1.4, z - 10, '', () => loadoutTalk(), { r: 2.4, dyn: () => AFTER.kit ? 'Talk to Sgt. Okafor' : 'Talk to Sgt. Okafor — get suited up' });
}

// ---------------------------------------------------------------- the loadout
const AFT_KITS = [
  ['MP5 submachine gun', 'mp5', {}], ['Remington 870 shotgun + riot shield', 'r870', { shield: true }], ['AK-47 rifle', 'akm', {}],
  ['FN P90 + 3 extra medkits', 'p90', { medkits: 3 }], ['FN SCAR-H battle rifle (hits hardest, heaviest)', 'scarh', {}]];
function loadoutTalk() {
  if (AFTER.kit) { dlg('Sgt. Okafor', AFTER.vial ? '"You got it? Then what are you standing here for — bring it in!"' : pick(['"Vault\'s in the basement of the Helix building. Shoot them in the head."', '"Radio\'s on channel 4. We\'ll hear you."', '"Don\'t let them grab you. If they do, fight."']), [['Okay.', closeUI]]); return; }
  dlg('Sgt. Okafor', '"You\'re the guard from Helix. Suit up — hazmat, mask, gloves. Then pick your weapon. Everyone gets a sidearm, a medkit and a radio."', AFT_KITS.map(([n, id, o]) => [n, () => sidearmTalk(id, o)]).concat([['"Give me a second."', closeUI]]));
}
function sidearmTalk(id, o) { dlg('Sgt. Okafor', '"Sidearm?"', [['Glock 17', () => magsTalk(id, 'g17', o)], ['.357 revolver (hits hard, 6 rounds)', () => magsTalk(id, 'r357', o)]]); }
function magsTalk(id, side, o) {
  const w = WMAP[id]; dlg('Sgt. Okafor', `"How many mags for the ${w.name}? Up to ten. Every one is weight you'll carry."`, [2, 4, 6, 8, 10].map(n => [`${n} magazines (${(n * w.mag * w.rw).toFixed(1)} kg)`, () => { closeUI(); giveKit(id, side, n, o); }]));
}
function giveKit(id, side, mags, o) {
  AFTER.kit = { id, side, mags, shield: !!o.shield }; G.prim = id; G.side = side; G.owned.add(id); G.owned.add(side); G.mags[id] = mags; G.mags[side] = 3; refill(id); refill(side); G.cur = 'prim'; setViewWeapon(curId());
  G.ifak = Math.min(9, (G.ifak || 0) + 3 + (o.medkits || 0)); P.hazmat = true; P.outfit = 'hazmat'; P.armBonus = .1; P.stamMul = .8; G.radio = true;
  if (o.shield) { AFTER.shield = { hp: 20, cd: 0 }; buildShieldVM(); }
  aftHazmatOverlay(true);
  if (o.restore) { setObj(AFTER.vial ? 'Carry the vial back to the army checkpoint at the edge of downtown.' : AFTER.vialDrop ? 'Get the vial back from where you fell, and bring it to the checkpoint.' : 'Get the vial from the vault in the basement of the Helix Institute.'); AFTER.phase = 'mission'; AFTER.missionT = G.time; return; }
  AU.ok && AU.ok(); toast('Hazmat suit on (−20% stamina, +10 armour). Radio on. Medkits: H to use. L: flashlight — it\'s dark out there.', 6);
  say('Sgt. Okafor', '"Gate\'s yours. Take the cart, follow the wrecked road past the market, and come back in through this gate. We\'ll cover you."', false, 5);
  setObj('Get the vial from the vault in the basement of the Helix Institute.'); AFTER.phase = 'mission'; AFTER.missionT = G.time;
  if (!o.restore) later(1, () => { if (AFTER.phase === 'mission' && !G.ended) saveGame('auto'); }); /* checkpoint: kitted out */
  later(30, () => G && AFTER.phase === 'mission' && say('Radio — Checkpoint 1', 'Okafor here. Drones show movement all over Kessler. They hunt by sound — keep your shots short.', true, 5));
}
function aftHazmatOverlay(on) {
  let el = $('hazov'); if (!el) { el = document.createElement('div'); el.id = 'hazov'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;background:radial-gradient(ellipse 80% 72% at 50% 48%, rgba(0,0,0,0) 70%, rgba(10,14,12,.4) 86%, rgba(5,6,5,.8) 100%);'; document.body.appendChild(el); }
  el.hidden = !on;
}
// the riot shield, held in the left hand in the view model; blocks one hit, then 4 s to bring it back up; breaks after 20 blocks
function buildShieldVM() {
  if (AFTER.shieldVM || !ASSETS.aft.shield || typeof vmScene === 'undefined') return; const m = ASSETS.aft.shield.clone(); fitObj(m, 0, .9);
  const g = new THREE.Group(); g.add(m); m.rotation.y = Math.PI; g.position.set(-.42, -.55, -.62); g.rotation.set(0, .35, 0); g.scale.setScalar(VMS || 1); vmScene.add(g); AFTER.shieldVM = g;
}
function shieldBlock(fromX, fromZ) {
  const S = AFTER.shield; if (!S || S.hp <= 0 || S.cd > 0) return false;
  const a = Math.atan2(-(fromX - P.x), -(fromZ - P.z)); if (Math.abs(angWrap(a - P.yaw)) > 1.1) return false; // only hits from in front
  S.cd = 4; S.hp--; AU.tone(260, .12, 'square', .2); P.kick = (P.kick || 0) + .15;
  if (S.hp <= 0) { toast('Your riot shield breaks apart!', 2.5); if (AFTER.shieldVM) AFTER.shieldVM.visible = false; } else toast(`Blocked! (shield ${S.hp}/20)`, 1);
  return true;
}

// ---------------------------------------------------------------- the infected
function infectedCap() { const c = VIDEO.infected != null ? VIDEO.infected : 24; return Math.round(clamp(QUALITY.tier === 'low' ? Math.min(c, 10) : c, 0, 60)); } /* the HD 3000 can't take more than ~10 animated infected */
function pickInfType(lab) { const L = Object.entries(INF_TYPES); let s = 0; for (const [, T] of L) s += T.w; let r = Math.random() * s; for (const [k, T] of L) { r -= T.w; if (r <= 0) return k; } return 'normal'; }
function spawnInfected(type, x, z, y) {
  const T = INF_TYPES[type], names = T.models.filter(n => ASSETS.inf && ASSETS.inf[n]); if (!names.length) return null; const n = pick(names), M = ASSETS.inf[n];
  const model = THREE.SkeletonUtils.clone(M.scene), g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(M.k); inner.position.set(M.cx, M.y0, M.cz); inner.add(model); g.add(inner); scene.add(g);
  const mixer = new THREE.AnimationMixer(model), act = {}; for (const k of ['idle', 'walk', 'run', 'attack', 'death', 'spot', 'eat']) { const cn = M.def[k]; if (cn && M.clips[cn]) act[k] = mixer.clipAction(M.clips[cn]); }
  if (!act.idle) act.idle = act.walk; let fakeRun = false; if (!act.run && M.clips[M.def.walk]) { act.run = mixer.clipAction(M.clips[M.def.walk].clone()); act.run.setEffectiveTimeScale(1.8); fakeRun = true; } if (!act.run) act.run = act.walk;
  const z_ = { type, T, model: n, g, mixer, act, cur: null, x, z, y: y || 0, h: rand(0, TAU), hp: T.hp, alive: true, state: 'wander', path: [], goal: null, repathT: 0, id: Math.random() * 1e6 | 0, moveSpd: 0, side: 1, atkT: 0, seeT: 0, wanderT: 0, deadT: 0, gunT: rand(1, 3), fakeRun };
  if (T.hold) { g.updateMatrixWorld(true); attachHeld(z_, T.hold); } /* world scale must be current to size the held item */
  playInf(z_, 'idle'); AFTER.inf.push(z_); return z_;
}
const INF_HAND = /(right|r)[_ ]?hand|hand[_.]?r(?![a-z])/i; /* each model names its right hand differently */
function attachHeld(z_, what) {
  let hand = null; z_.g.traverse(o => { if (o.isBone && !hand && INF_HAND.test(o.name)) hand = o; }); if (!hand) return;
  let obj = null;
  if (what === 'axe' && ASSETS.aft.axe) { obj = ASSETS.aft.axe.clone(); fitObj(obj, 0, .85); }
  if (what === 'shield' && ASSETS.aft.shield) { obj = ASSETS.aft.shield.clone(); fitObj(obj, 0, 1.15); obj.rotation.y = Math.PI; const w = new THREE.Group(); w.add(obj); w.position.set(-.12, .3, .5); z_.g.add(w); z_.held = w; return; } /* held steady in front of the body */
  if (!obj) return; const wrap = new THREE.Group(); wrap.add(obj); const ws = new THREE.Vector3(); hand.getWorldScale(ws); wrap.scale.setScalar(1 / (ws.x || 1)); hand.add(wrap); z_.held = wrap;
}
function playInf(z_, k, once) {
  const a = z_.act[k] || z_.act.walk; if (!a || z_.cur === a) return; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!once; a.play(); if (z_.cur) z_.cur.crossFadeTo(a, .2, false); z_.cur = a;
}
function infectedTick(dt) {
  if (!AFTER.dead || !ASSETS.inf) return;
  const inLabNow = inNavArea(P.x, P.z), cap = noiseCap(infectedCap() + (AFTER.vial ? 8 : 0) + (inLabNow ? 4 : 0)); /* noise brings them (after5.js) */
  // spawn out of sight, 35–85 m away (in the lab: at nav points you can't see)
  AFTER.spawnT -= dt; const alive = AFTER.inf.filter(z => z.alive).length;
  if (AFTER.spawnT <= 0 && alive < cap && AFTER.phase === 'mission' && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) { AFTER.spawnT = noiseGap();
    for (let tries = 0; tries < 6; tries++) { let x, z, y = 0;
      if (inLabNow && typeof NAV !== 'undefined' && NAV.length) { const n = NAV[Math.floor(Math.random() * NAV.length)]; x = n[0]; z = n[1]; y = n[2] || 0; if (Math.hypot(x - P.x, z - P.z) < 14) continue; }
      else { const a = rand(0, TAU), r = rand(35, 85); x = P.x + Math.sin(a) * r; z = P.z + Math.cos(a) * r; }
      if (AFTER_SAFE(x, z) || pointSolid(x, 1, z) || pointSolid(x, .3, z) || los(x, 1.6, z, P.x, P.y + 1.5, P.z)) continue;
      const q = spawnInfected(pickInfType(inLabNow), x, z, y); if (q && noiseNow() > .45) q.alerted = 12; /* drawn by the racket */ break; } }
  const sees = (z_) => { const d = Math.hypot(z_.x - P.x, z_.z - P.z); if (d > 38 || !P.alive) return false; if (d < 4) return true; const a = Math.atan2(P.x - z_.x, P.z - z_.z); if (Math.abs(angWrap(a - z_.h)) > 1.5 && d > 9) return false; return los(z_.x, z_.y + 1.6, z_.z, P.x, (P.y || 0) + 1.4, P.z); };
  const heard = G.lastShot && G.time - G.lastShot[2] < .1 ? G.lastShot : null;
  for (let i = AFTER.inf.length - 1; i >= 0; i--) { const z_ = AFTER.inf[i], d = Math.hypot(z_.x - P.x, z_.z - P.z);
    { const cx = z_.x - camera.position.x, cz = z_.z - camera.position.z, cd = Math.hypot(cx, cz), fx = -Math.sin(camera.rotation.y), fz = -Math.cos(camera.rotation.y);
      const vis = cd < 150 && (cd < 10 || (cx * fx + cz * fz) / cd > -.25); z_.g.visible = vis; /* far away or behind you: not drawn, animated less often */
      z_.animAcc = (z_.animAcc || 0) + dt; if (vis || z_.animAcc > .25) { z_.mixer.update(z_.animAcc * (z_.state === 'chase' ? 1.15 : 1)); z_.animAcc = 0; } }
    if (!z_.alive) { z_.deadT += dt; if (!z_.act.death) { const k = Math.min(1, z_.deadT / .6); z_.g.rotation.x = -k * 1.45; z_.g.position.y = z_.y + Math.sin(k * 1.4) * .15; } if (z_.deadT > 40 || d > 160) { scene.remove(z_.g); AFTER.inf.splice(i, 1); } continue; }
    if (d > 150) { scene.remove(z_.g); AFTER.inf.splice(i, 1); continue; }
    z_.seeT -= dt; if (z_.seeT <= 0) { z_.seeT = .3; z_.sees = sees(z_); if (heard && Math.hypot(heard[0] - z_.x, heard[1] - z_.z) < 70) z_.alerted = 6; }
    if (z_.alerted > 0) z_.alerted -= dt;
    if (z_.grab) { grabTick(z_, dt); continue; }
    if ((z_.sees || z_.alerted > 0) && z_.state === 'wander') { z_.state = z_.act.spot && Math.random() < .5 ? 'spot' : 'chase'; z_.spotT = 0; if (z_.state === 'spot') playInf(z_, 'spot', true); if (d < 45) AU.tone(rand(150, 230), .6, 'sawtooth', .05); }
    if (z_.state === 'spot') { z_.spotT += dt; z_.h += angWrap(Math.atan2(P.x - z_.x, P.z - z_.z) - z_.h) * Math.min(1, dt * 6); if (z_.spotT > 1.2) z_.state = 'chase'; }
    else if (z_.state === 'wander') { z_.wanderT -= dt; if (z_.wanderT <= 0 || !z_.path.length) { z_.wanderT = rand(4, 9); setGoal(z_, z_.x + rand(-12, 12), z_.z + rand(-12, 12)); } followPath(z_, .9 * z_.T.spd, dt); playInf(z_, z_.moveSpd > .1 ? 'walk' : 'idle'); }
    else if (z_.state === 'chase') {
      if (!z_.sees && !(z_.alerted > 0) && d > 45) { z_.state = 'wander'; continue; }
      if (z_.type === 'pistol' && d < 22 && d > 5 && z_.sees) { z_.moveSpd = 0; z_.h += angWrap(Math.atan2(P.x - z_.x, P.z - z_.z) - z_.h) * Math.min(1, dt * 6); playInf(z_, 'idle'); z_.gunT -= dt; if (z_.gunT <= 0) { z_.gunT = rand(1.2, 2.2); infShoot(z_, d); } continue; }
      if (d > 1.25) { if (!z_.path.length || z_.repathT <= 0) { setGoal(z_, P.x, P.z, P.y || 0); z_.repathT = .7; } z_.repathT -= dt; followPath(z_, (z_.fakeRun ? 2.9 : 5.2) * z_.T.spd, dt); playInf(z_, 'run'); }
      else { z_.moveSpd = 0; z_.h += angWrap(Math.atan2(P.x - z_.x, P.z - z_.z) - z_.h) * Math.min(1, dt * 8); playInf(z_, 'attack'); z_.atkT -= dt; if (z_.atkT <= 0) { z_.atkT = 1.15; infAttack(z_); } }
    }
    z_.g.position.set(z_.x, z_.y, z_.z); z_.g.rotation.y = z_.h; z_.g.visible = d < 120;
  }
}
function infAttack(z_) {
  if (!P.alive || G.ended || AFTER.grabbed) return;
  if (shieldBlock(z_.x, z_.z)) { z_.x -= Math.sin(z_.h) * .8; z_.z -= Math.cos(z_.h) * .8; return; }
  if (z_.type !== 'axe' && Math.random() < .28) { startGrab(z_); return; }
  biteHit(z_.type === 'axe' ? z_.T.dmg : z_.T.dmg, z_.type === 'axe' ? 'An infected with a fire axe cut you down.' : 'The infected tore you apart.', z_.type !== 'axe');
}
function biteHit(dmg, reason, bite) {
  damagePlayer(dmg, { reason }); AU.tone(120, .15, 'sawtooth', .15); P.kick = (P.kick || 0) + .12;
  if (bite) { AFTER.bites++; toast(`Bitten! (${AFTER.bites} bite${AFTER.bites > 1 ? 's' : ''})`, 1.5); if (AFTER.bites > 5 && !AFTER.infected) turnInfected(); }
}
function infShoot(z_, d) { const hit = Math.random() < .3 * (1 - d / 30); tracer(z_.x, z_.y + 1.4, z_.z, P.x + (hit ? 0 : rand(-1.5, 1.5)), (P.y || 0) + 1.2, P.z + (hit ? 0 : rand(-1.5, 1.5)), 0xffc07a); AU.shot(clamp(1 - d / 80, .05, .5), .2); if (hit && !shieldBlock(z_.x, z_.z)) damagePlayer(z_.T.dmg, { reason: 'An infected with a pistol shot you.' }); }
// grabbed: mash SPACE to fight it off (a struggle, then you punch it down and finish it)
function startGrab(z_) {
  AFTER.grabbed = z_; z_.grab = { t: 0, n: 0 }; toast('GRABBED! Mash SPACE!', 2); AU.tone(90, .4, 'sawtooth', .2);
  let el = $('aftqte'); if (!el) { el = document.createElement('div'); el.id = 'aftqte'; el.style.cssText = 'position:fixed;left:50%;top:62%;transform:translate(-50%,0);z-index:30;font:700 22px Barlow,Arial;color:#fff;text-shadow:0 2px 6px #000;text-align:center;pointer-events:none'; el.innerHTML = 'MASH <b style="background:#f2c230;color:#111;padding:2px 10px;border-radius:4px">SPACE</b><div style="width:260px;height:10px;background:#0008;margin:8px auto 0;border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:0;background:#e84a3a"></i></div>'; document.body.appendChild(el); }
  el.hidden = false;
}
addEventListener('keydown', e => { if (e.code === 'Space' && AFTER.grabbed && AFTER.grabbed.grab) { AFTER.grabbed.grab.n++; e.preventDefault(); } if (e.code === 'KeyF' && typeof playing === 'function' && playing() && AFTER.dead) labDoorKey(); });
function grabTick(z_, dt) {
  const G_ = z_.grab; G_.t += dt; z_.x += (P.x - Math.sin(z_.h) * .7 - z_.x) * Math.min(1, dt * 8); z_.z += (P.z - Math.cos(z_.h) * .7 - z_.z) * Math.min(1, dt * 8); z_.g.position.set(z_.x, z_.y, z_.z); z_.h = Math.atan2(P.x - z_.x, P.z - z_.z); z_.g.rotation.y = z_.h;
  lookToward({ x: z_.x, y: 1.5, z: z_.z }, dt, 8); P.kick = (P.kick || 0) + Math.sin(G_.t * 30) * .01; playInf(z_, 'attack');
  const need = 11, k = G_.n / need, bar = document.querySelector('#aftqte i'); if (bar) bar.style.width = clamp(k, 0, 1) * 100 + '%';
  if (G_.n >= need) { // you win: punches, then it's down
    if (typeof FIST !== 'undefined' && FIST) { FIST.visible = true; later(.25, () => { FIST.visible = false; }); }
    AU.tone(90, .1, 'square', .25); AU.tone(70, .12, 'square', .25, .18); endGrab(z_); killInfected(z_, true); toast('You fought it off and finished it.', 2); return; }
  if (G_.t > 3.2) { endGrab(z_); biteHit(24, 'The infected pinned you down and bit into your neck.', true); z_.x -= Math.sin(z_.h) * 1.5; z_.z -= Math.cos(z_.h) * 1.5; z_.atkT = 1.5; }
}
function endGrab(z_) { z_.grab = null; AFTER.grabbed = null; const el = $('aftqte'); if (el) el.hidden = true; }
function killInfected(z_, quiet) {
  if (!z_.alive) return; z_.alive = false; z_.deadT = 0; if (z_.act.death) playInf(z_, 'death', true); else if (z_.cur) z_.cur.stop(); if (!quiet) AU.tone(rand(120, 170), .4, 'sawtooth', .05);
  bloodSplat(z_.x, .004, z_.z, 0, 1, 0, rand(.4, .8), 'drip');
}
// bullets: called from doShot; returns the nearest hit along the ray
function infectedRayHit(o, d, best) {
  let hit = null; for (const z_ of AFTER.inf) { if (!z_.alive || Math.hypot(z_.x - o.x, z_.z - o.z) > best + 1) continue;
    for (const [oy, r, part] of [[1.62, .16, 'head'], [1.25, .27, 'chest'], [.9, .25, 'body'], [.45, .22, 'legs']]) { const t = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, z_.x, z_.y + oy, z_.z, r); if (t > 0 && t < best) { best = t; hit = { z_, t, part }; } } }
  return hit;
}
function infectedShot(h, w, dir) {
  const z_ = h.z_; G.hits++;
  if (z_.type === 'shield') { const a = Math.atan2(-dir.x, -dir.z); if (Math.abs(angWrap(a - z_.h)) < .85 && h.part !== 'legs') { AU.tone(1500, .05, 'square', .08); puff(z_.x + Math.sin(z_.h) * .5, z_.y + 1.1, z_.z + Math.cos(z_.h) * .5, 0x9aa4ad, 5, 1.5); return; } } // the shield takes it — shoot around it
  const dmg = (w.dmg || 25) * (w.pellets ? 1 : 1) * (h.part === 'head' ? 3.2 : h.part === 'legs' ? .7 : 1); z_.hp -= dmg; z_.alerted = 8; if (z_.state === 'wander') z_.state = 'chase';
  hitMarker(h.part === 'head'); if (z_.hp <= 0) killInfected(z_);
}
// more than 5 bites: you're turning — slower, weaker sprint, the screen cracks and blood runs down from the top; eventually it takes you
function turnInfected() {
  AFTER.infected = true; AFTER.infT = 0; P.spdMul = .8; P.sprintMul = .6; toast('You feel it in your veins. You\'re infected.', 5);
  let el = $('aftcrack'); if (!el) { el = document.createElement('div'); el.id = 'aftcrack'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:7;opacity:.0;transition:opacity 4s'; el.innerHTML = crackSVG() + '<div class="drips"></div>'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = '#aftcrack .drips i{position:absolute;top:-30px;width:6px;border-radius:0 0 4px 4px;background:linear-gradient(#5a0603,#a0100a);animation:aftdrip linear infinite}@keyframes aftdrip{from{height:0;top:0}to{height:46vh;top:0;opacity:0}}'; document.head.appendChild(st);
    const D = el.querySelector('.drips'); for (let i = 0; i < 14; i++) { const d = document.createElement('i'); d.style.left = rand(2, 98) + '%'; d.style.animationDuration = rand(5, 11) + 's'; d.style.animationDelay = rand(0, 6) + 's'; d.style.width = rand(3, 8) + 'px'; D.appendChild(d); } }
  el.hidden = false; requestAnimationFrame(() => { el.style.opacity = .85; });
  say('Radio — Checkpoint 1', 'You sound bad. Get that vial here — if you turn, we\'ll still need it.', true, 4);
}
function crackSVG() { let p = ''; for (let k = 0; k < 9; k++) { let x = 50 + rand(-12, 12), y = 50 + rand(-12, 12); p += `M${x} ${y}`; for (let i = 0; i < 6; i++) { x += rand(-14, 14); y += rand(-14, 14); p += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } } return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><path d="${p}" stroke="rgba(230,240,255,.55)" stroke-width=".25" fill="none"/></svg>`; }
function infectionTick(dt) {
  if (!AFTER.infected) return; AFTER.infT += dt;
  if (Math.random() < dt * .05) { P.kick = (P.kick || 0) + .2; AU.tone(80, .6, 'sine', .08); }
  if (AFTER.infT > 360 && P.alive) { P.alive = false; endGame('lose', { mode: 'after', infection: true, reason: AFTER.vial ? 'The infection took you a few streets from the checkpoint. The soldiers found the vial in your hand.' : 'The infection took you. You became one of them.' }, 1); }
}

// ---------------------------------------------------------------- the lab with the power out: jammed doors, half-open doors, the vault
function labAfterDoors() {
  if (AFTER.labDone || !AFTER.dead) return; const near = DOORS.filter(d => inNavArea(d.x, d.z)); if (!near.length) return; AFTER.labDone = true;
  for (const d of near) { const r = Math.random(); d.auto = false; d.noReader = true;
    if (r < .38) { d.locked = true; d.jammed = true; d.open = 0; d.target = 0; }
    else if (r < .72) { d.locked = true; d.stuck = true; d.open = .32; d.target = 0; d.hold = 0; if (typeof updateDoorMesh === 'function') updateDoorMesh(d); }
    else { d.locked = false; }
  }
  const [vx, vz] = NAV.vault || [0, -30.2];
  addInteract(vx, 1.1, vz, '', () => takeVial(), { r: 1.8, cond: () => AFTER.phase === 'mission' && !AFTER.vial && !AFTER.vialDrop, dyn: () => 'Take the vial from the vault rack' });
  for (let i = 0; i < 6; i++) { const n = NAV[Math.floor(Math.random() * NAV.length)]; if (n) spawnInfected(pickInfType(true), n[0], n[1], n[2] || 0); }
}
function doorNear(maxD) { let best = null, bd = maxD; for (const d of DOORS) { const dd = Math.hypot(d.x - P.x, d.z - P.z); if (dd < bd && Math.abs((P.y || 0) - (d.level || 0) * 0) < 3) { bd = dd; best = d; } } return best; }
function labDoorKey() {
  const d = doorNear(2.2); if (!d || G.doorPick || G.kickDoor || G.pry || AFTER.squeeze) return;
  if (d.stuck) { startSqueeze(d); return; }
  if (d.jammed) { if (typeof hasTool === 'function' && hasTool('crowbar')) { d.room = null; startPry(d); d.jammed = false; } else { startKick(d); later(2.5, () => { if (d.locked) { d.locked = false; d.jammed = false; openDoor(d, P.x, P.z, 999); } }); } }
}
function startSqueeze(d) {
  const ax = d.axis === 'x', side = ax ? Math.sign(P.z - d.z) || 1 : Math.sign(P.x - d.x) || 1;
  AFTER.squeeze = { d, t: 0, from: [P.x, P.z], to: ax ? [d.x + d.w * .28, d.z - side * 1.1] : [d.x - side * 1.1, d.z + d.w * .28], via: ax ? [d.x + d.w * .3, d.z] : [d.x, d.z + d.w * .3] };
  if (d.box) d.box.off = true; toast('You squeeze through the gap…', 1.5); AU.tone(160, .3, 'triangle', .04);
}
function squeezeTick(dt) {
  const S = AFTER.squeeze; if (!S) return; S.t += dt; const k = clamp(S.t / 1.7, 0, 1), e = k * k * (3 - 2 * k);
  const a = k < .5 ? S.from : S.via, b = k < .5 ? S.via : S.to, u = k < .5 ? e * 2 : (e - .5) * 2;
  P.x = lerp(a[0], b[0], clamp(u, 0, 1)); P.z = lerp(a[1], b[1], clamp(u, 0, 1)); P.crouch = .35; camera.rotation.z = Math.sin(k * Math.PI) * .35; P.kick = (P.kick || 0) + .002;
  if (k >= 1) { AFTER.squeeze = null; if (S.d.box) S.d.box.off = false; camera.rotation.z = 0; }
}
function takeVial() {
  if (!INV.add({ t: 'loot', name: 'Helix strain vial', value: 0, wt: .1, vial: true })) return;
  AFTER.vial = true; AU.ok && AU.ok(); toast('You have the vial. Get it back to the checkpoint.', 4); later(1, () => { if (AFTER.phase === 'mission' && !G.ended) saveGame('auto'); }); setObj('Carry the vial back to the army checkpoint at the edge of downtown.');
  say('Radio — Checkpoint 1', 'We see your beacon moving. Every one of them in that building just heard you. RUN.', true, 4);
  for (const z_ of AFTER.inf) { z_.alerted = 20; if (z_.state === 'wander') z_.state = 'chase'; }
}
function missionTick() {
  if (AFTER.phase !== 'mission') return;
  if (AFTER.vial && P.x < AFTER_CP.x - 1.5 && P.x > AFTER_CP.x - 40 && Math.abs(P.z - AFTER_CP.z) < 14) { /* safely through the gate */ AFTER.phase = 'won'; endGame('winA', { text: `You walked out of the quarantine zone with the original strain in a sealed vial${AFTER.infected ? ', already burning with fever' : ''}. The cure team took it from your gloves before the gate had closed behind you.` }, 1.2); }
  if (AFTER.shield && AFTER.shield.cd > 0) AFTER.shield.cd -= 1 / 30;
  if (inNavArea(P.x, P.z)) labAfterDoors();
}

// ---------------------------------------------------------------- per frame
function aftermathTick(dt) {
  if (!AFTER.phase) return; AFTER.t += dt;
  blastTick(dt); fallTick(dt); aftTrappedTick(); escapeTick(dt); if (AFTER.dead) firesTick(dt); squeezeTick(dt); infectedTick(dt); infectionTick(dt); missionTick();
  if (AFTER.lying > 0) { AFTER.lying -= dt; P.pitch = Math.max(P.pitch, .2 + AFTER.lying * .17); camera.position.y = .95 - Math.min(1, AFTER.lying / 4) * .2; }
  if (AFTER.shieldVM) AFTER.shieldVM.visible = !!(AFTER.shield && AFTER.shield.hp > 0) && !P.inCar && (G.cur === 'prim' && G.prim === 'r870');
  if (AFTER.dead && scene.fog) scene.fog.color.lerp(_aftFog, .02);
}
const _aftFog = new THREE.Color(0x7d6e5c);
