'use strict';
// ======================================================================
//  Life in the city:
//  - a 10-minute day (5 min day, 5 min night), clouds and rain, wet streets, street lights at night
//  - people indoors walk real routes (a navigation grid built from the walls and doors of each floor),
//    go about routines, flee to real exits and scream when shots go off
//  - hostages, searching bodies, a first-person search animation
//  - wounded people limp, hunch over, crawl away
//  - break-ins are only reported by witnesses or building CCTV; police come from Precinct 1 into the building
//  - a much larger pool of things to say
// ======================================================================

// ---------------------------------------------------------------- time of day & weather
const SKY = { h: 9, cloud: .1, rain: 0, tc: .1, tr: 0, next: 3, flash: 0, rainObj: null, stars: null, envT: 0, mats: [], wet: null, snd: null };
function todStr(h) { h = h == null ? SKY.h : h; const H = Math.floor(h), M = Math.floor((h - H) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; }
function dayK() { const el = Math.sin((SKY.h - 6) / 12 * Math.PI); return clamp((el + .08) / .3, 0, 1); }
const _skyC = new THREE.Color(), _c1 = new THREE.Color(), _c2 = new THREE.Color();
function skyTick(dt) {
  if (SKY.after) { SKY.h = 22.4; SKY.tc = 1; SKY.tr = .85; SKY.next = 99; } /* the dead city: always night, always raining */
  else SKY.h = (SKY.h + dt * 24 / 600) % 24; // a 10-minute day: 5 minutes of daylight (06–18), 5 of night
  SKY.next -= dt / 60;
  if (SKY.next <= 0) { SKY.next = rand(2, 5); const r = Math.random(); SKY.tc = r < .5 ? rand(0, .25) : r < .8 ? rand(.45, .8) : 1; SKY.tr = SKY.tc > .95 ? rand(.45, 1) : 0; }
  SKY.cloud += clamp(SKY.tc - SKY.cloud, -dt * .012, dt * .012); SKY.rain += clamp(SKY.tr - SKY.rain, -dt * .025, dt * .025);
  applySky(dt); rainTick(dt);
  SKY.hudT = (SKY.hudT || 0) - dt; if (SKY.hudT <= 0) { SKY.hudT = 1; let el = $('clock'); if (!el && $('hud')) { el = document.createElement('div'); el.id = 'clock'; $('hud').appendChild(el); } if (el) el.textContent = `${todStr()} · ${SKY.rain > .3 ? 'Rain' : SKY.cloud > .6 ? 'Overcast' : SKY.cloud > .3 ? 'Cloudy' : dayK() > .5 ? 'Clear' : 'Clear night'}`; }
}
function applySky(dt) {
  if (!SUN || !HEMI) return;
  const el = Math.sin((SKY.h - 6) / 12 * Math.PI), k = dayK(), cl = SKY.cloud, wet = SKY.rain, inside = typeof INTERIOR !== 'undefined' && INTERIOR.on;
  // sun by day, a dim blue moon by night
  const az = SKY.h / 24 * TAU, up = Math.max(.18, Math.abs(el));
  SKY.sunDir = [Math.cos(az) * 200 * (el >= 0 ? 1 : -1), up * 230, Math.sin(az) * 120 + 60];
  const low = clamp(1 - el / .35, 0, 1) * k;
  SUN.intensity = el > 0 ? 2.4 * Math.pow(k, .7) * (1 - .78 * cl) : .22 * (1 - .6 * cl);
  SUN.color.copy(_c1.setRGB(1, .94, .85)).lerp(_c2.setRGB(1, .62, .38), low * .8); if (el <= 0) SUN.color.setRGB(.55, .65, .9);
  HEMI.intensity = (lerp(.09, .5, k) * (1 - .25 * cl) + SKY.flash * 2) * (inside ? .8 : 1);
  HEMI.color.setRGB(lerp(.18, .84, k), lerp(.24, .9, k), lerp(.4, .96, k));
  // sky dome, background and fog colours
  _skyC.setRGB(lerp(.075, 1, k), lerp(.07, 1, k), lerp(.075, 1, k)); /* the photo sky is already blue: a blue night tint made it neon */ _skyC.lerp(_c1.setRGB(1, .7, .5), low * .45); const g = 1 - cl * .45; _skyC.multiplyScalar(g).lerp(_c1.setRGB(.5, .52, .55).multiplyScalar(lerp(.12, 1, k)), cl * .55);
  if (buildWorld.sky) buildWorld.sky.material.color.copy(_skyC).multiplyScalar(1 + SKY.flash * 3);
  const fogC = _c2.setRGB(lerp(.04, .77, k), lerp(.05, .82, k), lerp(.08, .86, k)).lerp(_c1.setRGB(.55, .57, .6).multiplyScalar(lerp(.15, 1, k)), cl * .6);
  if (scene.fog) { scene.fog.color.copy(fogC); if (SKY.fog0 != null && scene.fog.density != null) scene.fog.density = SKY.fog0 * (1 + cl * .6 + wet * 1.3 + (1 - k) * .25); }
  if (scene.background && scene.background.isColor) scene.background.copy(fogC);
  if (SKY.stars) SKY.stars.material.opacity = (1 - k) * (1 - cl) * .9;
  if (SKY.over) { SKY.over.material.opacity = Math.pow(Math.max(0, cl - .2) / .8, 1.3) * .93; SKY.over.material.color.copy(fogC).multiplyScalar(1 + SKY.flash * 2); SKY.over.visible = !inside && SKY.over.material.opacity > .01; if (camera) SKY.over.position.copy(camera.position); }
  if (renderer && SKY.exp0 != null) renderer.toneMappingExposure = SKY.exp0 * (1 + (1 - k) * .45);
  if (SKY.flash > 0) SKY.flash = Math.max(0, SKY.flash - dt * 6);
  // image-based light follows the daylight; lamps, headlights and windows glow at night
  SKY.envT -= dt; if (SKY.envT <= 0 && (Math.abs(k - (SKY.envK || -1)) > .03 || Math.abs(cl - (SKY.envC || -1)) > .05)) { SKY.envT = 4; SKY.envK = k; SKY.envC = cl; const seen = new Set(); scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m && m.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); if (m.userData.env0 == null) m.userData.env0 = m.envMapIntensity; m.envMapIntensity = m.userData.env0 * (m.envMap && typeof PROBE !== 'undefined' && m.envMap === PROBE.tex ? 1 : (.1 + .9 * k) * (1 - .3 * cl)); /* the live probe is already as dark as the street */ } }); }
  const night = 1 - k;
  if (MAT.lamp) { if (!MAT.lamp.userData.c0) MAT.lamp.userData.c0 = MAT.lamp.color.clone(); MAT.lamp.color.copy(MAT.lamp.userData.c0).multiplyScalar(SKY.after ? .25 : .5 + night * 2.2); } /* the power is out after the bomb */
  if (KM.emit) KM.emit.color.setScalar(3 + night * 6);
  // wet streets
  if (!SKY.wet) SKY.wet = ['road', 'asphalt', 'sidewalk', 'lot', 'inter'].filter(n => MAT[n]).map(n => [MAT[n], MAT[n].roughness, MAT[n].color.clone()]);
  { const dw = Math.max(wet, typeof PUD !== 'undefined' ? PUD.lvl * .7 : 0); for (const [m, r0, c0] of SKY.wet) { m.roughness = lerp(r0, .5, dw); m.color.copy(c0).multiplyScalar(1 - dw * .28); } } /* damp all over; the shine is in the puddles (wet.js) */
}
function initSky() {
  SKY.h = 9 + Math.random() * 3; SKY.fog0 = scene.fog && scene.fog.density; SKY.exp0 = renderer.toneMappingExposure;
  // stars
  const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = rand(0, TAU), u = rand(.05, 1), r = 500; p[i * 3] = Math.cos(t) * Math.sqrt(1 - u * u) * r; p[i * 3 + 1] = u * r; p[i * 3 + 2] = Math.sin(t) * Math.sqrt(1 - u * u) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  SKY.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); SKY.stars.renderOrder = -1; scene.add(SKY.stars);
  // rain: streaks around the camera
  const N = 1600, rp = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = rand(-22, 22), y = rand(0, 26), z = rand(-22, 22); rp.set([x, y, z, x + .05, y - .55, z], i * 6); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  SKY.rainObj = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c4d0, transparent: true, opacity: 0, depthWrite: false })); SKY.rainObj.frustumCulled = false; scene.add(SKY.rainObj);
  // an overcast layer inside the photo sky: thickens with the clouds, so a rainy day is properly grey
  SKY.over = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 12), new THREE.MeshBasicMaterial({ color: 0x8a9098, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false })); SKY.over.renderOrder = -1; scene.add(SKY.over);
  SKY.saved = { sky: SKY.h };
}
function rainTick(dt) {
  const R = SKY.rainObj; if (!R) return; const inside = typeof INTERIOR !== 'undefined' && INTERIOR.on, on = SKY.rain > .03 && !inside && VIDEO.particles > 0;
  R.visible = on; if (SKY.stars) { SKY.stars.position.copy(camera.position); SKY.stars.visible = !inside; }
  if (on) {
    R.material.opacity = Math.min(.55, SKY.rain * .6); R.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
    const a = R.geometry.attributes.position.array, fall = 19 * dt, n = VIDEO.particles === 1 ? a.length / 2 : a.length;
    for (let i = 0; i < n; i += 6) { a[i + 1] -= fall; a[i + 4] -= fall; a[i] += .6 * dt; a[i + 3] += .6 * dt; if (a[i + 4] < 0) { const x = rand(-22, 22), z = rand(-22, 22), y = 26; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x + .05; a[i + 4] = y - .55; a[i + 5] = z; } }
    R.geometry.attributes.position.needsUpdate = true;
  }
  // rain on the roof / in the street
  if (AU.ctx) {
    if (!SKY.snd && SKY.rain > .03) { const c = AU.ctx, s = c.createBufferSource(); s.buffer = AU.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; const gn = c.createGain(); gn.gain.value = 0; s.connect(f); f.connect(gn); gn.connect(AU.master); s.start(); SKY.snd = { s, gn }; }
    if (SKY.snd) SKY.snd.gn.gain.setTargetAtTime(SKY.rain * (inside ? .012 : .05), AU.ctx.currentTime, .4);
  }
  // lightning in heavy rain
  if (SKY.rain > .7 && !inside && Math.random() < dt * .025) { SKY.flash = 1; later(rand(1, 4), () => { AU.tone(45, 1.6, 'sawtooth', .12); AU.tone(70, .9, 'square', .05, .1); }); }
}
// every street lamp at night: a warm pool of light on the ground and a glow at the lantern. Two draw calls for the whole city.
const LAMPGLOW = { key: '', t: 0, pool: null, halo: null };
function lampGlowTick() {
  const night = 1 - dayK(), L = LAMPGLOW, on = night > .15 && !SKY.after && WORLD.propReg.lamp && !(typeof INTERIOR !== 'undefined' && INTERIOR.on);
  if (!on) { if (L.pool) L.pool.visible = L.halo.visible = false; return; }
  const now = performance.now();
  if (now - L.t > 400) { L.t = now; let key = '', list = [];
    for (const [id, l] of WORLD.propReg.lamp) { const rec = DIST.built[id]; if (!rec || !rec.group.visible || !l.length) continue; key += id + ':' + l.length + ','; for (const e of l) list.push(e); }
    if (key !== L.key) { L.key = key; lampGlowBuild(list); } }
  if (!L.pool) return; const k = clamp((night - .15) / .5, 0, 1); L.pool.visible = L.halo.visible = true; L.pool.material.opacity = .62 * k * (1 + SKY.rain * .35); L.halo.material.opacity = .85 * k;
}
function lampGlowBuild(list) {
  const L = LAMPGLOW, n = list.length;
  if (L.pool) { scene.remove(L.pool); scene.remove(L.halo); L.pool.geometry.dispose(); L.halo.geometry.dispose(); L.pool.dispose && L.pool.dispose(); }
  if (!L.pm) {
    const grad = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
    L.pm = new THREE.MeshBasicMaterial({ map: grad([[0, .95], [.25, .62], [.55, .22], [.8, .06], [1, 0]]), color: lin(0xffb866), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    L.hm = new THREE.PointsMaterial({ map: grad([[0, 1], [.1, .8], [.25, .25], [.6, .05], [1, 0]]), color: lin(0xffc277), size: 5.5, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); }
  /* flat quads merged into one mesh, a hand above the pavement */
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 12), uv = new Float32Array(n * 8), ix = new Uint32Array(n * 6), h = new Float32Array(n * 3), R = 9;
  list.forEach((e, i) => { const s = Array.isArray(e[4]) ? e[4][1] : (e[4] || 1), y = e[1] + .07; [[-R, -R], [R, -R], [R, R], [-R, R]].forEach(([a, b], j) => { p.set([e[0] + a, y, e[2] + b], (i * 4 + j) * 3); uv.set([a > 0 ? 1 : 0, b > 0 ? 1 : 0], (i * 4 + j) * 2); }); const o = i * 4; ix.set([o, o + 2, o + 1, o, o + 3, o + 2], i * 6); h.set([e[0], e[1] + 6.75 * s, e[2]], i * 3); });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(h, 3));
  L.pool = new THREE.Mesh(g, L.pm); L.halo = new THREE.Points(hg, L.hm); for (const o of [L.pool, L.halo]) { o.frustumCulled = false; o.renderOrder = 2; scene.add(o); }
}
// at night outdoors the light pool hangs under the nearest street lamps
function nightLamps(cx, cz) {
  if (SKY.after && typeof fireLights === 'function') return fireLights(cx, cz); /* no street lamps after the bomb: the light pool hangs at the nearest fires */
  const night = 1 - dayK(); if (night < .2 || !WORLD.propReg.lamp) return false;
  const L = []; for (const [id, list] of WORLD.propReg.lamp) { const rec = DIST.built[id]; if (!rec || !rec.group.visible) continue; for (const e of list) { const d = (e[0] - cx) ** 2 + (e[2] - cz) ** 2; if (d < 1600) L.push([d, e]); } }
  L.sort((a, b) => a[0] - b[0]);
  LPOOL.forEach((l, i) => { const e = L[i]; if (e) { l.position.set(e[1][0], 6.2, e[1][2]); l.intensity = 1.4 * night; l.distance = 18; l.color.setRGB(1, .85, .62); } else l.intensity = 0; });
  return true;
}

// ---------------------------------------------------------------- indoor navigation (grid A*)
let INAV = null;
function buildInteriorNav() {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const bs = BOXES.filter(b => b.dist === 'interior');
  for (const b of bs) { x0 = Math.min(x0, b.x0); z0 = Math.min(z0, b.z0); x1 = Math.max(x1, b.x1); z1 = Math.max(z1, b.z1); }
  if (!bs.length) { INAV = null; return; }
  const C = .4, nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, w = new Uint8Array(nx * nz), door = new Int16Array(nx * nz).fill(-1), doors = [], r = .28;
  for (const b of bs) {
    if (b.off || b.y1 < .35 || b.y0 > 1.7 || b.ghost) continue;
    const isDoor = !!b.door; if (isDoor) doors.push(b.door);
    const i0 = Math.max(0, Math.floor((b.x0 - r - x0) / C)), i1 = Math.min(nx - 1, Math.floor((b.x1 + r - x0) / C)), j0 = Math.max(0, Math.floor((b.z0 - r - z0) / C)), j1 = Math.min(nz - 1, Math.floor((b.z1 + r - z0) / C));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = j * nx + i; if (isDoor) { if (!w[k]) { door[k] = doors.length - 1; } } else { w[k] = 1; door[k] = -1; } }
  }
  INAV = { x0, z0, C, nx, nz, w, door, doors, pois: [] };
  // places people go: everything you can interact with on this floor, plus the lift and stairs
  for (const it of INTERACTS) if (it.x > 3000 && it.label !== '') INAV.pois.push({ x: it.x, z: it.z, label: it.label || (it.dyn ? 'door' : '') });
  if (STREETDOOR) INAV.pois.push({ x: STREETDOOR.x + STREETDOOR.nx * .8, z: STREETDOOR.z + STREETDOOR.nz * .8, label: 'leave' });
}
function navFree(i, j) { const N = INAV; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) return false; const k = j * N.nx + i; if (N.w[k]) return false; const d = N.door[k]; if (d >= 0 && N.doors[d] && N.doors[d].locked && !N.doors[d].shoved) return false; return true; }
function navCell(x, z) { return [Math.round((x - INAV.x0) / INAV.C), Math.round((z - INAV.z0) / INAV.C)]; }
function navNearestFree(i, j) { if (navFree(i, j)) return [i, j]; for (let r = 1; r < 6; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) if (navFree(i + di, j + dj)) return [i + di, j + dj]; return null; }
function navLine(a, b) { // grid ray: is the straight line between two cells clear?
  let [i0, j0] = a; const [i1, j1] = b, n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0)); for (let s = 1; s <= n; s++) { const i = Math.round(i0 + (i1 - i0) * s / n), j = Math.round(j0 + (j1 - j0) * s / n); if (!navFree(i, j)) return false; } return true;
}
function interiorPath(sx, sz, tx, tz) {
  if (!INAV) return null; const N = INAV, s = navNearestFree(...navCell(sx, sz)), t = navNearestFree(...navCell(tx, tz)); if (!s || !t) return null;
  const nx = N.nx, start = s[1] * nx + s[0], goal = t[1] * nx + t[0], g = new Float32Array(nx * N.nz).fill(1e9), came = new Int32Array(nx * N.nz).fill(-1), closed = new Uint8Array(nx * N.nz);
  const heap = [[0, start]]; g[start] = 0; let it = 0;
  const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length && it++ < 12000) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === goal) break;
    const i = k % nx, j = (k / nx) | 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (!navFree(ii, jj)) continue; if (di && dj && (!navFree(i + di, j) || !navFree(i, j + dj))) continue;
      const kk = jj * nx + ii, ng = g[k] + (di && dj ? 1.414 : 1); if (ng < g[kk]) { g[kk] = ng; came[kk] = k; push(ng + Math.hypot(ii - t[0], jj - t[1]), kk); } }
  }
  if (came[goal] < 0 && goal !== start) return null;
  const cells = []; for (let k = goal; k >= 0 && k !== start; k = came[k]) cells.push([k % nx, (k / nx) | 0]); cells.push(s); cells.reverse();
  // string-pull: keep only the corners
  const out = []; let a = 0; while (a < cells.length - 1) { let b = cells.length - 1; while (b > a + 1 && !navLine(cells[a], cells[b])) b--; out.push(cells[b]); a = b; }
  const pts = out.map(([i, j]) => [N.x0 + i * N.C, N.z0 + j * N.C]); if (pts.length) pts[pts.length - 1] = [tx, tz]; return pts;
}
function onInteriorBuilt() {
  buildInteriorNav(); placeInteriorCams(); IROUT.spawnT = rand(6, 14);
  for (const a of ACTORS) if (!a.gone && a.alive && a.x > 3000 && a.team === 'civ' && !a.clerk) giveRoutine(a);
  // windows show night outside after dark
  const k = dayK(); if (DIST.built.interior) DIST.built.interior.group.traverse(o => { if (o.material && o.material.map && cityWindowTex.t && o.material.map === cityWindowTex.t) o.material.color.multiplyScalar(.25 + .75 * k); });
}

// ---------------------------------------------------------------- routines: people move around like people
const IROUT = { spawnT: 10 };
function giveRoutine(a) { a.routine = { t: rand(2, 12), stay: a.sit ? rand(25, 70) : rand(5, 14), home: [a.x, a.z, a.h], sitHome: !!a.sit }; }
function poisFor(a) {
  const P_ = INAV ? INAV.pois : []; if (!a.resident) return P_;
  const R = a.resident.room, lo = Math.min(R.wallZ, R.backZ), hi = Math.max(R.wallZ, R.backZ);
  return P_.filter(p => p.x > R.rx0 - .5 && p.x < R.rx1 + .5 && p.z > lo && p.z < hi);
}
function routineTick(a, dt) {
  const R = a.routine; if (!R || !INAV) return false;
  if (a.path.length) { const done = followPath(a, R.fast ? 2.4 : 1.25 + (a.id % 5) * .06, dt); npcPose(a, false); if (done && !a.path.length) arrive(a); else return true; }
  R.t -= dt; a.moveSpd = 0;
  if (R.at) { a.h += angWrap(R.at[2] - a.h) * Math.min(1, dt * 3); }
  if (R.leaveAt && R.t <= 0) { removeActor(a); return true; }
  if (R.t > 0) return true;
  // decide what to do next: go back to your desk / sofa, or go somewhere on this floor
  const pois = poisFor(a), home = R.home, atHome = Math.hypot(a.x - home[0], a.z - home[1]) < .8;
  a.sit = false; R.at = null;
  if (!atHome && Math.random() < .55) { setGoal(a, home[0], home[1]); R.goHome = true; }
  else if (pois.length) { const p = pick(pois); setGoal(a, p.x + rand(-.4, .4), p.z + rand(-.4, .4)); R.goHome = false; R.target = p; }
  R.t = rand(4, 12); return true;
}
function arrive(a) {
  const R = a.routine; a.moveSpd = 0;
  if (R.goHome) { R.at = R.home; if (R.sitHome) a.sit = true; R.t = R.sitHome ? rand(30, 90) : rand(6, 16); return; }
  const p = R.target; if (p) { R.at = [a.x, a.z, Math.atan2(p.x - a.x, p.z - a.z)]; }
  R.t = rand(4, 14); if (R.exit) { R.leaveAt = true; R.t = .2; }
  if (Math.random() < .3) a.pose = 'talk'; else a.pose = null;
}
// a corridor that is never empty: people come out of the lift and walk to their door, or leave
function corridorTraffic(dt) {
  if (!INTERIOR.on || !INAV || INTERIOR.floor === 0 && INTERIOR.tower.kind === 'offices') { if (!INTERIOR.on) return; }
  IROUT.spawnT -= dt; if (IROUT.spawnT > 0) return; IROUT.spawnT = rand(10, 22);
  const walkers = ACTORS.filter(a => !a.gone && a.alive && a.x > 3000 && a.routine && a.routine.commuter).length; if (walkers >= 5) return;
  const lifts = INAV.pois.filter(p => /lift|elevator|stairs|leave/i.test(p.label)), doors = INAV.pois.filter(p => /flat|room|search|desk|printer|water|coffee|reception/i.test(p.label));
  if (!lifts.length || !doors.length) return;
  const from = Math.random() < .5, A = pick(lifts), B = pick(doors), s = from ? A : B, e = from ? B : A, T = INTERIOR.tower;
  const look = T.kind === 'offices' ? (Math.random() < .4 ? 'manager' : 'civilian') : T.kind === 'hotel' && Math.random() < .25 ? 'reception' : 'civilian';
  const a = spawnActor({ look, name: T.kind === 'offices' ? 'Office worker' : T.kind === 'hotel' ? (look === 'reception' ? 'Housekeeping' : 'Guest') : 'Resident', team: 'civ', role: 'civ', x: s.x, z: s.z, h: 0, hp: 60, app: { fem: Math.random() < .5 } });
  if (DIST.built.interior) DIST.built.interior.actors.push(a); a.home = [s.x, s.z, 0];
  a.routine = { t: 0, home: [e.x, e.z, 0], commuter: true, exit: true, target: e }; setGoal(a, e.x, e.z); a.routine.goHome = false;
}

// ---------------------------------------------------------------- panic: screams, people running for the exits
function screamAt(x, z, loud) {
  if (!AU.ctx) return; const d = Math.hypot(x - P.x, z - P.z); if (!(d <= 45)) return; /* also skips NaN */
  const c = AU.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), f0 = rand(620, 980);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * .8, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + .18); o.frequency.linearRampToValueAtTime(f0 * .7, t + .8);
  f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2; const v = (loud ? .07 : .04) / (1 + d / 8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.exponentialRampToValueAtTime(.0005, t + .9); o.connect(f); f.connect(g); g.connect(AU.master); o.start(t); o.stop(t + .95);
}
const PANIC_LINES = ['He\'s got a gun!', 'Oh my God, oh my God!', 'Run! RUN!', 'Somebody call 911!', 'Get down!', 'Help! Somebody help!', 'Shots fired! Get out!', 'Please, I have kids!', 'Move, move, move!', 'Is anyone hurt?!', 'Get away from the windows!', 'Where\'s the exit?!'];
function panicAround(x, z, r) {
  let n = 0;
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.downed || a.team !== 'civ' || a.fleeing || G.hostage === a) continue;
    const d = Math.hypot(a.x - x, a.z - z); if (d > r) continue;
    const indoor = a.x > 3000; // inside a building everyone on the floor hears it; outside, the bang carries ~90 m, further only if they see it
    if (!indoor && d > 90 && !los(a.x, 1.6, a.z, P.x, 1.5, P.z)) continue;
    if (d > 20) { a.fleeDelay = G.time + d / 60 + rand(0, .8); } // far away: a beat before they realise
    a.sit = false; a.routine = null; a.path.length = 0;
    if (Math.random() < .25 && d < 8) { a.scaredT = rand(8, 15); a.scaredPose = 'cower'; } // some freeze
    else { a.fleeing = true; a.fleeT = 0; a.scaredT = 0; }
    if (n < 3 && Math.random() < .7) { screamAt(a.x, a.z, d < 10); n++; if (n === 1) later(rand(.1, .5), () => say(shortName(a), pick(PANIC_LINES), false, 2.2)); }
  }
}
// where a scared person runs to: outdoors, away from you; indoors, the nearest exit (lift, stairs, street door)
function fleeTick(a, dt) {
  a.fleeT = (a.fleeT || 0) + dt; a.sit = false; a.pose = null; a.crouch = 0;
  if (a.fleeDelay && G.time < a.fleeDelay) { a.moveSpd = 0; a.lookAt = [P.x, P.z, 1.6]; return; } // still taking it in
  if (a.x > 3000 && INAV) {
    // indoors: pathfind to the exit that's furthest from you relative to how close it is to them (lift, stairs, street door)
    if (!a.path.length && !a.liftE) { const ex = INAV.pois.filter(p => /lift|elevator|stairs|leave|exit/i.test(p.label)); if (ex.length) { const e = ex.sort((p, q) => Math.hypot(q.x - P.x, q.z - P.z) - Math.hypot(p.x - P.x, p.z - P.z) + (Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)) * .6)[0]; setGoal(a, e.x, e.z); a.fleeExit = e; if (!a.path.length) { const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz) || 1; setGoal(a, a.x + dx / d * 12, a.z + dz / d * 12); } } }
    if (a.liftE) { // waiting at the lift: hammer the call button, get in when the doors open
      const E = a.liftE; a.moveSpd = 0; a.liftT = (a.liftT || 0) + dt; if (typeof liftCall === 'function') liftCall(E);
      if (E.open > .75) { if (aiMove(a, E.cab[0], E.cab[1], 3.2, dt)) { removeActor(a); } } else if (a.liftT > 14) { a.liftE = null; a.fleeExit = INAV.pois.find(p => /stairs/i.test(p.label)) || null; if (a.fleeExit) setGoal(a, a.fleeExit.x, a.fleeExit.z); }
      return;
    }
    if (followPath(a, 4.2, dt) && a.fleeExit && !a.path.length) {
      const E = typeof ELEVS !== 'undefined' && /lift|elevator/i.test(a.fleeExit.label || '') ? ELEVS.slice().sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0] : null;
      if (E && Math.hypot(E.x - a.x, E.z - a.z) < 4) { a.liftE = E; a.liftT = 0; say(shortName(a), pick(['Come on, come on!', 'Open! OPEN!', 'Hurry!']), false, 1.6); }
      else { const d = DOORS.find(o => Math.hypot(o.x - a.x, o.z - a.z) < 2.5 && !o.locked); if (d) openDoor(d, a.x, a.z, 3); removeActor(a); } // through the stair door / out of the street door
    }
    return;
  }
  const dx = a.x - P.x, dz = a.z - P.z, d = Math.hypot(dx, dz) || 1;
  if (!a.path.length || a.fleeRe < G.time) { a.fleeRe = G.time + 3; const tx = a.x + dx / d * 30 + rand(-6, 6), tz = a.z + dz / d * 30 + rand(-6, 6); setGoal(a, tx, tz); }
  followPath(a, d < 25 ? 4.4 : 3, dt);
  if (a.fleeT > 25 && d > 40) { a.fleeing = false; a.scaredT = 6; }
}

// ---------------------------------------------------------------- hostages
function takeHostage(a) {
  if (G.hostage || !a.alive || a.downed) return;
  if (typeof handAct === 'function') handAct('grab'); G.hostage = a; a.routine = null; a.fleeing = false; a.path.length = 0; a.sit = false; a.hostage = true; a.scaredT = 0;
  say(shortName(a), pick(['Please don\'t shoot me! Please!', 'Okay, okay! Whatever you want!', 'I have a family — please!']), false, 3);
  crime(4, 'taking a hostage'); panicAround(P.x, P.z, 30); toast('Hostage taken — police will hold fire while they could hit them. E to release.', 4);
  later(rand(14, 24), () => { if (G.hostage === a) say('Negotiator', pick([`${G.name}, this is Lieutenant Reyes. Nobody else needs to get hurt. Let them go.`, 'Talk to me. What do you need to end this?', 'Release the hostage and walk out with your hands up.']), true, 6); });
}
function releaseHostage(run) {
  const a = G.hostage; if (!a) return; G.hostage = null; a.hostage = false;
  if (a.alive && !a.gone) { a.fleeing = !!run; a.fleeT = 0; if (run) say(shortName(a), pick(['Thank you… oh God…', '*runs*', 'Help! HELP!']), false, 2); }
}
function hostageTick(dt) {
  const a = G.hostage; if (!a) return;
  if (!a.alive || a.gone || a.downed || !P.alive || P.inCar) { if (!a.alive) { toast('The hostage is dead.', 3); crime(6, 'killing a hostage'); } releaseHostage(false); return; }
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); a.x = P.x + fx * .55; a.z = P.z + fz * .55; a.y = P.y || 0; a.h = Math.atan2(fx, fz); a.moveSpd = P.moving ? 1.1 : 0; a.path.length = 0; a.pose = P.moving ? null : 'cower'; a.lookAt = null;
  if (Math.random() < dt * .08) say(shortName(a), pick(['Please…', 'I can\'t breathe…', 'Just let me go, I won\'t say anything.', 'You don\'t have to do this.']), false, 2.5);
}
// police and guards hold their fire when the hostage is in the way
function hostageShield(shooter) {
  const a = G.hostage; if (!a || !shooter) return false;
  const vx = P.x - shooter.x, vz = P.z - shooter.z, L = Math.hypot(vx, vz) || 1, hx = a.x - shooter.x, hz = a.z - shooter.z, along = (hx * vx + hz * vz) / L, off = Math.abs(hx * vz - hz * vx) / L;
  if (along > 0 && along < L && off < .9) { shooter.fireCd = rand(.6, 1.2); if (Math.random() < .04) say(shortName(shooter), pick(['Hold your fire! Hostage!', 'Let them go!', 'No shot, no shot!', 'Drop the weapon and let them go!']), false, 2); return true; }
  return false;
}

// ---------------------------------------------------------------- first-person search animation (drawers, cabinets, bodies)
let SRCHVM = null;
function buildSearchVM() {
  const g = new THREE.Group(), glove = 0x1c1c1e, sleeve = (OUTFITS[P.outfit || 'uniform'] || {}).sleeve || 0x1f2a44, hands = [];
  for (const sd of [-1, 1]) { const K = new Kit(); K.add('base', rbox(.075, .03, .09, .012), glove, 0, 0, 0); for (let i = 0; i < 4; i++) K.add('base', limbGeo(.0095, .009, .05, 6), glove, -.028 + i * .019, -.006, -.045, -.7 - i * .15, 0, 0); K.add('base', limbGeo(.011, .01, .05, 6), glove, sd * .04, .012, -.02, -1.3, 0, sd * -.6);
    K.seg('base', glove, [0, 0, .04], [0, -.02, .09], .032, .034, 10); K.seg('base', sleeve, [0, -.02, .09], [sd * .06, -.12, .42], .042, .055, 12); const h = new THREE.Group(); K.build(h); h.position.x = sd * .09; g.add(h); hands.push(h); }
  g.userData.hands = hands; g.scale.setScalar(VMS); g.visible = false; vmScene.add(g); SRCHVM = g;
}
function searchAnim(dur, label, cb, o) {
  if (G.searching || G.doorPick || G.kickDoor) return; if (!SRCHVM) buildSearchVM(); o = o || {};
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const tgt = o.target || { x: camera.position.x + dir.x * .9, y: Math.max(.5, camera.position.y + dir.y * .9), z: camera.position.z + dir.z * .9 };
  G.searching = { t: 0, dur, label, cb, tgt, low: tgt.y < 1, safe: !!o.safe, hp0: P.hp, sndT: 0 };
}
function searchTick(dt) {
  const S = G.searching; if (SRCHVM) SRCHVM.visible = !!S; if (!S) return;
  const moved = KEYS.KeyW || KEYS.KeyA || KEYS.KeyS || KEYS.KeyD;
  if (moved || P.hp < S.hp0 - .5 || !P.alive || P.inCar) { G.searching = null; P.forceCrouch = false; $('prog').classList.remove('on'); toast('You stop searching.', 1.2); return; }
  S.t += dt; P.forceCrouch = S.low; lookToward(S.tgt, dt, 5);
  const t = S.t, k = Math.max(0, Math.min(1, t / .35, (S.dur - t) / .3)), [L, R] = SRCHVM.userData.hands;
  SRCHVM.position.set(0, lerp(-.4, -.07, k), lerp(-.2, -.3, k)); SRCHVM.rotation.set(lerp(-.4, .5, k), 0, 0);
  if (S.safe) { R.rotation.z = Math.sin(t * 2.2) * .9; R.position.set(.05, .03, -.02); L.position.set(-.1, -.02, .02); if ((S.sndT -= dt) <= 0) { S.sndT = rand(.18, .4); AU.tone(2200 + rand(-200, 200), .015, 'square', .025); } }
  else { L.position.set(-.09 + Math.sin(t * 7) * .03, Math.cos(t * 9) * .02, Math.sin(t * 5) * .025); R.position.set(.09 + Math.sin(t * 6 + 2) * .03, Math.cos(t * 8 + 1) * .02, Math.cos(t * 5) * .025); L.rotation.set(Math.sin(t * 6) * .3, 0, Math.cos(t * 4) * .3); R.rotation.set(Math.cos(t * 5) * .3, 0, Math.sin(t * 7) * .3);
    if ((S.sndT -= dt) <= 0) { S.sndT = rand(.22, .45); if (AU.ctx) { const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime; s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = rand(1200, 3200); g.gain.setValueAtTime(.05, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .18); s.connect(f); f.connect(g); g.connect(AU.master); s.start(t0); s.stop(t0 + .2); } } }
  $('prog').classList.add('on'); $('progl').textContent = S.label; $('progb').style.width = clamp(t / S.dur, 0, 1) * 100 + '%';
  if (t >= S.dur) { $('prog').classList.remove('on'); G.searching = null; P.forceCrouch = false; S.cb && S.cb(); }
}

// ---------------------------------------------------------------- searching bodies
const BODY_LOOT = { civ: [['Smartphone', 120, .2], ['Wallet', 0, .1], ['Wristwatch', 220, .1], ['Car keys', 5, .05], ['Earbuds', 60, .05]], police: [['Police radio', 90, .6], ['Handcuffs', 25, .3], ['Spare magazine', 30, .3]], guard: [['Security radio', 70, .6], ['Access badge', 0, .02]] };
function searchBody(a) {
  if (a.looted) return;
  searchAnim(2.4, 'Going through their pockets…', () => {
    if (a.looted) return; a.looted = true; const pool = BODY_LOOT[a.team] || BODY_LOOT.civ, cash = Math.round(rand(a.team === 'civ' ? 8 : 20, a.team === 'civ' ? 160 : 90)); G.money += cash;
    const msg = [`${money(cash)} in cash`]; for (const [nm, val, wt] of pool) if (Math.random() < .45) { if (nm === 'Wallet') { const c = Math.round(rand(20, 220)); G.money += c; msg.push(`a wallet with ${money(c)}`); } else if (val > 0 && INV.add({ t: 'loot', name: nm, value: val, wt })) msg.push(nm.toLowerCase()); }
    toast('You find ' + msg.join(', ') + '.', 3.5); AU.tone(500, .05, 'square', .04);
    if (a.alive) { say(shortName(a), pick(['Take it… just don\'t hurt me…', 'Please… that\'s all I have…']), false, 2.5); witnessCrime(2, 'robbery', 15) || crime(2, 'robbery'); }
    else witnessCrime(2, 'robbing a body', 20);
  });
}
// extra things you can do with the person in front of you (called by findInteract)
function lifeConsider(consider) {
  if (P.inCar || G.searching) return;
  if (G.hostage) { const a = G.hostage; consider(a.x, 1.3, a.z, 2.2, { label: 'Let the hostage go', act: () => releaseHostage(true) }); return; }
  const armed = typeof curW === 'function' && curW();
  for (const a of ACTORS) {
    if (a.gone || Math.hypot(a.x - P.x, a.z - P.z) > 2) continue;
    if ((!a.alive || a.downed) && !a.looted) consider(a.x, .5, a.z, 2.2, { label: a.alive ? 'Search their pockets' : 'Search the body', act: () => searchBody(a) });
    else if (a.alive && armed && a.team === 'civ' && !a.clerk && Math.hypot(a.x - P.x, a.z - P.z) < 1.6) consider(a.x, 1.2, a.z, 1.8, { label: 'Grab them as a hostage', act: () => takeHostage(a) });
  }
}

// ---------------------------------------------------------------- wounds: limping, hunching, crawling
function woundPose(a, dt) { // after the avatar's animation: a hurt leg makes a limp, a torso wound a hunch
  const g = a.m.g;
  if (a.legHurt && a.moveSpd > .1) { a.limpPh = (a.limpPh || 0) + dt * a.moveSpd * 4.2; const s = Math.sin(a.limpPh); g.position.y -= Math.max(0, s) * .07; g.rotation.z = s * .08; }
  else g.rotation.z *= .8;
  const hurt = a.maxHp ? a.hp / a.maxHp : a.hp / 100; if (hurt < .5 && a.moveSpd > .1) g.rotation.x = .16 * (1 - hurt * 2) + .1; else if (!a.downed && a.alive) g.rotation.x *= .8;
}
function crawlTick(a, dt) {
  if (!a.alive || !a.downed) return;
  const d = Math.hypot(a.x - P.x, a.z - P.z), threat = d < 16 && P.alive;
  if (a.downT > 1.2 && (threat || a.crawlT > 0)) {
    if (threat) a.crawlT = 4;
    a.crawlT -= dt; const ang = Math.atan2(a.x - P.x, a.z - P.z) + Math.sin(a.id) * .5; a.h += angWrap(ang - a.h) * Math.min(1, dt * 1.5);
    const sp = .32 * (.6 + .4 * Math.max(0, Math.sin(G.time * 3.2 + a.id))); a.x += Math.sin(a.h) * sp * dt; a.z += Math.cos(a.h) * sp * dt; collideCircle(a, .3, a.y || 0, (a.y || 0) + .6, true);
    a.crawling = true; if (Math.random() < dt * .3 && a.bleeding !== false) bloodSplat(a.x, floorY(a.x, a.z, a.y || 0) + .004, a.z, 0, 1, 0, rand(.08, .16), 'drip');
  } else a.crawling = false;
}
function crawlPose(a) { // prone, head first, dragging along
  const g = a.m.g; g.rotation.order = 'YXZ'; g.rotation.y = a.h; g.rotation.x = Math.PI / 2 * .9; g.rotation.z = Math.sin(G.time * 3.2 + a.id) * .12; g.position.y = (a.y || 0) + .18;
}

// ---------------------------------------------------------------- CCTV and witnesses decide whether a break-in is reported
let ICAMS = [];
function placeInteriorCams() {
  ICAMS = []; if (!INAV || !DIST.built.interior) return;
  const x0 = INAV.x0 + .6, x1 = INAV.x0 + INAV.nx * INAV.C - .6, zc = INAV.z0 + INAV.nz * INAV.C / 2, grp = DIST.built.interior.group, y = 2.75;
  const mk = (x, z, dx) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, .12), MAT.offwhite || MAT.white); b.rotation.y = Math.PI / 2; g.add(b); const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .03, 12), MAT.black); l.rotation.z = Math.PI / 2; l.position.x = dx * .13; g.add(l); const led = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 4), MAT.redglow); led.position.set(dx * .1, .05, 0); g.add(led); g.position.set(x, y, z); g.rotation.z = -dx * .25; grp.add(g); ICAMS.push({ x, y, z, dx, dz: 0 }); };
  mk(x0, zc, 1); mk(x1, zc, -1);
}
function camSees(px, pz) { for (const c of ICAMS) { const vx = px - c.x, vz = pz - c.z, d = Math.hypot(vx, vz); if (d > 30) continue; if ((vx * c.dx + vz * c.dz) / d < .55) continue; if (los(c.x, c.y - .2, c.z, px, 1.5, pz)) return true; } return false; }
function reportBreakIn(loud, R) {
  if (witnessCrime(2, R && R.office ? 'breaking into an office' : 'burglary', loud ? 22 : 10)) return;
  if (camSees(P.x, P.z)) { toast('A camera at the end of the corridor is pointing right at you.', 3); later(rand(20, 40), () => { if (!G || G.ended) return; say('Building security', `Caught someone forcing a door on ${INTERIOR.on && INTERIOR.floor ? 'floor ' + INTERIOR.floor : 'the ground floor'}. Calling it in.`, true, 4); crime(2, 'burglary (caught on CCTV)'); }); return; }
  if (loud && Math.random() < .4) { toast('That was loud. Someone may have heard.', 2.5); later(rand(35, 70), () => { if (!G || G.ended) return; say('Dispatch', 'Noise complaint — a neighbour reports someone kicking in a door. Units responding.', true, 4); crime(2, 'burglary (reported by a neighbour)'); }); return; }
  toast(loud ? 'That was loud — but nobody seems to have noticed.' : 'You slip inside. Nobody saw.', 2.5);
}

// ---------------------------------------------------------------- police come into the building
function buildingResponse() {
  if (!INTERIOR.on || G.bldgResp) return; const T = INTERIOR.tower, d = Math.hypot(T.door[0] - DEPOTS.station.x, T.door[1] - DEPOTS.station.z);
  const k = depotTakeCar(WANTED.stars >= 3, WANTED.stars >= 3 ? 4 : 2, 'station'); if (!k) return; dispatchRadio(k);
  G.bldgResp = { T, at: G.time + DISPATCH_DELAY + d / 16, n: WANTED.stars >= 3 ? 4 : 2, swat: WANTED.stars >= 3, k, wave: 0 };
}
function buildingResponseTick() {
  const B = G.bldgResp; if (!B || G.time < B.at) return;
  if (!WANTED.hot) { G.bldgResp = null; return; }
  if (!INTERIOR.on || INTERIOR.tower !== B.T) { // you got out first: they arrive at the street door and the pursuit is on
    G.bldgResp = null; dispatchCar(B.T.door[0], B.T.door[1], { swat: B.swat, crew: B.n, hunt: true, prefer: 'station' }); return; }
  const ex = INAV ? INAV.pois.filter(p => /lift|elevator|stairs|leave/i.test(p.label)) : [], e = ex.length ? pick(ex) : { x: INTERIOR.ox, z: INTERIOR.oz };
  const crew = spawnPolice(e.x, e.z, B.n, B.swat); crew.forEach(o => { o.role = 'hunt'; o.depot = B.k; o.lastSeen = [P.x, P.z]; o.lastSeenT = G.time; }); if (DIST.built.interior) DIST.built.interior.actors.push(...crew);
  say(B.swat ? 'SWAT' : 'Police', pick(['Police! Nobody move!', 'Police department — show me your hands!', 'Clear the floor! Go, go!']), false, 3);
  B.wave++; B.at = G.time + rand(40, 70); if (B.wave >= 3) G.bldgResp = null;
}

// ---------------------------------------------------------------- what people say
const TALK_OPEN = { morning: ['Morning.', 'Oh — good morning.', 'Hi. Coffee hasn\'t kicked in yet.'], day: ['Hi there.', 'Yes?', 'Hello.', 'Can I help you?', 'Hm?'], evening: ['Evening.', 'Long day, huh?', 'Hi — heading home?'], night: ['It\'s late. What do you want?', 'You scared me.', 'Hi… do I know you?'] };
const TALK_SMALL = {
  any: ['Did you see the traffic on Kessler this morning? Gridlock.', 'My landlord raised the rent again. Third time in two years.', 'I keep meaning to try that taco place on the corner.', 'They\'re digging up the road outside again. Every summer.', 'Someone\'s been parking in front of the hydrant all week.', 'I swear the buses run on a different clock in this city.', 'My sister just moved downtown. She pays twice what I do for half the space.', 'Have you seen the new tower going up? Sixty floors, apparently.', 'I lost my keys twice this week. I\'m losing it.', 'The diner on Fifth has the best pie. Don\'t tell anyone.'],
  rain: ['This rain is not letting up.', 'Forgot my umbrella. Of course.', 'The gutters on this street flood every time.'],
  night: ['I just want to get home.', 'The street lights on my block have been out for a week.', 'Nobody should be out this late.'],
  flats: ['The lift\'s been slow all week.', 'Someone on four plays drums at midnight.', 'The super still hasn\'t fixed my radiator.', 'Package thieves took my delivery again.', 'Our neighbour keeps cooking fish. Every. Night.'],
  offices: ['Quarterly reviews. Kill me.', 'The coffee machine on this floor is broken again.', 'Another meeting that could have been an email.', 'My manager wants the report by five. It\'s four forty.', 'They moved us to open plan. I can hear everyone chew.'],
  hotel: ['The pool closes at ten, if you were wondering.', 'Room service took an hour. An hour.', 'I\'m only here for the conference.', 'The view from the corner suites is supposed to be incredible.'],
  lab: ['Is it true there\'s a virus lab around here? Creepy.', 'My cousin works security at the Helix place. Won\'t tell me anything.'],
};
const TALK_NEWS = { quiet: ['Nothing unusual. Quiet day.', 'Can\'t say I have.', 'There was an ambulance on the corner earlier, but that\'s it.'], wanted: ['I heard sirens all over the district.', 'Somebody said there was shooting a few blocks over.', 'The police have been stopping people. Something happened.'], raid: ['You heard about the Helix Institute? Armed men, in broad daylight.', 'They\'re saying the robbers got away with something from that lab.'] };
function talkLines(a) {
  const h = SKY.h, tod = h < 5 || h >= 22 ? 'night' : h < 11 ? 'morning' : h < 18 ? 'day' : 'evening', kind = typeof INTERIOR !== 'undefined' && INTERIOR.on ? INTERIOR.tower.kind : null;
  const small = TALK_SMALL.any.slice(); if (SKY.rain > .3 && !kind) small.push(...TALK_SMALL.rain); if (tod === 'night') small.push(...TALK_SMALL.night); if (kind && TALK_SMALL[kind]) small.push(...TALK_SMALL[kind], ...TALK_SMALL[kind]); if (DIST.cur === 'lab') small.push(...TALK_SMALL.lab);
  const news = WANTED.stars ? TALK_NEWS.wanted : G.raidDone ? TALK_NEWS.raid.concat(TALK_NEWS.quiet) : TALK_NEWS.quiet;
  // seeded by person so each one has their own manner
  const r = seeded((a.id || 1) * 7919 + Math.floor(G.time / 60)); const pk = L => L[Math.floor(r() * L.length)];
  return { open: pk(TALK_OPEN[tod]), small: () => pick(small), news: () => pick(news) };
}
