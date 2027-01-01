'use strict';
// ======================================================================
//  The packed downtown: about 2,000 cars and 2,500 pedestrians at full density (Video Settings → Downtown Crowds).
//  - Cars: lane-following traffic on every downtown road (two lanes each way), stopping at traffic lights that cycle
//    (with a green wave), queueing bumper to bumper, not blocking the box, braking for you, your car and people in
//    the road. They are drawn as instanced copies of the real car models, decimated (2.5k triangles near, fewer far).
//  - People: walk every sidewalk as impostors — sprites rendered at load time from the real 3D characters (8 view
//    angles × 6 walk frames), so thousands of them cost a single draw call.
//  - Anything within a few metres of you becomes a full car / full person (with the real model and all the usual
//    behaviour: carjacking, crashes, bullets, talking, panic, looting), and goes back into the crowd as you leave.
// ======================================================================
const AMB = { state: 0, t: 0, loops: [], cars: [], plook: [], peds: [], meshes: {}, chars: [], pool: {}, carProm: new Set(), pedProm: new Set(), released: [], lastShot: null, scale: 1 };
const AMB_MODELS = ['fairheaven', 'negotiator', 'riverside', 'kiri', 'taxi', 'shvan', 'lct95', 'cop'];
const AMB_TYPE = { fairheaven: 'sedan', negotiator: 'sedan', riverside: 'sedan', kiri: 'sedan', taxi: 'sedan', shvan: 'suv', lct95: 'van', cop: 'police' };
const AMB_WEIGHT = { fairheaven: 4, negotiator: 3, riverside: 3, kiri: 3, taxi: 2.5, shvan: 2.5, lct95: 1.2, cop: .3 };
const AMB_PAINT = [0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0x2e5d3b, 0x8a8d91, 0xe8e8e6, 0x111111, 0x5a2f6a, 0x3b4a5a, 0x7a1f1f, 0xc8c2b4, 0x264653];
const AMB_CYCLE = 39, AMB_CELL = { cols: 32, rows: 16, w: 64, h: 128, frames: 6, dirs: 8 };
const AMB_D = 'downtown';
/* the districts with crowds: downtown, and the Helix District's streets around the institute */
function ambSpecs() { return [
  { dk: 'downtown', xr: NEW_LINES, zr: NEW_LINES, a: DISTRICTS.downtown.x0 + 4, b: 902, cars: 2300, ease: .5 /* half as many as would fill the streets: busy, not clogged */, peds: 4300, blocks: blockCenters(DISTRICTS.downtown), sig: () => true, x0: 390, x1: 940, z0: 390, z1: 940 },
  { dk: 'lab', xr: ROADS, zr: ROADS, a: -322, b: 322, cars: 1900, peds: 3400, blocks: BLOCKS.flatMap(x => BLOCKS.map(z => [x, z])).filter(([x, z]) => !(x === 0 && z === 0)), sig: (x, z) => Math.abs(x) < 300 && Math.abs(z) < 300, lab: true, x0: -390, x1: 390, z0: -390, z1: 390 },
]; }
const _am4 = new THREE.Matrix4(), _afr = new THREE.Frustum(), _apm = new THREE.Matrix4(), _asp = new THREE.Sphere(), _ac = new THREE.Color();

// ---------------------------------------------------------------- setup
function ambWanted() { return !(typeof AFTER !== 'undefined' && AFTER.dead) && (VIDEO.crowd || 0) > 0 && typeof DISTRICTS !== 'undefined' && DISTRICTS[AMB_D]; }
function ambNear(px, pz, pad) { for (const D of AMB.specs || ambSpecs()) if (px > D.x0 - pad && px < D.x1 + pad && pz > D.z0 - pad && pz < D.z1 + pad) return true; return false; }
function ambNearD(D, px, pz, pad) { return px > D.x0 - pad && px < D.x1 + pad && pz > D.z0 - pad && pz < D.z1 + pad; }
// start loading the decimated cars and baking the crowd sprites the first time downtown comes into range
function ambEnsure() {
  if (AMB.state) return; AMB.state = 1;
  const gl = new THREE.GLTFLoader(); let left = AMB_MODELS.length * 2; AMB.lod = {};
  for (const n of AMB_MODELS) for (const l of ['l1', 'l2']) gl.load('assets/vehicles/lod/' + n + '_' + l + '.glb', g => { try { AMB.lod[n + '_' + l] = ambPrepCar(g.scene, n); } catch (e) { console.warn('amb lod', n, e); } if (--left === 0) ambBuild(); }, undefined, () => { if (--left === 0) ambBuild(); });
}
// one decimated car → { paint, rest } geometries in the game's car frame (front +z, on the ground, centred)
function ambPrepCar(root, name) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const base = new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const lists = { paint: [], rest: [] };
  root.traverse(o => { if (o.isMesh) lists[/paint/i.test(o.material.name) ? 'paint' : 'rest'].push([o.geometry, base.clone().multiply(o.matrixWorld)]); });
  const out = { len: size.x, wid: size.z };
  for (const k in lists) if (lists[k].length) out[k] = ambMerge(lists[k], k === 'rest');
  return out;
}
function ambMerge(list, colors) {
  const pos = [], nor = [], col = [];
  for (const [g0, m] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    const div = c && c.normalized ? (c.array instanceof Uint16Array ? 65535 : 255) : 1;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (colors) { if (c) for (const v of [c.getX(i), c.getY(i), c.getZ(i)]) col.push(Math.pow(v / div, 2.2)); else col.push(.5, .5, .5); } // Blender wrote texture bytes as-is: sRGB → linear
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor.length === pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function ambBuild() {
  const k = clamp(VIDEO.crowd || 0, 0, 1); AMB.scale = k; const SP = AMB.specs = ambSpecs();
  // ---- traffic loops: per road, an inner and an outer lane pair joined by U-turns at the ends
  const loops = AMB.loops = [];
  SP.forEach((D, di) => {
    const mk = (kind, c, j, o) => {
      const a = D.a, b = D.b, Ls = b - a, sg = kind === 'x' ? 1 : -1, arc = Math.PI * o;
      const L = { kind, c, j, o, a, b, Ls, sg, arc, len: 2 * Ls + 2 * arc, cars: [], stops: [], obs: [], D };
      const cross = kind === 'x' ? D.xr : D.zr;
      cross.forEach((q, i) => {
        if (!(kind === 'x' ? D.sig(q, c) : D.sig(c, q))) return; /* no signal at this junction */
        const I = kind === 'x' ? [i, j] : [j, i], off = typeof sigOff === 'function' ? (kind === 'x' ? sigOff(q, c) : sigOff(c, q)) : ((I[0] + I[1]) * 4.1) % AMB_CYCLE; /* the same clock as every other light */
        const id = di * 256 + I[0] * 16 + I[1];
        if (q - 11.5 > a + 2) L.stops.push({ s: q - 11.5 - a, off, axis: kind, id });
        if (q + 11.5 < b - 2) L.stops.push({ s: Ls + arc + (b - (q + 11.5)), off, axis: kind, id });
      });
      L.stops.sort((p, q) => p.s - q.s); loops.push(L);
    };
    D.zr.forEach((z, j) => { for (const o of [2.1, 5.7]) mk('x', z, j, o); });
    D.xr.forEach((x, j) => { for (const o of [2.1, 5.7]) mk('z', x, j, o); });
  });
  // ---- cars
  const lenOf = D => loops.filter(L => L.D === D).reduce((s, L) => s + L.len, 0), wsum = AMB_MODELS.reduce((s, n) => s + (AMB.lod[n + '_l1'] ? AMB_WEIGHT[n] : 0), 0);
  const pickModel = () => { let r = Math.random() * wsum; for (const n of AMB_MODELS) { if (!AMB.lod[n + '_l1']) continue; r -= AMB_WEIGHT[n]; if (r <= 0) return n; } return 'fairheaven'; };
  AMB.cars = []; const per = {};
  if (wsum > 0) for (const L of loops) {
    const n = Math.round(Math.min(Math.floor(L.len / 7.2), Math.round(L.D.cars * k * L.len / (L.D.lenSum || (L.D.lenSum = lenOf(L.D))))) * (L.D.ease || 1)), step = L.len / Math.max(1, n);
    for (let i = 0; i < n; i++) {
      const model = pickModel(), M = AMB.lod[model + '_l1'], hex = model === 'taxi' || model === 'cop' ? null : pick(AMB_PAINT);
      const car = { L, s: i * step, v: rand(4, 9), v0: rand(10.5, 13.5), len: M.len, wid: M.wid, model, hex, col: null, x: 0, z: 0, h: 0, V: null, crashed: false, dead: false };
      car.col = hex != null ? lin(hex).multiplyScalar(1.15) : model === 'cop' ? new THREE.Color(1, 1, 1) : ambTaxiColor(); per[model] = (per[model] || 0) + 1;
      let skip = false; for (const st of L.stops) { const d = ((st.s - car.s) % L.len + L.len) % L.len - car.len / 2; if (d > -car.len - .5 && d < 1) { skip = true; break; } if (d < 12) { car.v = 0; break; } } /* never spawn straddling a stop line; just behind one, start from rest */
      if (skip) continue;
      L.cars.push(car); AMB.cars.push(car);
    }
  }
  // ---- instanced meshes per model and detail level (paint is tinted per car)
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: .3, envMapIntensity: .8 });
  const restMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, envMapIntensity: .8 });
  AMB.group = new THREE.Group(); AMB.group.name = 'ambient'; scene.add(AMB.group); AMB.meshes = {};
  for (const n in per) for (const l of ['l1', 'l2']) {
    const M = AMB.lod[n + '_' + l] || AMB.lod[n + '_l1'], cap = per[n], entry = { n: 0, parts: [] };
    for (const part of ['paint', 'rest']) {
      if (!M[part]) continue; const im = new THREE.InstancedMesh(M[part], part === 'paint' ? paintMat : restMat, cap);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.receiveShadow = true;
      if (part === 'paint') im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      AMB.group.add(im); entry.parts.push(im);
    }
    AMB.meshes[n + '_' + l] = entry;
  }
  // headlights / tail lights at night, and a soft contact shadow under every car
  AMB.lights = ambLightsMesh(AMB.cars.length); AMB.group.add(AMB.lights);
  AMB.drv = ambDriverMesh(Math.min(AMB.cars.length, 900)); AMB.group.add(AMB.drv);
  AMB.pedTotal = SP.reduce((t, D) => t + Math.round(D.peds * k), 0);
  AMB.blobs = ambBlobMesh(AMB.cars.length + AMB.pedTotal); AMB.group.add(AMB.blobs);
  ambBuildSignals(SP);
  // ---- pedestrians on every block's sidewalk (four walking lines, two each way, clear of the lamp posts)
  AMB.plook = []; const ploops = [];
  for (const D of SP) { D.ploops = []; for (const [bx, bz] of D.blocks) for (const [e, dir] of [[33.75, 1], [34.2, -1], [34.8, 1], [35.45, 1], [35.9, -1], [36.3, -1]]) {
    const c = [[bx - e, bz - e], [bx + e, bz - e], [bx + e, bz + e], [bx - e, bz + e]]; const P_ = new Path(dir > 0 ? c : c.slice().reverse(), 1.2, true); P_.D = D; ploops.push(P_); D.ploops.push(P_);
  } }
  AMB.ploops = ploops;
  AMB.state = 2; ambBakeCrowd(() => {
    AMB.peds = [];
    for (const D of SP) for (let i = 0, np = Math.round(D.peds * k); i < np; i++) { const path = D.ploops[i % D.ploops.length]; const ok = AMB.okChars && AMB.okChars.length ? AMB.okChars : null; if (!ok) break; const ch = ok[Math.floor(Math.random() * ok.length)]; /* never a character whose sprites failed to bake (those were invisible people) */ AMB.peds.push({ path, s: rand(0, path.len), spd: rand(1.05, 1.55), ch, ph: Math.random(), panic: 0, x: 0, z: 0, h: 0, a: null, dead: false }); }
    AMB.state = 3;
  });
}
function ambTaxiColor() { const T = ASSETS.veh && ASSETS.veh.taxi, p = T && T.parts.find(q => q.paint); return p ? p.mat.color.clone() : lin(0xe0b020); }
function ambLightsMesh(cap) {
  // four small glowing quads: two headlights at the front, two tail lights at the back (unit car: 1 m wide, 1 m long)
  const pos = [], col = [], quad = (x, y, z, w, h, nz, c) => { const s = nz > 0 ? 1 : -1; const v = [[-w, -h], [w, -h], [w, h], [-w, -h], [w, h], [-w, h]]; for (const [a, b] of v) { pos.push(x + a * s, y + b, z); col.push(...c); } };
  for (const sx of [-.34, .34]) { quad(sx, .7, .52, .13, .07, 1, [7, 6.5, 5.2]); quad(sx, .82, -.52, .12, .06, -1, [3.5, .15, .1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: true }), cap); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m;
}
/* someone behind the wheel of every crowd car: head and shoulders (the real seated people take over right next to you) */
function ambDriverMesh(cap) {
  const parts = [], col = [], add = (g, c) => { g = g.toNonIndexed(); parts.push(g); for (let i = 0; i < g.attributes.position.count; i++) col.push(c[0], c[1], c[2]); };
  const torso = new THREE.CylinderGeometry(.17, .2, .5, 8); torso.translate(0, .95, 0); add(torso, [.12, .13, .16]);
  const neck = new THREE.CylinderGeometry(.05, .05, .1, 6); neck.translate(0, 1.23, 0); add(neck, [.55, .4, .32]);
  const head = new THREE.SphereGeometry(.105, 10, 8); head.scale(1, 1.15, 1.05); head.translate(0, 1.36, .01); add(head, [.55, .4, .32]);
  const hair = new THREE.SphereGeometry(.11, 10, 6, 0, Math.PI * 2, 0, Math.PI * .55); hair.translate(0, 1.38, -.01); add(hair, [.09, .07, .06]);
  const g = new THREE.BufferGeometry(); let n = 0; for (const p of parts) n += p.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); o += p.attributes.position.count; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), cap); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m;
}
function ambBlobMesh(cap) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cap);
  m.frustumCulled = false; m.count = 0; m.renderOrder = 1; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m;
}
// signal heads: a lamp facing each direction of travel on the two poles of every intersection
function ambBuildSignals(SP) {
  const g = new THREE.BoxGeometry(.2, .2, .06), list = [];
  SP.forEach((D, di) => { for (let i = 0; i < D.xr.length; i++) for (let j = 0; j < D.zr.length; j++) {
    const x = D.xr[i], z = D.zr[j], off = typeof sigOff === 'function' ? sigOff(x, z) : ((i + j) * 4.1) % AMB_CYCLE; if (!D.sig(x, z)) continue;
    for (const [sx, sz] of [[1, 1], [-1, -1]]) { const px = x + sx * 9.2, pz = z + sz * 9.2;
      if (D.lab) { /* the Helix District's lights hang off mast arms: light the lens of each head */
        for (const [hx, hz, ry, axis] of [[px - sx * 4.4, pz, sz > 0 ? 0 : Math.PI, 'z'], [px - sx * 6.2, pz, sz > 0 ? 0 : Math.PI, 'z'], [px, pz - sz * 4.4, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 'x']]) list.push({ x: hx + Math.sin(ry) * .2, y: 5.52, z: hz + Math.cos(ry) * .2, ry, axis, off });
        continue; }
      list.push({ x: px, y: 4.45, z: pz - sz * .2, ry: 0, axis: 'z', off }); // faces traffic on the north–south road
      list.push({ x: px - sx * .2, y: 4.45, z: pz, ry: Math.PI / 2, axis: 'x', off }); }
  } });
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ toneMapped: false }), list.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
  list.forEach((s, i) => { _am4.makeRotationY(s.ry).setPosition(s.x, s.y, s.z); m.setMatrixAt(i, _am4); }); AMB.signals = { m, list }; AMB.group.add(m);
}
// 0 green, 1 amber, 2 red for traffic moving along `axis` at an intersection with green-wave offset `off`
function ambLight(axis, off) {
  const t = ((typeof sigClock === 'function' ? sigClock() : AMB.t) + off) % AMB_CYCLE; /* one clock for every light in the city */
  if (axis === 'x') return t < 16 ? 0 : t < 18.5 ? 1 : 2;
  return t >= 19.5 && t < 35.5 ? 0 : t >= 35.5 && t < 38 ? 1 : 2;
}

// ---------------------------------------------------------------- crowd sprites
function ambCrowdChars() {
  const want = VIDEO.scanPeople !== false && ASSETS.people ? ['rp_eric', 'rp_nathan', 'rp_manuel', 'in3d_man', 'rp_carla', 'rp_sophia', 'rp_claudia', 'mx_valery', 'Male_Adult_05', 'Female_Adult_01']
    : ['Male_Adult_05', 'Male_Adult_08', 'Business_Male_02', 'Business_Male_04', 'Construction_Male_01', 'Female_Adult_01', 'Business_Female_01', 'Business_Female_02', 'Medical_Female_01', 'Chef_Female_01'];
  return want.filter(n => (ASSETS.people && ASSETS.people[n]) || (ASSETS.avatars && ASSETS.avatars[n])).slice(0, 10);
}
function ambBakeCrowd(done) {
  const C = AMB_CELL, chars = AMB.chars = ambCrowdChars(); AMB.okChars = []; if (!chars.length) { done(); return; }
  const rt = new THREE.WebGLRenderTarget(C.cols * C.w, C.rows * C.h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  rt.texture.encoding = THREE.sRGBEncoding;
  const S = new THREE.Scene(); S.add(new THREE.HemisphereLight(0xdfe6ee, 0x4a4540, 1.1)); const sun = new THREE.DirectionalLight(0xfff2e0, 1.7); sun.position.set(2, 4, 5); S.add(sun); S.environment = scene.environment || null;
  const cam = new THREE.OrthographicCamera(-.6, .6, 2.3, 0, .1, 30); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0); cam.position.y = 0; cam.updateProjectionMatrix();
  const tm = renderer.toneMapping, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), oldRT = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled;
  let ci = 0;
  const step = () => { // one character per frame, so the game never stalls for long
    if (ci >= chars.length) { AMB.atlas = rt.texture; ambCrowdMesh(); done(); return; }
    const name = chars[ci], fem = (typeof PEOPLE_FEM !== 'undefined' && PEOPLE_FEM.has(name)) || /Female/.test(name);
    let m = null; try { m = makeAvatar(name, LOOKS.civilian); } catch (e) { console.warn('crowd bake', name, e); }
    if (m && m.acts && m.acts.walk) {
      S.add(m.g); m.acts.walk.play(); const clip = m.acts.walk.getClip(), dur = clip.duration;
      renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; renderer.setClearColor(0x000000, 0);
      for (let f = 0; f < C.frames; f++) {
        m.mixer.setTime(dur * f / C.frames);
        for (let d = 0; d < C.dirs; d++) {
          m.g.rotation.y = -d / C.dirs * TAU; m.g.updateMatrixWorld(true);
          const cell = ci * C.dirs * C.frames + d * C.frames + f, col = cell % C.cols, row = Math.floor(cell / C.cols);
          rt.viewport.set(col * C.w, row * C.h, C.w, C.h); rt.scissor.set(col * C.w, row * C.h, C.w, C.h); rt.scissorTest = true;
          renderer.setRenderTarget(rt); renderer.clear(); renderer.render(S, cam);
        }
      }
      renderer.setRenderTarget(oldRT); renderer.toneMapping = tm; renderer.shadowMap.enabled = sh; renderer.setClearColor(cc, ca);
      S.remove(m.g); m.g.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose && o.skeleton.dispose(); });
      AMB.okChars.push(ci); /* this one baked: its sprites are real */
    } else console.warn('crowd bake: no walk for', name);
    AMB.fem = AMB.fem || []; AMB.fem[ci] = fem; ci++; setTimeout(step, 30);
  };
  step();
}
function ambCrowdMesh() {
  const C = AMB_CELL, cap = Math.max(1, AMB.pedTotal || Math.round(2520 * AMB.scale));
  const base = new THREE.PlaneGeometry(1.2, 2.3); base.translate(0, 1.15, 0);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), iDat = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
  iPos.setUsage(THREE.DynamicDrawUsage); iDat.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', iPos); g.setAttribute('iDat', iDat); g.instanceCount = 0;
  const mat = new THREE.MeshBasicMaterial({ map: AMB.atlas, alphaTest: .5, fog: true });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 iPos;\nattribute vec4 iDat;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `
        vec2 toC = cameraPosition.xz - iPos.xz; float tl = length(toC); toC = tl > 1e-4 ? toC / tl : vec2(0.0, 1.0);
        float rel = atan(toC.x, toC.y) - iPos.w; float dIdx = mod(floor(rel / 6.2831853 * ${C.dirs}.0 + 0.5), ${C.dirs}.0);
        float cell = iDat.x * ${C.dirs * C.frames}.0 + dIdx * ${C.frames}.0 + iDat.y;
        float col = mod(cell, ${C.cols}.0), row = floor(cell / ${C.cols}.0);
        vUv = vec2((col + uv.x) / ${C.cols}.0, (row + uv.y) / ${C.rows}.0);
        vec3 bbW = iPos.xyz + vec3(toC.y, 0.0, -toC.x) * position.x * iDat.z + vec3(0.0, position.y * iDat.z, 0.0);`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(bbW, 1.0);\ngl_Position = projectionMatrix * mvPosition;');
  };
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; AMB.crowd = { mesh, iPos, iDat, mat }; AMB.group.add(mesh);
}

// ---------------------------------------------------------------- simulation
/* a district that stood still (out of range, indoors, a cutscene) while the city's one signal clock ran on:
   anyone now too close to a red to stop just waits at the line instead of sailing through it */
function ambSettle(L) { for (const c of L.cars) for (const st of L.stops) { const d = ((st.s - c.s) % L.len + L.len) % L.len - c.len / 2; if (d > 55 || d < -.2) continue; if (ambLight(st.axis, st.off) !== 0 && d < c.v * c.v / 16 + 1) c.v = 0; break; } }
function ambientTick(dt) {
  if (!ambWanted() || !G || typeof P === 'undefined') { if (AMB.group) AMB.group.visible = false; return; }
  const px = P.inCar && PCAR ? PCAR.x : P.x, pz = P.inCar && PCAR ? PCAR.z : P.z, R = VIDEO.render * CHUNK;
  const hidden = (typeof INTERIOR !== 'undefined' && INTERIOR.on) || (typeof CUT !== 'undefined' && CUT.on);
  if (!ambNear(px, pz, R + 40) || hidden) { if (AMB.group) AMB.group.visible = false; if (AMB.state >= 3 && !hidden) ambDemoteAll(); return; }
  ambEnsure(); if (AMB.state < 3) return;
  if (Math.abs(AMB.scale - clamp(VIDEO.crowd, 0, 1)) > .01) { ambRebuild(); return; }
  AMB.group.visible = true; AMB.t += dt;
  ambObstacles(px, pz);
  for (const D of AMB.specs) D.near = ambNearD(D, px, pz, R + 60); /* a district out of range stands still */
  ambOccupancy(); for (const L of AMB.loops) if (L.D.near) { if (L.tT != null && G.time - L.tT > .5) ambSettle(L); L.tT = G.time; ambLoopTick(L, dt); }
  ambGridBuild(px, pz); ambHorns(dt); ambCityHorns(dt, px, pz);
  ambPedTick(dt);
  AMB.promoT = (AMB.promoT || 0) - dt; if (AMB.promoT <= 0) { AMB.promoT = .25; ambPromote(px, pz); }
  ambDrivePromoted(dt);
  ambDraw(px, pz, R);
}
function ambRebuild() {
  ambDemoteAll(); if (AMB.group) { scene.remove(AMB.group); AMB.group.traverse(o => { if (o.geometry && o.isInstancedMesh) o.dispose && o.dispose(); }); }
  AMB.state = 1; AMB.crowd = null; ambBuild();
}
// things in the road that cars must stop for: you, your car, other real vehicles, people crossing
function ambObstacles(px, pz) {
  for (const L of AMB.loops) L.obs.length = 0;
  const add = (x, z, r) => {
    for (const L of AMB.loops) {
      const al = L.kind === 'x' ? x : z, pe = L.kind === 'x' ? z : x; if (Math.abs(pe - L.c) > L.o + 1.4 + r || al < L.a - 4 || al > L.b + 4) continue;
      const fwd = L.c + L.sg * L.o; // the forward lane's centre line
      if (Math.abs(pe - fwd) < 1.4 + r) L.obs.push({ s: al - L.a, r }); else if (Math.abs(pe - (L.c - L.sg * L.o)) < 1.4 + r) L.obs.push({ s: L.Ls + L.arc + (L.b - al), r });
    }
  };
  if (!P.inCar && P.alive) add(P.x, P.z, .4);
  AMB.youBlock = { x: P.inCar && PCAR ? PCAR.x : P.x, z: P.inCar && PCAR ? PCAR.z : P.z };
  for (const V of VEH) { if (V.amb || V.gone || !V.g.visible) continue; if (Math.abs(V.x - px) > 120 || Math.abs(V.z - pz) > 120) continue; add(V.x, V.z, (V.l || 4.6) / 2); }
  for (const a of ACTORS) { if (!a.alive && !a.downed && a.gone) continue; if (a.gone || Math.abs(a.x - px) > 70 || Math.abs(a.z - pz) > 70) continue; add(a.x, a.z, .35); }
}
function ambCrash(c) { /* a bang where it happened, if you're near enough to hear it */
  const d = Math.hypot((c.x || 0) - P.x, (c.z || 0) - P.z); if (d > 140) return;
  const v = clamp(.35 * (1 - d / 140), .03, .35); if (!(typeof sfx === 'function' && sfx('crash', c.x || 0, c.z || 0, v * 2.6, 140))) { AU.tone(55, .5, 'square', v); AU.tone(140, .25, 'sawtooth', v * .6, .03); }
}
function ambLoopTick(L, dt) {
  const n = L.cars.length; if (!n) return;
  for (let i = 0; i < n; i++) {
    const c = L.cars[i], ld = L.cars[(i + 1) % n];
    let gap = n > 1 ? ((ld.s - c.s) % L.len + L.len) % L.len - (ld.len + c.len) / 2 : 1e9;
    const pan = typeof AFTER !== 'undefined' && AFTER.panic; /* after the bomb: everyone floors it, no lights, no gaps — and they crash */
    let vt = c.crashed ? 0 : c.v0 * (pan ? 2.4 : 1);
    if (!pan) vt = Math.min(vt, Math.max(0, (gap - 2.2) / 1.15));
    else if (!c.crashed && n > 1 && gap < .8 && c.v > ld.v + 3.5) { c.crashed = true; ld.crashed = true; c.v = 0; ld.v = 0; ambCrash(c); continue; }
    if (pan) { for (const st of L.stops) { const d = ((st.s - c.s) % L.len + L.len) % L.len - c.len / 2; if (d > -.5 && d < 1.5 && c.v > 7 && (AMB.occ[st.id] & (st.axis === 'x' ? 2 : 1)) && Math.random() < .3) { c.crashed = true; c.v = 0; ambCrash(c); } } }
    // traffic lights (and don't enter the junction unless there's room on the far side)
    if (!pan) for (const st of L.stops) {
      const d = ((st.s - c.s) % L.len + L.len) % L.len - c.len / 2; if (d > 55 || d < -.5) continue;
      const lt = ambLight(st.axis, st.off), canStop = d > c.v * c.v / 16 + .3 || (c.v < 4 && d > .1), /* a car creeping in a queue can always stop */ cross = AMB.occ[st.id] & (st.axis === 'x' ? 2 : 1);
      // stop for red (or amber if there's room), for cross traffic still in the junction, and if the queue beyond won't let us clear it
      if (lt === 2 && d > -.2 || lt === 1 && canStop || (cross && d > -.2) || (d < 14 && ld.v < 2.5 && gap < d + 24 + c.len && canStop)) vt = Math.min(vt, Math.max(0, (d - .4) / 1.1));
      break;
    }
    for (const ob of L.obs) { const d = ((ob.s - c.s) % L.len + L.len) % L.len - c.len / 2 - ob.r; if (d < 45) vt = Math.min(vt, Math.max(0, (d - 1.6) / 1.0)); }
    const sl = c.s % L.len; if ((sl > L.Ls && sl < L.Ls + L.arc) || sl > 2 * L.Ls + L.arc) vt = Math.min(vt, 4); // U-turn
    if (c.crashed) { c.v = 0; continue; }
    c.v += clamp(vt - c.v, -9 * dt, (pan ? 5 : 2.6) * dt); if (c.v < 0) c.v = 0;
    let mv = c.v * dt; if (n > 1 && mv > gap - .3) { mv = Math.max(0, gap - .3); c.v = Math.min(c.v, mv / Math.max(dt, 1e-3)); }
    c.s = (c.s + mv) % L.len;
  }
}
// which junctions have a car inside them, and moving along which axis (1 = x, 2 = z)
function ambOccupancy() {
  const occ = AMB.occ || (AMB.occ = new Uint8Array(1024)); occ.fill(0);
  for (const L of AMB.loops) { if (!L.D.near) continue; const bit = L.kind === 'x' ? 1 : 2; for (const c of L.cars) for (const st of L.stops) { const d = ((c.s - st.s) % L.len + L.len) % L.len; if (d < 23 + c.len / 2 || d > L.len - c.len / 2) occ[st.id] |= bit; } }
}
function ambPos(L, s, o) {
  s = (s % L.len + L.len) % L.len; let al, pe, da, dp;
  if (s < L.Ls) { al = L.a + s; pe = L.c + L.sg * L.o; da = 1; dp = 0; }
  else if (s < L.Ls + L.arc) { const f = (s - L.Ls) / L.o; al = L.b + L.o * Math.sin(f); pe = L.c + L.sg * L.o * Math.cos(f); da = Math.cos(f); dp = -L.sg * Math.sin(f); }
  else if (s < 2 * L.Ls + L.arc) { const t = s - L.Ls - L.arc; al = L.b - t; pe = L.c - L.sg * L.o; da = -1; dp = 0; }
  else { const f = (s - 2 * L.Ls - L.arc) / L.o; al = L.a - L.o * Math.sin(f); pe = L.c - L.sg * L.o * Math.cos(f); da = -Math.cos(f); dp = L.sg * Math.sin(f); }
  if (L.kind === 'x') { o.x = al; o.z = pe; o.h = Math.atan2(da, dp); } else { o.x = pe; o.z = al; o.h = Math.atan2(dp, da); }
  return o;
}
function ambPedTick(dt) {
  const ls = G.lastShot; if (ls && ls !== AMB.lastShot && G.time - ls[2] < 1) { AMB.lastShot = ls; for (const p of AMB.peds) if (!p.a && Math.abs(p.x - ls[0]) < 130 && Math.abs(p.z - ls[1]) < 130) p.panic = rand(7, 11) + Math.hypot(p.x - ls[0], p.z - ls[1]) / 40; }
  for (const p of AMB.peds) {
    if (p.dead || p.a || !p.path.D.near) continue;
    if (p.panic > 0) p.panic -= dt; const sp = p.panic > 0 ? 4.3 : p.spd;
    p.s += sp * dt; p.ph = (p.ph + dt * sp / (p.panic > 0 ? 2.4 : 1.4)) % 1;
    p.path.atTo(p.s, p); /* no allocation */
  }
}

// ---------------------------------------------------------------- near you: the real thing
function ambPromote(px, pz) {
  // cars
  const Rc = P.inCar ? 34 : 24, Kc = Math.max(6, Math.round(14 * Math.min(1, AMB.scale * 1.5))), want = [];
  for (const c of AMB.cars) { if (c.dead) continue; const d = Math.abs(c.x - px) + Math.abs(c.z - pz); if (d < Rc * 1.3) want.push([d, c]); }
  want.sort((a, b) => a[0] - b[0]); const keep = new Set(want.slice(0, Kc).map(w => w[1]));
  for (const c of [...AMB.carProm]) if (!keep.has(c) && !c.crashed) ambDemoteCar(c);
  let made = 0; for (const c of keep) if (!c.V && made < 2) { ambPromoteCar(c); made++; }
  // crashed cars get towed once you're well away
  for (const c of [...AMB.carProm]) if (c.crashed && Math.abs(c.x - px) + Math.abs(c.z - pz) > 110) { ambDemoteCar(c); ambRemoveCar(c); }
  // people
  if (!AMB.peds.length) return;
  const Rp = 13, Kp = Math.max(6, Math.round(16 * Math.min(1, AMB.scale * 1.5))), pw = [];
  for (const p of AMB.peds) { if (p.dead) continue; const d = Math.abs(p.x - P.x) + Math.abs(p.z - P.z); if (d < Rp * 1.3) pw.push([d, p]); }
  pw.sort((a, b) => a[0] - b[0]); const pk = new Set(pw.slice(0, Kp).map(w => w[1]));
  for (const p of [...AMB.pedProm]) if (!pk.has(p)) ambDemotePed(p);
  let mp = 0; for (const p of pk) if (!p.a && mp < 2) { if (ambPromotePed(p)) mp++; }
  // people who got involved (shot, scared, taken hostage…) stay real; tidy them up once they're far behind you
  for (let i = AMB.released.length - 1; i >= 0; i--) { const a = AMB.released[i]; if (a.gone || Math.abs(a.x - px) + Math.abs(a.z - pz) > 260) { if (!a.gone) removeActor(a); AMB.released.splice(i, 1); } }
}
function ambPromoteCar(c) {
  if (typeof pickVehicleModel === 'function') pickVehicleModel.force = (AMB_TYPE[c.model] === 'sedan' || AMB_TYPE[c.model] === 'suv') && c.model !== 'taxi' && Math.random() < .4 ? null : c.model; /* some nearby traffic becomes the newer cars */
  const V = makeVehicle(AMB_TYPE[c.model] || 'sedan', c.hex != null ? c.hex : undefined); pickVehicleModel.force = null;
  if (c.model === 'cop') { V.patrol = true; V.lightsOn = false; }
  V.amb = c; V.traffic = true; V.cur = c.v; V.v = c.v; V.x = c.x; V.z = c.z; V.h = c.h; placeVehicle(V); VEH.push(V); c.V = V; AMB.carProm.add(c);
}
function ambDisposeV(V) { scene.remove(V.g); V.g.traverse(o => { if (o.userData && o.userData.dg && o.geometry) o.geometry.dispose(); }); V.gone = true; const i = VEH.indexOf(V); if (i >= 0) VEH.splice(i, 1); V.g.traverse(o => { if (o.material && o.material.userData && o.material.userData.cloned) o.material.dispose(); }); }
function ambDemoteCar(c) { const V = c.V; AMB.carProm.delete(c); c.V = null; if (V && V !== PCAR && !V.owned) ambDisposeV(V); }
function ambRemoveCar(c) { c.dead = true; const L = c.L, i = L.cars.indexOf(c); if (i >= 0) L.cars.splice(i, 1); }
function ambDrivePromoted(dt) {
  for (const c of [...AMB.carProm]) {
    const V = c.V; if (!V) { AMB.carProm.delete(c); continue; }
    if (V.owned || V.player || V.gone || V === PCAR) { AMB.carProm.delete(c); c.V = null; V.amb = null; ambRemoveCar(c); continue; } // carjacked: it's yours now
    if ((V.dmg || 0) > .5 && !c.crashed) { c.crashed = true; c.v = 0; } // hit → it stops where it is (and traffic backs up behind it)
    V.x = c.x; V.z = c.z; V.h = c.h; V.v = c.v; V.cur = c.v; placeVehicle(V); spinWheels(V, dt);
  }
}
function ambPromotePed(p) {
  const name = AMB.chars[p.ch]; if (!name) return false;
  const pool = AMB.pool[name] || (AMB.pool[name] = []);
  let a = pool.pop();
  if (!a) { a = spawnActor({ look: 'civilian', name: 'Pedestrian', team: 'civ', role: 'ped', x: p.x, z: p.z, h: p.h, hp: 60, speed: 1.3, app: { avatar: name, fem: !!(AMB.fem && AMB.fem[p.ch]) } }); }
  else { a.gone = false; a.alive = true; scene.add(a.m.g); ACTORS.push(a); }
  a.ambP = p; a.path2 = p.path; a.ps = p.s; a.pspd = p.spd; a.panic = Math.max(0, p.panic); a.x = p.x; a.z = p.z; a.h = p.h; a.m.g.position.set(a.x, 0, a.z); a.m.g.visible = true; a.culled = false;
  a.ambHp = a.hp; p.a = a; AMB.pedProm.add(p); return true;
}
// back into the crowd — unless something happened to them, in which case they stay a real person
function ambDemotePed(p) {
  const a = p.a; AMB.pedProm.delete(p); p.a = null; if (!a) return;
  const involved = !a.alive || a.gone || a.downed || a.fleeing || a.hostage || a.hp < (a.ambHp || a.hp) || a.role !== 'ped' || a.searched || a.looted;
  if (involved) { p.dead = true; a.ambP = null; AMB.released.push(a); return; }
  p.s = a.ps; p.panic = a.panic || 0; a.ambP = null; a.gone = true; scene.remove(a.m.g); const i = ACTORS.indexOf(a); if (i >= 0) ACTORS.splice(i, 1);
  (AMB.pool[AMB.chars[p.ch]] = AMB.pool[AMB.chars[p.ch]] || []).push(a);
}
function ambDemoteAll() { for (const c of [...AMB.carProm]) ambDemoteCar(c); for (const p of [...AMB.pedProm]) ambDemotePed(p); }

// ---------------------------------------------------------------- drawing
// _am4 = rotation about y by h, scaled sx (across) / sz (along), at x,y,z
function ambRS(h, sx, sz, x, y, z) { const e = _am4.elements, co = Math.cos(h), si = Math.sin(h); e[0] = co * sx; e[1] = 0; e[2] = -si * sx; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = si * sz; e[9] = 0; e[10] = co * sz; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1; }
function ambDraw(px, pz, R) {
  camera.updateMatrixWorld(); _apm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _afr.setFromProjectionMatrix(_apm);
  const cx = camera.position.x, cz = camera.position.z, near = VIDEO.carDetail || 120, night = typeof dayK === 'function' ? 1 - dayK() : 0;
  for (const k in AMB.meshes) AMB.meshes[k].n = 0;
  let nl = 0, nb = 0, nd = 0; const L_ = AMB.lights, B_ = AMB.blobs, Dm = AMB.drv, Rcar = Math.min(R, QUALITY.tier === 'low' ? 220 : 340); /* beyond this the fog has them anyway */
  for (const c of AMB.cars) {
    if (c.dead || !c.L.D.near) continue; ambPos(c.L, c.s, c); if (c.V) continue;
    const dx = c.x - cx, dz = c.z - cz, d = Math.sqrt(dx * dx + dz * dz); if (d > Rcar) continue;
    _asp.center.set(c.x, 1, c.z); _asp.radius = 3.2; if (!_afr.intersectsSphere(_asp)) continue;
    const E = AMB.meshes[c.model + (d < near ? '_l1' : '_l2')]; if (!E) continue;
    ambRS(c.h, 1, 1, c.x, 0, c.z);
    for (const im of E.parts) { im.setMatrixAt(E.n, _am4); if (im.instanceColor) { const a = im.instanceColor.array; a[E.n * 3] = c.col.r; a[E.n * 3 + 1] = c.col.g; a[E.n * 3 + 2] = c.col.b; } }
    E.n++;
    if (night > .35 && d < R * .8) { ambRS(c.h, c.wid, c.len, c.x, 0, c.z); L_.setMatrixAt(nl++, _am4); }
    if (d < 90 && nd < Dm.instanceMatrix.count) { const sh = AMB_TYPE[c.model] === 'van' ? .22 : AMB_TYPE[c.model] === 'suv' ? .02 : -.3, sx = c.wid * .22, sz = c.len * .04, cs = Math.cos(c.h), sn = Math.sin(c.h); ambRS(c.h, 1, 1, c.x + cs * sx + sn * sz, sh, c.z - sn * sx + cs * sz); Dm.setMatrixAt(nd++, _am4); } /* the driver's seat: front left */
    if (d < 90 && nb < B_.instanceMatrix.count) { ambRS(c.h, c.wid * 1.5, c.len * 1.25, c.x, -.02, c.z); B_.setMatrixAt(nb++, _am4); }
  }
  for (const k in AMB.meshes) { const E = AMB.meshes[k]; for (const im of E.parts) { im.count = E.n; im.visible = E.n > 0; instUpload(im.instanceMatrix, E.n); if (im.instanceColor) instUpload(im.instanceColor, E.n); } }
  L_.count = nl; instUpload(L_.instanceMatrix, nl); L_.visible = nl > 0; if (Dm) { Dm.count = nd; Dm.visible = nd > 0; instUpload(Dm.instanceMatrix, nd); }
  // signals
  const S = AMB.signals; if (S && (AMB.sigT = (AMB.sigT || 0) - 1) <= 0) { AMB.sigT = 6; const a = S.m.instanceColor.array; S.list.forEach((s, i) => { const l = ambLight(s.axis, s.off), c = l === 0 ? [.1, 2.6, .5] : l === 1 ? [3, 1.6, .1] : [3, .15, .1]; a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }); S.m.instanceColor.needsUpdate = true; }
  // the crowd
  const Cr = AMB.crowd; if (Cr) {
    const pa = Cr.iPos.array, da = Cr.iDat.array, F = AMB_CELL.frames; let n = 0; const Rp = Math.min(R, 260);
    for (const p of AMB.peds) {
      if (p.dead || p.a || !p.path.D.near) continue; const dx = p.x - cx, dz = p.z - cz; if (dx * dx + dz * dz > Rp * Rp) continue;
      _asp.center.set(p.x, 1, p.z); _asp.radius = 1.3; if (!_afr.intersectsSphere(_asp)) continue;
      pa[n * 4] = p.x; pa[n * 4 + 1] = 0; pa[n * 4 + 2] = p.z; pa[n * 4 + 3] = p.h; da[n * 4] = p.ch; da[n * 4 + 1] = Math.floor(p.ph * F) % F; da[n * 4 + 2] = 1; da[n * 4 + 3] = 0; n++;
      if (nb < B_.instanceMatrix.count && dx * dx + dz * dz < 50 * 50) { ambRS(0, .9, .9, p.x, .03, p.z); B_.setMatrixAt(nb++, _am4); }
    }
    Cr.mesh.geometry.instanceCount = n; Cr.mesh.visible = n > 0; instUpload(Cr.iPos, n); instUpload(Cr.iDat, n);
    // the sprites were lit for daytime: follow the real light
    const b = typeof SUN !== 'undefined' && SUN && typeof HEMI !== 'undefined' && HEMI ? clamp(HEMI.intensity * 1.25 + SUN.intensity * .22, .14, 1.15) : 1; Cr.mat.color.setScalar(b);
  }
  B_.count = Math.min(nb, B_.instanceMatrix.count); B_.visible = B_.count > 0; instUpload(B_.instanceMatrix, B_.count);
}

/* a coarse grid of the crowd cars near you, rebuilt each frame, so full cars can brake for them cheaply */
const _ambGrid = new Map(), _ambNear = [];
function ambGridBuild(px, pz) { _ambGrid.clear(); for (const c of AMB.cars) { if (c.dead || c.V || !c.L.D.near) continue; if (Math.abs(c.x - px) > 300 || Math.abs(c.z - pz) > 300) continue; ambPos(c.L, c.s, c); const k = (Math.floor(c.x / 16) * 4096) + Math.floor(c.z / 16); let a = _ambGrid.get(k); if (!a) _ambGrid.set(k, a = []); a.push(c); } }
function ambCarsNear(x, z) { _ambNear.length = 0; if (!_ambGrid.size) return _ambNear; const ix = Math.floor(x / 16), iz = Math.floor(z / 16); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = _ambGrid.get((ix + a) * 4096 + iz + b); if (L) for (const c of L) _ambNear.push(c); } return _ambNear; }

/* crowd cars stopped behind you lean on the horn */
function ambHorns(dt) { const B = AMB.youBlock; if (!B) return; for (const c of ambCarsNear(B.x, B.z)) { const dx = B.x - c.x, dz = B.z - c.z, d = Math.hypot(dx, dz); if (d > 12 || c.v > .8 || c.crashed) { c.hornT = 0; continue; }
  const ahead = (dx * Math.sin(c.h) + dz * Math.cos(c.h)) / (d || 1); if (ahead < .8) { c.hornT = 0; continue; } c.hornT = (c.hornT || 0) + dt; if (c.hornT > 2 && !(c.hornCd > G.time)) { c.hornCd = G.time + rand(2.5, 5.5); carHorn(c.x, c.z, c.hornT > 6 ? rand(.9, 1.5) : rand(.2, .45)); } } }

/* the sound of a busy city: horns from the queues at the lights, double beeps, someone leaning on it,
   a truck's air horn, a delivery truck backing up. Busier where there are more cars around you. */
function ambCityHorns(dt, px, pz) {
  if ((AMB.hornT = (AMB.hornT || 0) - dt) > 0 || !AU.ctx) return;
  const d = typeof districtAt === 'function' ? districtAt(px, pz) : null, busy = d === 'downtown' ? 1 : d === 'lab' ? .7 : .35;
  const cand = []; for (const L of AMB.loops) { if (!L.D.near) continue; for (let i = 0; i < L.cars.length; i += 3) { const c = L.cars[i], e = Math.hypot(c.x - px, c.z - pz); if (e > 18 && e < 130 && !c.crashed) cand.push(c); } }
  AMB.hornT = (rand(1.2, 4.5) / busy) * (cand.length > 60 ? 1 : 1.8); if (!cand.length) return;
  const stopped = cand.filter(c => c.v < 1), c = stopped.length && Math.random() < .7 ? pick(stopped) : pick(cand), r = Math.random();
  if (r < .38) carHorn(c.x, c.z, rand(.12, .25), rand(.95, 1.12));                                  /* a quick tap */
  else if (r < .63) { const p = rand(.95, 1.12); carHorn(c.x, c.z, .13, p); setTimeout(() => carHorn(c.x, c.z, .16, p), 210); } /* beep-beep */
  else if (r < .78) carHorn(c.x, c.z, rand(.9, 2.2), rand(.9, 1.05));                             /* leaning on it */
  else if (r < .85) { const p = rand(.95, 1.1); for (let i = 0; i < 4; i++) setTimeout(() => carHorn(c.x, c.z, .1, p), i * 170); } /* honk-honk-honk-honk */
  else if (r < .93) carHorn(c.x, c.z, rand(.8, 1.4), .55, 1.3);                                    /* a truck's air horn */
  else if (typeof reverseBeep === 'function') reverseBeep(c.x, c.z, 4 + Math.floor(Math.random() * 4)); /* backing up */
  if (stopped.length > 8 && Math.random() < .35) { const c2 = pick(stopped); setTimeout(() => carHorn(c2.x, c2.z, rand(.15, .5), rand(.95, 1.1)), rand(300, 900)); } /* someone answers */
}
