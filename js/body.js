'use strict';
// ======================================================================
//  Your own body, part two (loaded after hands.js and npcguns.js):
//    - first-person light: the arms and gun get the same sun, sky, shade and lamps as the street around you
//    - reloads: your hand takes the gun's own magazine out, fetches a full one, seats it, and works the real slide or bolt
//    - legs: real modelled legs and boots under you; they walk, run, crouch and kick
//    - the riot shield: strapped to the left forearm, so that hand can still hold a gun; gripped by its handle when it can't
// ======================================================================
const _bodyV = Array.from({ length: 12 }, () => new THREE.Vector3()), _bodyQ = Array.from({ length: 6 }, () => new THREE.Quaternion());

// ---------- light ----------
const VML = { sun: null, hemi: null, fill: null, lamp: null, shade: 0, want: 0, t: 0, k: -1 };
function vmLightInit() {
  for (const l of vmScene.children.filter(o => o.isDirectionalLight || o.isHemisphereLight)) vmScene.remove(l);
  VML.hemi = new THREE.HemisphereLight(0xffffff, 0x6b6052, .5); VML.sun = new THREE.DirectionalLight(0xffffff, 2); VML.fill = new THREE.DirectionalLight(0xffffff, .2); VML.fill.position.set(-.5, .9, .8); VML.lamp = new THREE.PointLight(0xffffff, 0, 10, 2);
  const s = VML.sun.shadow, c = s.camera; c.left = c.bottom = -.75; c.right = c.top = .75; c.near = .1; c.far = 4; s.mapSize.set(1024, 1024); s.bias = -.0008; s.normalBias = .004; s.radius = 2; VML.sun.target.position.set(0, -.15, -.35); vmScene.add(VML.hemi, VML.sun, VML.sun.target, VML.fill, VML.lamp); VML.scene = vmScene; VML.k = -1;
}
function vmLight(dt) {
  if (!vmScene || !SUN || !HEMI) return; if (VML.scene !== vmScene) vmLightInit(); if (buildWorld.env && vmScene.environment !== buildWorld.env) vmScene.environment = buildWorld.env;
  const cp = camera.position, inside = (typeof INTERIOR !== 'undefined' && INTERIOR.on) || inBuilding(cp.x, cp.z, P.y || 0), d = _bodyV[0].subVectors(SUN.position, SUN.target.position).normalize();
  /* in the shade of a building the sun is off the gun too */
  if ((VML.t -= dt) <= 0) { VML.t = .2; VML.want = inside || !los(cp.x, cp.y, cp.z, cp.x + d.x * 70, cp.y + d.y * 70, cp.z + d.z * 70) ? 1 : 0; } VML.shade += (VML.want - VML.shade) * (1 - Math.exp(-dt * 7));
  _bodyQ[0].copy(camera.quaternion).invert(); VML.sun.position.copy(d).applyQuaternion(_bodyQ[0]).multiplyScalar(2).add(VML.sun.target.position); VML.sun.color.copy(SUN.color); VML.sun.intensity = SUN.intensity * .8 * (1 - VML.shade);
  VML.hemi.color.copy(HEMI.color); VML.hemi.groundColor.copy(HEMI.groundColor); VML.hemi.position.set(0, 1, 0).applyQuaternion(_bodyQ[0]); VML.hemi.intensity = HEMI.intensity + (inside ? .3 : .08); VML.fill.color.copy(HEMI.color); VML.fill.intensity = inside ? .7 : .14 + .4 * dayK();
  /* the strongest lamp near you */
  let L = null, bs = 0; for (const l of LPOOL) { if (!(l.intensity > 0) || !l.visible) continue; const q = l.position.distanceTo(cp), s = l.intensity * Math.max(0, 1 - q / l.distance); if (s > bs) { bs = s; L = l; } } if (L) { VML.lamp.color.copy(L.color); VML.lamp.distance = L.distance; VML.lamp.position.copy(L.position).sub(cp).applyQuaternion(_bodyQ[0]); } VML.lamp.intensity += ((L ? L.intensity : 0) - VML.lamp.intensity) * (1 - Math.exp(-dt * 8));
  const sh = renderer.shadowMap.enabled && QUALITY.cur === 'high'; if (VML.sun.castShadow !== sh) { VML.sun.castShadow = sh; vmScene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  gunLight(dt, inside);
  /* reflections dim at night and indoors */
  const k = (inside ? .5 : .1 + .9 * dayK()) * (1 - .3 * (SKY.cloud || 0)) * (1 - .35 * VML.shade); if (Math.abs(k - VML.k) > .02 || (VML.n = (VML.n || 0) + 1) % 45 === 0) { VML.k = k; vmScene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { if (m.userData.vmE == null) m.userData.vmE = m.envMapIntensity * (m.userData.gun ? 1.7 : 1); m.envMapIntensity = m.userData.vmE * k * (!m.userData.gun || m.metalness > .5 ? 1 : lerp(.5, .3, GUNL.lv)); /* plain painted finishes turn silver with more than this */ } }); }
}

/* How bright it is where you stand, 0 (moonless street) to 1 (open sun): time of day, clouds, shade, lamps, lightning. Most guns are
   almost black, so the same light barely shows on them; their finish is lifted with this level, the darkest finishes the most. */
const GUNL = { lv: .5, set: -1, n: 0 };
function gunFinish(m) { /* average brightness of the finish, measured once from its texture */
  let v = 1; const im = m.map && m.map.image;
  if (im) try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let t = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 20) continue; t += Math.pow((d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255, 2.2); n++; } if (n) v = t / n; } catch (e) { v = .05; }
  return v * (m.color.r * .3 + m.color.g * .59 + m.color.b * .11);
}
/* the gun in your hands has its own copy of the finish: guns lying around or in other people's hands keep the street's lighting */
const GUN_OWN = new Map();
function gunOwn(m) {
  if (!m.userData.gun || m.userData.own) return m; let c = GUN_OWN.get(m); if (c) return c;
  
  if (m.isGLTFSpecularGlossinessMaterial) { /* five of the models were saved with no shine at all (flat black cut-outs): same kind of finish as the others */
    const sp = (m.specular.r + m.specular.g + m.specular.b) / 3; c = new THREE.MeshStandardMaterial({ name: m.name, color: m.color, map: m.map, normalMap: m.normalMap, emissive: m.emissive, emissiveMap: m.emissiveMap, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, metalness: sp > .2 ? .6 : 0, roughness: clamp(1 - m.glossiness, .45, 1) });
  } else { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
  c.userData = { gun: true, own: true }; c.envMapIntensity = .9; GUN_OWN.set(m, c); return c;
}
function gunLight(dt, inside) {
  const day = dayK(), sky = day * (1 - .45 * (SKY.cloud || 0)) * (1 - .4 * VML.shade), lamp = Math.min(.4, VML.lamp.intensity * .25), want = clamp((inside ? .45 : sky) + lamp * (1 - sky) + (SKY.flash || 0) * .6, 0, 1);
  GUNL.lv += (want - GUNL.lv) * (1 - Math.exp(-dt * 3)); /* like eyes getting used to it: no jumps at a doorway */
  if (Math.abs(GUNL.lv - GUNL.set) < .01 && VMINFO === GUNL.gun && ++GUNL.n % 30) return; GUNL.gun = VMINFO; GUNL.set = GUNL.lv;
  vmScene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material = gunOwn(o.material); if (o.material) for (const m of [].concat(o.material)) { if (!m.userData.gun || !m.color || m.transparent) continue; const u = m.userData; if (!u.gl0) { u.gl0 = m.color.clone(); u.glUp = clamp(.075 / Math.max(.004, gunFinish(m)), 1, 4.5); } if (u.glR == null) u.glR = m.roughness;
    m.color.copy(u.gl0).multiplyScalar(lerp(.8, lerp(1, u.glUp, .42), GUNL.lv)); m.roughness = u.glR * lerp(1, .48, GUNL.lv); /* mostly shine: a tighter glint off the edges and flats in strong light, flat and dull in the dark */ } });
}

// ---------- reloads ----------
/* hand positions on the magazine and on the slide or charging handle, worked out once per gun against its real shape */
function reloadGrips(id, A, I) {
  const C = A.C; if (C.m || !I.parts) return; const T = I.parts, L = A.L, root = I.group, was = { p: L.hand.position.clone(), q: L.hand.quaternion.clone(), c: L.cur.slice() }, par = root.parent; if (par) par.remove(root); root.updateMatrixWorld(true); const rig = new THREE.Group(); rig.add(L.hand); const keep = o => ({ p: L.hand.position.clone(), q: L.hand.quaternion.clone(), pose: L.cur.slice() });
  if (T.mag) { const b = T.mag.box, top = id === 'p90', h = b.max.y - b.min.y, pist = I.kind === 'pistol', y = top ? b.max.y : pist ? b.min.y - .005 : b.min.y + Math.min(.055, h * .38), z = (b.min.z + b.max.z) / 2 + (T.mag.curve || 0); for (const o of [T.act && T.act.g]) if (o) o.visible = true;
    if (top || pist) { L.hand.quaternion.copy(top ? _ghq([.35, -.1, -1], [-.1, 1, -.1]) : _ghq([.3, .28, -.9], [-.75, -.65, -.1])); L.hand.position.set(-.018, y + (top ? .03 : -.03), z + .07); L.pose('mag'); }
    else { const cl = surfaceCloud(T.mag.g, new THREE.Vector3(0, y, z), .1); L.hand.quaternion.copy(_ghq([.25, .1, -1], [-1, -.1, -.25])); L.hand.position.set(b.min.x - .03, y + .012, b.min.z + .078); palmFit(L, cl, new THREE.Vector3(1, 0, 0), .035); graspFit(L, cl, rig, { thumb: [.1, .05, 0] }); } C.m = keep(); }
  const a = T.act && T.act.box; if (a) { const pist = I.kind === 'pistol', x = pist ? -.012 : clamp((a.min.x + a.max.x) / 2, -.02, .02); L.hand.quaternion.copy(pist ? _ghq([.8, -.12, -.55], [.1, 1, .05]) : _ghq([.6, -.25, -.75], [-.2, .95, .1])); L.hand.position.set(x - (pist ? .068 : .05), a.max.y + .03, a.max.z - (pist ? .005 : 0) + (pist ? .03 : .065)); L.pose(pist ? 'grab' : 'pinch'); } else { const c = T.c || [0, .05, -.05]; L.hand.quaternion.copy(_ghq([.6, -.25, -.75], [-.2, .95, .1])); L.hand.position.set(c[0] - .05, c[1] + .028, c[2] + .065); L.pose('pinch'); } C.a = keep();
  L.hand.position.copy(was.p); L.hand.quaternion.copy(was.q); L.pose(was.c); if (par) par.add(root); A.left.add(L.hand);
}
const rlS = (a, b, u) => { u = clamp((u - a) / (b - a), 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }; /* starts and stops without a jerk */
const RL = { u: 0, on: false, racks: true, n: 0, shell: null, mag: null, snd: 0 };
/* where the magazine is, relative to its well: out along its own line, down to the belt, and back */
function magPath(u, up, out) { const o = rlS(.15, .25, u) * (1 - rlS(.53, .6, u)), belt = rlS(.22, .36, u) * (1 - rlS(.4, .55, u)), s = up ? 1 : -1; out.set(-.07 * belt, (up ? .075 : -.105) * o + (up ? -.5 : -.3) * belt, .02 * o * (up ? 1 : .4) + .16 * belt); return Math.sin(belt * 1.5) * s * .5; }
function reloadTick(dt) {
  const A = VM && VM.userData.arms, w = curW(), I = VMINFO; if (!A || !w || !I || !HAND.ok) { RL.on = false; return 0; } if (VMSP.mag) VMSP.mag.visible = false; const T = I.parts, H = A.L.hand, C = A.C; A.left.position.set(0, 0, 0);
  if (!(P.reloadT > 0)) { if (RL.on) { RL.on = false; if (T && T.mag) { T.mag.g.position.copy(T.mag.p0); T.mag.g.rotation.set(0, 0, 0); T.mag.g.visible = true; } if (T && T.act) T.act.g.position.z = 0; if (RL.shell) RL.shell.visible = false; } /* the slide kicks back with each shot */
    if (T && T.act && I.kind === 'pistol') T.act.g.position.z = P.fireCd > 0 ? .032 * clamp(P.fireCd / (60 / w.rpm) * 2 - 1, 0, 1) : 0; H.position.lerp(C.l.p, 1 - Math.exp(-dt * 16)); H.quaternion.slerp(C.l.q, 1 - Math.exp(-dt * 16)); return 0; }
  if (!RL.on) { RL.on = true; RL.snd = 0; const q = G.ammo[w.id]; RL.racks = !q || q.mag <= 0; RL.n = clamp(w.mag - (q ? q.mag : 0), 1, 4); if (!C.a) reloadGrips(w.id, A, I); }
  const u = clamp(1 - P.reloadT / w.reload, 0, 1); RL.u = u; const p = _bodyV[1].copy(C.l.p), q = _bodyQ[1].copy(C.l.q); let pose = C.l.pose, ev = 0;
  if (w.type === 'Shotgun' || !T || !T.mag) { /* shells, one at a time, into the gate under the receiver */
    if (!RL.shell) { RL.shell = new THREE.Group(); const K = new Kit(); K.add('base', new THREE.CylinderGeometry(.0095, .0095, .046, 12), 0xa3261c, 0, 0, -.006, Math.PI / 2, 0, 0); K.add('metal', new THREE.CylinderGeometry(.0102, .0102, .014, 12), 0xc99a3c, 0, 0, .023, Math.PI / 2, 0, 0); K.build(RL.shell); } if (RL.shell.parent !== VM) VM.add(RL.shell);
    const n = RL.n, v = clamp((u - .06) / .82, 0, .9999) * n, c = v - Math.floor(v), port = _bodyV[2].set(0, (I.fore[1] + I.grip[1]) / 2 - .012, lerp(I.fore[2], I.grip[2], .62)), belt = _bodyV[3].set(-.13, I.grip[1] - .3, .1), at = rlS(.1, .5, c), push = rlS(.5, .68, c) * (1 - rlS(.72, .9, c)); p.copy(belt).lerp(port, at); p.z -= push * .04; if (c > .72) p.copy(port).lerp(belt, rlS(.74, 1, c)); const sh = RL.shell; sh.visible = c < .7 && u > .07 && u < .88; sh.position.copy(p); sh.position.y += .004; q.copy(_ghq0(0)); p.add(_bodyV[4].set(-.024, -.045, .062)); const e = Math.min(rlS(0, .08, u), 1 - rlS(.9, 1, u)); p.lerp(_bodyV[5].copy(C.l.p), 1 - e); q.slerp(C.l.q, 1 - e); pose = e > .5 ? 'pinch' : C.l.pose; ev = c > .6 && u < .88 ? Math.floor(v) + 1 : 0;
  } else { const M = T.mag, up = w.id === 'p90', o = _bodyV[6], tilt = magPath(u, up, o); M.g.position.copy(M.p0).add(o); M.g.rotation.set(tilt * .7, 0, tilt * .25);
    /* the hand holds the magazine all the way, so the two never part */
    const mp = _bodyV[7].copy(C.m.p).sub(M.p0).applyEuler(M.g.rotation).add(M.p0).add(o), mq = _bodyQ[2].setFromEuler(M.g.rotation).multiply(C.m.q), a = rlS(0, .14, u), R = RL.racks, b = R ? rlS(.62, .73, u) : 0, pull = R ? rlS(.74, .81, u) * (1 - rlS(.815, .845, u)) : 0, back = R ? rlS(.85, 1, u) : rlS(.66, .86, u); p.lerp(mp, a); q.slerp(mq, a); if (b > 0) { const ap = _bodyV[8].copy(C.a.p); ap.z += pull * (T.act ? T.act.travel : .05); p.lerp(ap, b); p.y += Math.sin(b * Math.PI) * .05; p.x -= Math.sin(b * Math.PI) * .06; q.slerp(C.a.q, b); } p.lerp(C.l.p, back); q.slerp(C.l.q, back); if (T.act) T.act.g.position.z = T.act.travel * pull; pose = back > .55 ? C.l.pose : b > .45 ? C.a.pose : a > .5 ? C.m.pose : 'open'; ev = (u > .17) + (u > .585) + (R && u > .78) + (R && u > .825); }
  if (ev > RL.snd) { RL.snd = ev; const last = ev >= 2; VMSP.s.k[1] += last ? .35 : .16; VMSP.s.t[1] += last ? -2.2 : 1.2; AU.tone(ev === 1 ? 1500 : 2200, .016, 'square', .05); AU.tone(ev === 1 ? 420 : 620, .03, 'triangle', .06, .01); }
  H.position.copy(p); H.quaternion.copy(q); A.L.pose(pose, 1 - Math.exp(-dt * 22)); const e = A.le, dx = p.x - C.l.p.x, dy = p.y - C.l.p.y, dz = p.z - C.l.p.z; A.L.elbow(e[0] + dx * .5 - .03, e[1] + dy * .8 - .04, e[2] + dz * .5); return u;
}
const _ghq0 = (() => { let q = null; return () => q || (q = _ghq([.35, .55, -.75], [-.6, -.75, -.3])); })();
/* how far the gun is tipped for the reload: up smoothly, held, and down smoothly */
const reloadTip = u => rlS(0, .17, u) * (1 - rlS(.8, 1, u));

// ---------- legs ----------
const LEGS = { m: null, outfit: null, x: 0, z: 0, kick: null, h: 0 };
const LEG_SRC = { uniform: ['Security_Male_01'], civ: ['rp_nathan', 'Male_Adult_05'], hoodie: ['Police_Male_02'], suit: ['Business_Male_02'], hazmat: ['Police_Male_02'] };
function legsBuild() {
  const o = P.outfit || 'uniform'; if (LEGS.outfit === o) return LEGS.m; LEGS.outfit = o; if (LEGS.m) scene.remove(LEGS.m.g); LEGS.m = null; if (!ASSETS.ok) return null; const n = (LEG_SRC[o] || LEG_SRC.uniform).find(k => (ASSETS.people && ASSETS.people[k]) || ASSETS.avatars[k]); if (!n) return null;
  const m = makeAvatar(n, {}), keep = new Set(); for (const s of ['L', 'R']) for (const k of ['Thigh', 'Calf', 'Foot', 'Toe0']) { const b = m.B(s + '_' + k); if (b) { keep.add(b); if (k === 'Foot' || k === 'Toe0') b.traverse(c => keep.add(c)); } } for (const k of ['Pelvis']) if (m.B(k)) keep.add(m.B(k));
  LEGS.geo = LEGS.geo || new Map(); m.g.traverse(q => { if (!q.isSkinnedMesh) return; q.castShadow = false; q.receiveShadow = true; q.frustumCulled = false; let g = LEGS.geo.get(q.geometry); if (!g) { const s = q.geometry, J = s.attributes.skinIndex, W = s.attributes.skinWeight, ok = new Uint8Array(J.count), bs = q.skeleton.bones.map(b => keep.has(b)); for (let i = 0; i < J.count; i++) ok[i] = (bs[J.getX(i)] ? W.getX(i) : 0) + (bs[J.getY(i)] ? W.getY(i) : 0) + (bs[J.getZ(i)] ? W.getZ(i) : 0) + (bs[J.getW(i)] ? W.getW(i) : 0) > .5; const ix = s.index, l = []; for (let t = 0, c = ix ? ix.count : J.count; t < c; t += 3) { const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, d = ix ? ix.getX(t + 2) : t + 2; if (ok[a] && ok[b] && ok[d]) l.push(a, b, d); }
      const at = n_ => { const b = m.B(n_), i = q.skeleton.bones.indexOf(b); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(q.skeleton.boneInverses[i].clone().invert()).applyMatrix4(q.bindMatrix.clone().invert()); }, hip = at('Pelvis'), foot = at('R_Foot'); g = legsCap(s, l, hip && foot ? hip.sub(foot).normalize() : new THREE.Vector3(0, 1, 0)); LEGS.geo.set(q.geometry, g); } q.geometry = g; if (!g.index.count) q.visible = false;
    if (o === 'hazmat' || o === 'hoodie') q.material = [].concat(q.material).map(t => { const c = t.clone(); c.userData = {}; if (o === 'hazmat') { c.map = null; c.color.setHex(0xc8b22e).convertSRGBToLinear(); c.roughness = .5; } else c.color.setRGB(1.5, 1.45, 1.3); return c; })[0]; });
  m.g.visible = false; scene.add(m.g); LEGS.ch = ['R'].map(s => [m.B('R_Thigh'), m.B('R_Calf'), m.B('R_Foot')])[0]; return LEGS.m = m;
}
/* the cut at the ribs is closed with a low dome in the colour of the shirt, so looking straight down shows a front, not a hole */
function legsCap(s, l, up0) {
  const at = s.attributes, P_ = at.position, E = new Map(); let sc = 0; for (const i of l) sc = Math.max(sc, Math.abs(P_.getX(i)), Math.abs(P_.getY(i)), Math.abs(P_.getZ(i))); const q_ = sc > 10 ? 20 : 2e3, KK = i => Math.round(P_.getX(i) * q_) + ',' + Math.round(P_.getY(i) * q_) + ',' + Math.round(P_.getZ(i) * q_); for (let t = 0; t < l.length; t += 3) for (let k = 0; k < 3; k++) { const a = l[t + k], b = l[t + (k + 1) % 3], x = KK(a), y = KK(b), e = x < y ? x + '|' + y : y + '|' + x; if (E.has(e)) E.set(e, null); else E.set(e, [a, b]); }
  const v = new THREE.Vector3(), all = new THREE.Vector3(); for (const i of l) all.add(v.fromBufferAttribute(P_, i)); all.divideScalar(Math.max(1, l.length)); const ed = [...E.values()].filter(Boolean), g = new THREE.BufferGeometry(), N = P_.count; let far = 0; for (const [a] of ed) far = Math.max(far, v.fromBufferAttribute(P_, a).distanceTo(all)); const top = []; if (ed.length > 5) { /* the top rim: on the far side from the feet */ let fd = 0; for (const i of l) fd = Math.max(fd, v.fromBufferAttribute(P_, i).distanceTo(all)); const up = up0.clone(); let hi = -1e9; for (const [a] of ed) hi = Math.max(hi, v.fromBufferAttribute(P_, a).dot(up)); const pa = new Map(), rt = k => { while (pa.get(k) !== k) k = pa.get(k); return k; }; for (const [a, b] of ed) { const x = KK(a), y = KK(b); if (!pa.has(x)) pa.set(x, x); if (!pa.has(y)) pa.set(y, y); pa.set(rt(x), rt(y)); } const len = new Map(), high = new Map(); for (const [a, b] of ed) { const k = rt(KK(a)); len.set(k, (len.get(k) || 0) + v.fromBufferAttribute(P_, a).distanceTo(all.fromBufferAttribute(P_, b))); high.set(k, Math.max(high.has(k) ? high.get(k) : -1e9, v.dot(up))); } let bk = null, bl = 0; for (const [k, L] of len) if (high.get(k) > hi - fd * .3 && L > bl) { bl = L; bk = k; } for (const e of ed) if (rt(KK(e[0])) === bk) top.push(e); LEGS.loops = [...len].map(([k, L]) => [L / sc, high.get(k) / sc].map(q => +q.toFixed(2))); g.userData.up = up; }
  const add = [], c = new THREE.Vector3(); for (const [a, b] of top) { c.add(v.fromBufferAttribute(P_, a)).add(v.fromBufferAttribute(P_, b)); add.push(a, b); } const n = add.length; if (n) { c.divideScalar(n); add.push(add[0]); } const up = g.userData.up; if (n) c.addScaledVector(up, sc * .02); const from = n ? add[0] : 0, ix = l.slice(); const pa = new THREE.Vector3(), pb = new THREE.Vector3(); for (let k = 0; k < n; k += 2) { pa.fromBufferAttribute(P_, add[k]).sub(c); pb.fromBufferAttribute(P_, add[k + 1]).sub(c); if (pa.cross(pb).dot(up) > 0) ix.push(N + n, N + k, N + k + 1); else ix.push(N + n, N + k + 1, N + k); } LEGS.cap = { edges: ed.length, rim: n / 2, size: sc };
  for (const k in at) { if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(k)) continue; const A = at[k], z = A.itemSize, T = A.isInterleavedBufferAttribute ? A.data.array.constructor : A.array.constructor, o = new T((N + add.length) * z), gt = ['getX', 'getY', 'getZ', 'getW'], R = new THREE.BufferAttribute(o, z, A.normalized), st = ['setX', 'setY', 'setZ', 'setW']; for (let i = 0; i < N + add.length; i++) { const f = i < N ? i : k === 'uv' ? from : add[i - N]; for (let q = 0; q < z; q++) R[st[q]](i, A[gt[q]](f)); } if (n && k === 'position') R.setXYZ(N + n, c.x, c.y, c.z); if (n && k === 'normal') for (let i = N; i < N + add.length; i++) { v.fromBufferAttribute(P_, add[i - N]).sub(c).normalize().multiplyScalar(i === N + n ? 0 : .7).add(up).normalize(); R.setXYZ(i, v.x, v.y, v.z); } g.setAttribute(k, R); }
  g.setIndex(ix); delete g.userData.up; return g;
}
/* drawn in the world, a little behind your eyes, so they stand on the real floor in the real light */
function legsTick(dt) {
  if (!G || !scene) return; const cut = typeof CUT !== 'undefined' && CUT.on, on = P.alive && !P.inCar && !G.ended && !cut && !JACK.on && !SL.climb && !G.arrest && !(typeof FLY !== 'undefined' && FLY.on) && !(AFTER.lying > 0) && !AFTER.squeeze; const vx = (P.x - LEGS.x) / Math.max(dt, .004), vz = (P.z - LEGS.z) / Math.max(dt, .004); LEGS.x = P.x; LEGS.z = P.z; if (!LEGS.kick && !(on && P.pitch < -.22)) { if (LEGS.m) LEGS.m.g.visible = false; return; } if (!on) { if (LEGS.m) LEGS.m.g.visible = false; LEGS.kick = null; return; }
  const m = legsBuild(); if (!m) return; const was = m.g.visible; m.g.visible = true; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), sp = Math.hypot(vx, vz), fw = (vx * fx + vz * fz) / Math.max(sp, .01), sd = (vx * -fz + vz * fx) / Math.max(sp, .01), mv = sp > .3 && sp < 14; let t = mv ? Math.atan2(sd, Math.abs(fw) + .25) * (fw < -.2 ? 1 : -1) : 0; t = clamp(t, -.9, .9); LEGS.h += (t - LEGS.h) * (1 - Math.exp(-dt * 10));
  const K = LEGS.kick, k = K ? K.lift : 0, b = .14 + .1 * P.crouch; m.g.position.set(P.x - fx * b, P.y || 0, P.z - fz * b); m.g.rotation.set(0, P.yaw + Math.PI + LEGS.h * (1 - k), 0); setAvState(m, K ? 'idle' : P.crouch > .5 ? 'crouch' : !mv ? 'idle' : sp > 2.7 ? 'run' : 'walk', (fw < -.2 ? -1 : 1) * (sp > 2.7 ? clamp(sp / 3.9, .6, 1.6) : mv ? clamp(sp / 1.35, .5, 1.9) : 1)); m.mixer.update(was ? dt : .4); m.g.updateMatrixWorld(true);
  if (K && LEGS.ch[2]) { const hip = LEGS.ch[0].getWorldPosition(_bodyV[9]), rx = -fz, rz = fx, up = _bodyV[10].set(hip.x + fx * .22 + rx * .02, hip.y - .42, hip.z + fz * .22 + rz * .02), out = _bodyV[11].set(K.x, K.y, K.z); out.sub(hip); if (out.length() > .9) out.setLength(.9); out.add(hip); const f0 = LEGS.ch[2].getWorldPosition(new THREE.Vector3()), tg = f0.lerp(up, K.lift).lerp(out, K.thrust); npgArm(LEGS.ch, tg, _bodyV[10].set(hip.x + fx * 1.2, hip.y + .7, hip.z + fz * 1.2)); _rgt.set(-rx, 0, -rz); _bodyQ[3].setFromAxisAngle(_rgt, -.25 * K.lift - .2 * K.thrust); rotBoneWorld(LEGS.ch[2], _bodyQ[3]); LEGS.kick = null; }
}
/* lift 0–1: knee up; thrust 0–1: heel driven to the point */
function legKick(lift, thrust, x, y, z) { LEGS.kick = { lift: clamp(lift, 0, 1), thrust: clamp(thrust, 0, 1), x, y, z }; }

// ---------- the riot shield ----------
const SHLD = { bare: false, me: false, q: null }; /* with no gun up, the left hand belongs to the shield's handle */
{ const _tq = armToQ; armToQ = function (i, ...r) { if (i === 0 && SHLD.bare && !SHLD.me) return; _tq(i, ...r); }; }
function shieldTick(dt) {
  const S = AFTER.shieldVM, H = AFTER.shield; if (!S || !HAND.ok) return; const on = !!(H && H.hp > 0) && !P.inCar && P.alive && !G.arrest && !G.doorPick && !G.searching && !JACK.on && !SL.climb && !(typeof CUT !== 'undefined' && CUT.on); S.visible = on; SHLD.bare = false; if (!on) return; 
  const A = VM.visible && curW() && VM.userData.arms; let w, e; SHLD.bare = !A; if (A) { A.L.hand.updateWorldMatrix(true, true); w = A.L.bones[0].getWorldPosition(_bodyV[2]); e = _bodyV[3].set(0, 0, 1).applyQuaternion(A.L.bones[1].getWorldQuaternion(_bodyQ[4])); } else { const a = ARMS.set && ARMS.set[0]; if (!a) return; SHLD.me = true; armToQ(0, dt, -.17, -.2, -.47, SHLD.q || (SHLD.q = _ghq([1, .04, -.25], [-.25, 0, -1])), -.5, -.25, -.36, 'grab', true); SHLD.me = false; a.hand.visible = a.fore.visible = true; a.hand.updateWorldMatrix(true, true); w = a.bones[0].getWorldPosition(_bodyV[2]); e = _bodyV[3].set(0, 0, 1).applyQuaternion(a.bones[1].getWorldQuaternion(_bodyQ[4])); }
  /* the board lies along the forearm: strap round its middle, handle at the fist */
  const x = _bodyV[4].set(-e.x, 0, -e.z); if (x.lengthSq() < .01) x.set(.8, 0, -.6); x.normalize(); if (x.x < .82) { x.x = .82; x.z = -Math.sqrt(1 - .82 * .82); } const z = _bodyV[5].set(-x.z, 0, x.x), y = _bodyV[6].set(0, 1, 0); if (z.z < 0) z.negate(); x.crossVectors(y, z); _bodyQ[5].setFromRotationMatrix(_hdM.makeBasis(x, y, z)); const c = _bodyV[7].copy(w).addScaledVector(e, A ? .05 : .125); const sc = A ? .72 : .86; const drop = H.cd > 0 ? Math.min(1, H.cd / 4) * .22 : 0; c.y -= drop; if (A) { const mz = _bodyV[8].set(0, VMINFO.muzzle[1], lerp(VMINFO.muzzle[2], 0, .5)); VM.localToWorld(mz); c.x = Math.min(c.x, mz.x - .03 - .12 * sc * x.x); }
  /* on the gun arm the board goes on the other way round, so it lies to the left of the barrel */ S.children[0].scale.x = A ? -1 : 1; S.children[0].position.x = A ? -.105 : .105; S.scale.setScalar(S.userData.did ? lerp(S.scale.x, sc, 1 - Math.exp(-dt * 12)) : sc);
  if (!S.userData.did) { S.position.copy(c); S.quaternion.copy(_bodyQ[5]); S.userData.did = true; } const r = P.reloadT > 0 ? 9 : 26; S.position.lerp(c, 1 - Math.exp(-dt * r)); S.quaternion.slerp(_bodyQ[5], 1 - Math.exp(-dt * r));
}
buildShieldVM = function () {
  if (AFTER.shieldVM || !ASSETS.aft.shield || typeof vmScene === 'undefined') return; const m = ASSETS.aft.shield.clone(); fitObj(m, 0, .9); const g = new THREE.Group(), i = new THREE.Group(); i.add(m); i.position.set(.105, -.492, -.022); g.add(i); /* the group's origin is the middle of the arm strap */ g.visible = false; vmScene.add(g); AFTER.shieldVM = g; };

// ---------- hook-up ----------
{ const _vw = vmWeight; vmWeight = function (dt) { _vw(dt); if (VM && VM.visible) reloadTick(dt); };
  const _up = updatePlayer; updatePlayer = function (dt) { _up(dt); dt = Math.min(dt, .05); vmLight(dt); };
  const _sv = setViewWeapon; setViewWeapon = function (id) { _sv(id); RL.on = false; const A = VM.userData.arms; if (A && id && VMINFO.parts) later(.35, () => { if (VM.userData.arms === A) reloadGrips(id, A, VMINFO); }); };
  const _am = armsMelee; armsMelee = function (dt) { _am(dt); if (MELEE.move && MELEE.move.kick && ARMS.leg) { ARMS.leg.visible = false; const u = MELEE.t / MELEE.move.dur, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); legKick(u < .2 ? rlS(0, .2, u) : 1 - rlS(.68, 1, u), u < .6 ? rlS(.2, .42, u) : 1 - rlS(.6, .8, u), P.x + fx * 1.05, (P.y || 0) + 1.3, P.z + fz * 1.05); } };
  const _st = step; step = function (dt) { _st(dt); dt = Math.min(dt, .05); if (G && G.ui !== 'dlg') { shieldTick(dt); legsTick(dt); } }; }
