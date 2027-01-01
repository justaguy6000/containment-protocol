'use strict';
// ======================================================================
//  Effects layer: particle emitters (smoke, dust, sparks, steam, splashes),
//  rigid-body debris with real contacts (glass, chips, casings, car parts),
//  hit stop, feet that find the ground (two-bone IK), and 3D sound (HRTF
//  panning, walls that muffle, distance air loss, a room or street echo).
//  Everything scales with the graphics tier and the Particles setting.
// ======================================================================
const fxLow = () => QUALITY.cur === 'low' || QUALITY.cur === 'potato';

// ---------- particles: two point clouds (soft and glowing), simulated here, drawn in two calls ----------
/* life, size from/to (m), gravity, drag, colour, opacity, growing rise, glow */
const PK = {
  smoke: { life: [1.4, 2.6], s: [.35, 2.2], g: .9, drag: 1.2, c: [.52, .52, .53], a: .42 }, dark: { life: [1.4, 2.8], s: [.35, 2.6], g: 1.2, drag: 1, c: [.09, .09, .09], a: .55 },
  dust: { life: [.5, 1.1], s: [.08, .6], g: -.3, drag: 3, c: [.66, .62, .55], a: .5 }, tyre: { life: [.7, 1.5], s: [.3, 1.7], g: .4, drag: 1.8, c: [.8, .8, .82], a: .3 },
  steam: { life: [1.6, 3], s: [.3, 1.9], g: .5, drag: .9, c: [.88, .9, .92], a: .2 }, exhaust: { life: [.5, 1], s: [.08, .5], g: .3, drag: 2.2, c: [.62, .63, .66], a: .2 },
  gun: { life: [.25, .55], s: [.05, .32], g: .5, drag: 4, c: [.75, .75, .74], a: .3 }, splash: { life: [.14, .26], s: [.03, .07], g: -6, drag: 0, c: [.8, .86, .92], a: .55 },
  spark: { life: [.15, .5], s: [.045, .012], g: -9, drag: .6, c: [3.2, 1.9, .6], a: 1, glow: true }, ember: { life: [.8, 1.8], s: [.05, .02], g: .8, drag: 1, c: [3, 1.1, .25], a: 1, glow: true } };
const PFX = { max: 900, n: 0, i: 0, P: [], sets: null, t: 0, steamT: 0, rainT: 0 };
function pfxInit() {
  const mk = glow => { const n = PFX.max, g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['pc', 4], ['ps', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: pfxTex() }, k: { value: 800 }, lum: { value: 1 }, glow: { value: glow ? 1 : 0 } },
      vertexShader: 'attribute vec4 pc; attribute vec2 ps; uniform float k, lum, glow; varying vec4 vC; varying float vR; void main(){ vC = vec4(pc.rgb * mix(lum, 1.0, glow), pc.a); vR = ps.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(0.05, -mv.z); vC.a *= mix(smoothstep(0.25, 1.4, d), 1.0, glow); gl_PointSize = clamp(ps.x * k / d, 1.0, 420.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; uniform float glow; varying vec4 vC; varying float vR; void main(){ vec2 p = gl_PointCoord - 0.5; float a; if (glow > 0.5) a = smoothstep(0.5, 0.05, length(p)); else { float s = sin(vR), c = cos(vR); a = texture2D(map, mat2(c, s, -s, c) * p * 0.72 + 0.5).a; } gl_FragColor = vec4(vC.rgb, vC.a * a); if (gl_FragColor.a < 0.004) discard;\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; scene.add(o); return o; };
  PFX.sets = [mk(false), mk(true)]; for (let i = 0; i < PFX.max; i++) PFX.P.push({ on: false });
}
/* one soft, lumpy puff */
function pfxTex() { if (PFX.tex) return PFX.tex; return PFX.tex = ctex(128, 128, x => { x.clearRect(0, 0, 128, 128); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 34, cx = 64 + Math.cos(a) * d, cy = 64 + Math.sin(a) * d, r = 10 + R() * 17, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } }); }
/* n particles of a kind at a point, thrown along (vx,vy,vz) with a spread */
function emit(kind, x, y, z, n, vx, vy, vz, spread, size) {
  const K = PK[kind]; if (!K || !scene) return; if (Math.hypot(x - camera.position.x, z - camera.position.z) > 130) return; if (!PFX.sets) pfxInit();
  n = Math.max(1, Math.round(n * [.25, .6, 1][VIDEO.particles] * (fxLow() ? .5 : 1))); const sp = spread == null ? .6 : spread;
  for (let i = 0; i < n; i++) { const p = PFX.P[PFX.i++ % PFX.max]; p.on = true; p.K = K; p.t = 0; p.life = rand(K.life[0], K.life[1]); p.x = x; p.y = y; p.z = z; p.vx = (vx || 0) + rand(-sp, sp); p.vy = (vy || 0) + rand(-sp, sp) * .7; p.vz = (vz || 0) + rand(-sp, sp); p.r = rand(0, TAU); p.k = (size || 1) * rand(.8, 1.25); }
}
function pfxTick(dt) {
  if (!PFX.sets) return; const cnt = [0, 0], A = PFX.sets.map(o => [o.geometry.attributes.position.array, o.geometry.attributes.pc.array, o.geometry.attributes.ps.array]);
  for (const p of PFX.P) { if (!p.on) continue; const K = p.K; p.t += dt; const u = p.t / p.life; if (u >= 1) { p.on = false; continue; } const d = Math.max(0, 1 - K.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d + K.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * .3;
    const g = K.glow ? 1 : 0, i = cnt[g]++, [P_, C, S] = A[g], e = Math.sqrt(u); P_[i * 3] = p.x; P_[i * 3 + 1] = p.y; P_[i * 3 + 2] = p.z; C[i * 4] = K.c[0]; C[i * 4 + 1] = K.c[1]; C[i * 4 + 2] = K.c[2]; C[i * 4 + 3] = K.a * Math.min(1, u * 9) * (1 - u); S[i * 2] = (K.s[0] + (K.s[1] - K.s[0]) * e) * p.k; S[i * 2 + 1] = p.r; }
  const lum = clamp((HEMI ? HEMI.intensity * 1.1 : .5) + (SUN ? SUN.intensity * .2 : .4), .06, 1.05), k = innerHeight * renderer.getPixelRatio() * camera.projectionMatrix.elements[5] / 2;
  PFX.sets.forEach((o, g) => { const n = cnt[g], G_ = o.geometry; o.visible = n > 0; G_.setDrawRange(0, n); for (const a of ['position', 'pc', 'ps']) instUpload(G_.attributes[a], n); o.material.uniforms.k.value = k; o.material.uniforms.lum.value = lum; }); PFX.n = cnt[0] + cnt[1];
}
/* things that smoke, steam and splash by themselves */
function emitterTick(dt) {
  if (typeof INTERIOR !== 'undefined' && INTERIOR.on) return; const [px, pz] = playerXZ();
  if (P.inCar && PCAR && !PCAR.gone) { const V = PCAR, s = Math.sin(V.h), c = Math.cos(V.h), v = Math.abs(V.v || 0), l = (V.l || 4.6) / 2, w = (V.w || 1.9) / 2, y = V.y || 0; PFX.exT = (PFX.exT || 0) - dt;
    const slip = (KEYS.ShiftLeft && v > 7) || (v > 11 && Math.abs(V.steer || 0) > .3) || (v < 5 && KEYS.KeyW && (V.v || 0) > .5 && !fxLow());
    if (PFX.exT <= 0) { PFX.exT = slip ? .04 : .16; if (slip && (KEYS.ShiftLeft || v > 5 || Math.random() < .3)) for (const q of [-1, 1]) emit('tyre', V.x - s * (l - .9) + c * q * w, y + .12, V.z - c * (l - .9) - s * q * w, 1, 0, .3, 0, .4); else if (v < 14) emit('exhaust', V.x - s * l + c * .5, y + .3, V.z - c * l - s * .5, 1, -s * 1.1, .2, -c * 1.1, .12); } }
  if ((PFX.steamT -= dt) <= 0) { PFX.steamT = .22; if (!SKY.after && districtAt(px, pz) === 'downtown') { const gx = Math.round((px - 450) / 90) * 90 + 450, gz = Math.round((pz - 450) / 90) * 90 + 450; /* a manhole near each junction */
      for (const [ox, oz] of [[0, 0], [90, 0], [0, 90], [-90, 0], [0, -90]]) { const x = gx + ox, z = gz + oz; if (bbHash(x, z, 40) < .55) emit('steam', x + 3.4, .05, z + 12.5, 1, .25, 1.1, .1, .14, 1.2); } } }
  if (SKY.rain > .2 && (PFX.rainT -= dt) <= 0) { PFX.rainT = .05; if ((PFX.roofT = (PFX.roofT || 0) - .05) <= 0) { PFX.roofT = .6; const r = raycast(camera.position.x, camera.position.y, camera.position.z, .001, 1, .001, 60); PFX.roof = !!r.box; }
    if (!PFX.roof) { const f = new THREE.Vector3(); camera.getWorldDirection(f); for (let i = 0; i < Math.round(9 * SKY.rain); i++) { const x = px + f.x * 7 + rand(-8, 8), z = pz + f.z * 7 + rand(-8, 8); emit('splash', x, floorY(x, z, (P.y || 0) + 1) + .03, z, 1, 0, 1.1, 0, .35); } } }
}

// ---------- rigid bodies: small boxes with spin, corner contacts, friction and bounce ----------
/* An impulse solver: each corner that goes below the floor gets a push along the normal and a friction push against its slide, applied at the
   corner, so pieces tumble, rock and settle flat. Walls are found by a ray along the path, so fast bits don't pass through. */
const RB = { max: 110, L: [], mesh: null, i: 0 }, _rbV = new THREE.Vector3(), _rbR = new THREE.Vector3(), _rbQ = new THREE.Quaternion(), _rbM = new THREE.Matrix4(), _rbS = new THREE.Vector3(), _rbP = new THREE.Vector3(), _rbC = new THREE.Color();
const RB_KIND = { chip: [() => new THREE.BoxGeometry(1, 1, 1), { roughness: .95 }], metal: [() => new THREE.BoxGeometry(1, 1, 1), { roughness: .38, metalness: .8 }], glass: [() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, -.4, .5, 0, -.5, .1, 0, .5], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; }, { roughness: .08, metalness: .1, transparent: true, opacity: .55, side: THREE.DoubleSide }], brass: [() => { const g = new THREE.CylinderGeometry(.5, .5, 1, 7); g.rotateZ(Math.PI / 2); return g; }, { roughness: .3, metalness: 1 }] };
function rbInit() { RB.mesh = {}; for (const k in RB_KIND) { const m = new THREE.InstancedMesh(RB_KIND[k][0](), new THREE.MeshStandardMaterial(RB_KIND[k][1]), RB.max); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; scene.add(m); RB.mesh[k] = m; } }
/* add one: half sizes hx,hy,hz; velocity; colour (hex) */
function rbAdd(kind, x, y, z, hx, hy, hz, vx, vy, vz, col, life) {
  if (!scene || VIDEO.particles === 0 || Math.hypot(x - camera.position.x, z - camera.position.z) > 70) return null; if (!RB.mesh) rbInit(); if (RB.L.length >= (fxLow() ? 36 : RB.max)) RB.L.shift();
  const m = Math.max(1e-5, 8 * hx * hy * hz), b = { kind, h: [hx, hy, hz], p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU))), v: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)), im: 1 / m, /* solid box inertia about its axes */ ii: [3 / (m * (hy * hy + hz * hz)), 3 / (m * (hx * hx + hz * hz)), 3 / (m * (hx * hx + hy * hy))], r: Math.max(hx, hy, hz), col: new THREE.Color(col == null ? 0xffffff : col).convertSRGBToLinear(), t: 0, life: life || rand(9, 14), still: 0, sleep: false, e: kind === 'brass' || kind === 'metal' ? .38 : .2, mu: kind === 'glass' ? .4 : .6 }; RB.L.push(b); return b;
}
/* world-space inverse inertia times a vector */
function rbInvI(b, v) { _rbQ.copy(b.q).invert(); v.applyQuaternion(_rbQ); v.set(v.x * b.ii[0], v.y * b.ii[1], v.z * b.ii[2]); return v.applyQuaternion(b.q); }
const _c1b = new THREE.Vector3(), _c2b = new THREE.Vector3(), _nB = new THREE.Vector3(), _tB = new THREE.Vector3(), _vB = new THREE.Vector3();
/* one contact at offset r with normal n: bounce and friction */
function rbHit(b, r, n, share) {
  _vB.crossVectors(b.w, r).add(b.v); const vn = _vB.dot(n); if (vn >= 0) return 0;
  const den = d => { _c1b.crossVectors(r, d); rbInvI(b, _c1b); _c2b.crossVectors(_c1b, r); return b.im + _c2b.dot(d); };
  const j = -(1 + (vn < -.6 ? b.e : 0)) * vn / den(n) * share, push = (d, k) => { b.v.addScaledVector(d, k * b.im); _c1b.crossVectors(r, d).multiplyScalar(k); b.w.add(rbInvI(b, _c1b)); };
  push(n, j); _vB.crossVectors(b.w, r).add(b.v); _tB.copy(_vB).addScaledVector(n, -_vB.dot(n)); const vt = _tB.length(); if (vt > 1e-4) { _tB.divideScalar(vt); push(_tB, -Math.min(b.mu * j, vt / den(_tB) * share)); } return -vn;
}
function rbStep(b, h) {
  b.v.y -= 9.81 * h; const sp = b.v.length();
  if (sp > .3) { const L = sp * h + b.r * .5, r = raycast(b.p.x, b.p.y, b.p.z, b.v.x / sp, b.v.y / sp, b.v.z / sp, L); /* a wall in the way */
    if (r.box && !r.box.glass) { const n = boxNormal(r.box, b.p.x + b.v.x / sp * r.t, b.p.y + b.v.y / sp * r.t, b.p.z + b.v.z / sp * r.t); if (n[1] === 0) { _nB.set(n[0], n[1], n[2]); _rbR.copy(_nB).multiplyScalar(-b.r * .6); rbHit(b, _rbR, _nB, 1); } } }
  b.p.addScaledVector(b.v, h); const wl = b.w.length(); if (wl > 40) b.w.multiplyScalar(40 / wl); if (wl > 1e-4) { _rbQ.setFromAxisAngle(_rbV.copy(b.w).divideScalar(wl), Math.min(wl, 40) * h); b.q.premultiply(_rbQ).normalize(); }
  const g = floorY(b.p.x, b.p.z, b.p.y + .35); if (b.p.y - b.r * 1.8 > g) return; _nB.set(0, 1, 0); let deep = 0, n = 0; const C = [];
  for (let i = 0; i < 8; i++) { const r = new THREE.Vector3(i & 1 ? b.h[0] : -b.h[0], i & 2 ? b.h[1] : -b.h[1], i & 4 ? b.h[2] : -b.h[2]).applyQuaternion(b.q), pen = g - (b.p.y + r.y); if (pen > -.001) { C.push(r); n++; deep = Math.max(deep, pen); } }
  if (!n) return; let hit = 0; for (let it = 0; it < 2; it++) for (const r of C) hit = Math.max(hit, rbHit(b, r, _nB, 1 / (it ? 1 : n) * (it ? .5 : 1)));
  if (deep > 0) b.p.y += deep * .8; b.v.multiplyScalar(1 - .8 * h); b.w.multiplyScalar(1 - 2.5 * h);
  if (hit > 1.1 && !(b.snd > G.time)) { b.snd = G.time + .25; if (b.kind === 'brass') AU.at(b.p.x, b.p.y, b.p.z, () => AU.tone(rand(3600, 5200), .05, 'triangle', .025)); else if (b.kind === 'metal' && b.r > .1) sfx('metal_fall', b.p.x, b.p.z, .25, 25); }
}
function rbTick(dt) {
  if (!RB.mesh) return; const n = Math.min(4, Math.max(1, Math.ceil(dt / (1 / 90)))), h = dt / n, cars = []; if (PCAR && Math.abs(PCAR.v || 0) > 1) cars.push(PCAR); for (const V of VEH) if (V !== PCAR && Math.abs(V.cur || V.v || 0) > 1 && Math.hypot(V.x - camera.position.x, V.z - camera.position.z) < 30) cars.push(V);
  RB.L = RB.L.filter(b => (b.t += dt) < b.life && Number.isFinite(b.p.x + b.p.y + b.p.z) && b.p.y > -30);
  for (const b of RB.L) {
    /* kicked along by feet and cars */
    const dx = b.p.x - P.x, dz = b.p.z - P.z, d = Math.hypot(dx, dz); if (!P.inCar && P.moving && d < .42 && d > .01 && Math.abs(b.p.y - (P.y || 0)) < .4) { b.sleep = false; b.v.x += dx / d * 1.6; b.v.z += dz / d * 1.6; b.v.y += .7; b.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9)); }
    for (const V of cars) { const ex = b.p.x - V.x, ez = b.p.z - V.z, s = Math.sin(V.h), c = Math.cos(V.h), a = ex * s + ez * c, o = ex * c - ez * s; if (Math.abs(a) < (V.l || 4.6) / 2 + .15 && Math.abs(o) < (V.w || 1.9) / 2 + .1 && b.p.y - (V.y || 0) < .9 && b.p.y > (V.y || 0) - .3) { const v = V === PCAR ? V.v || 0 : V.cur || V.v || 0; if (Math.hypot(b.v.x - s * v, b.v.z - c * v) > 2) { b.sleep = false; b.v.set(s * v * 1.1 + rand(-1, 1), rand(.6, 2.4), c * v * 1.1 + rand(-1, 1)); b.w.set(rand(-20, 20), rand(-20, 20), rand(-20, 20)); } } }
    if (b.sleep) continue; for (let i = 0; i < n; i++) rbStep(b, h); if (b.v.lengthSq() < .02 && b.w.lengthSq() < .6) { if ((b.still += dt) > .35) b.sleep = true; } else b.still = 0;
  }
  /* pairs: only bigger pieces, as spheres */
  const big = RB.L.filter(b => b.r > .12 && !b.sleep); for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) { const A = big[i], B = big[j], R = (A.r + B.r) * .6; _rbV.subVectors(B.p, A.p); const d = _rbV.length(); if (d >= R || d < 1e-4) continue; _rbV.divideScalar(d); const vn = _rbP.subVectors(B.v, A.v).dot(_rbV), k = (R - d) * .5; A.p.addScaledVector(_rbV, -k * .5); B.p.addScaledVector(_rbV, k * .5); if (vn < 0) { const im = A.im + B.im, J = -1.2 * vn / im; A.v.addScaledVector(_rbV, -J * A.im); B.v.addScaledVector(_rbV, J * B.im); } }
  for (const k in RB.mesh) { const m = RB.mesh[k]; let c = 0; for (const b of RB.L) { if (b.kind !== k) continue; const f = Math.min(1, (b.life - b.t) / .8); _rbS.set(b.h[0] * 2 * f, b.h[1] * 2 * f, b.h[2] * 2 * f); m.setMatrixAt(c, _rbM.compose(b.p, b.q, _rbS)); m.setColorAt(c, b.col); c++; } m.count = c; m.visible = c > 0; if (c) { instUpload(m.instanceMatrix, c); instUpload(m.instanceColor, c); } }
}
/* a burst of pieces, thrown out along a normal */
function debris(kind, x, y, z, n, size, speed, nx, ny, nz, cols) { n = Math.round(n * [0, .5, 1][VIDEO.particles] * (fxLow() ? .5 : 1)); for (let i = 0; i < n; i++) { const s = size * rand(.4, 1.2), flat = kind === 'glass' ? .004 : s * rand(.3, .8); rbAdd(kind, x, y, z, s, kind === 'glass' ? flat : kind === 'metal' ? Math.max(.006, s * rand(.06, .22)) : Math.max(.006, flat), s * rand(.5, 1), (nx || 0) * speed * rand(.4, 1) + rand(-.5, .5) * speed, (ny || 0) * speed * rand(.4, 1) + rand(.1, .8) * speed, (nz || 0) * speed * rand(.4, 1) + rand(-.5, .5) * speed, cols ? pick(cols) : 0x9a948a); } }
/* an empty case thrown out of the ejection port, to the right */
function fxCasing(x, y, z, yaw, big) { const rx = Math.cos(yaw), rz = -Math.sin(yaw), L = big ? .03 : .012, r = big ? .0095 : .0055; rbAdd('brass', x, y, z, L, r, r, rx * rand(1.6, 2.6) + rand(-.3, .3), rand(1.2, 2.2), rz * rand(1.6, 2.6) + rand(-.3, .3), big === 'shell' ? 0xb0281e : 0xd9a441, 12); }

// ---------- hit stop: the world holds its breath for a few hundredths of a second on a heavy hit ----------
const HITSTOP = { t: 0 };
function hitStop(s) { if (VIDEO.hitstop !== false) HITSTOP.t = Math.max(HITSTOP.t, s); }
function hitStopK(dt) { if (HITSTOP.t <= 0) return 1; HITSTOP.t -= dt; return .06; }

// ---------- feet on the ground ----------
const _ikH = new THREE.Vector3(), _ikK = new THREE.Vector3(), _ikF = new THREE.Vector3(), _ikT = new THREE.Vector3(), _ikP = new THREE.Vector3(), _ikD = new THREE.Vector3(), _ikA = new THREE.Vector3(), _ikB = new THREE.Vector3(), _ikQ = new THREE.Quaternion(), _ikFQ = new THREE.Quaternion();
/* put a foot at T: hip–knee–foot solved exactly, the knee bending toward the way the person faces, the foot keeping its own angle */
function legIK(th, ca, ft, T, fx, fz) {
  th.getWorldPosition(_ikH); ca.getWorldPosition(_ikK); ft.getWorldPosition(_ikF); ft.getWorldQuaternion(_ikFQ); const a = _ikH.distanceTo(_ikK), b = _ikK.distanceTo(_ikF); _ikD.subVectors(T, _ikH); const d = clamp(_ikD.length(), Math.abs(a - b) + .01, (a + b) * .999); _ikD.normalize();
  const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)); _ikP.set(fx, 0, fz); _ikP.addScaledVector(_ikD, -_ikP.dot(_ikD)); if (_ikP.lengthSq() < 1e-6) return; _ikP.normalize();
  _ikA.subVectors(_ikK, _ikH).normalize(); _ikB.copy(_ikD).multiplyScalar(x).addScaledVector(_ikP, y).normalize(); rotBoneWorld(th, _ikQ.setFromUnitVectors(_ikA, _ikB));
  ca.getWorldPosition(_ikK); ft.getWorldPosition(_ikF); _ikA.subVectors(_ikF, _ikK).normalize(); _ikB.copy(_ikH).addScaledVector(_ikD, d).sub(_ikK).normalize(); rotBoneWorld(ca, _ikQ.setFromUnitVectors(_ikA, _ikB));
  ft.parent.getWorldQuaternion(_ikQ); ft.quaternion.copy(_ikQ.invert().multiply(_ikFQ)); ft.updateMatrixWorld(true);
}
/* on stairs, kerbs and ramps: each foot finds its own height, and the hips drop so the lower one reaches. Costs two floor lookups on the flat */
function footIK(a, dt) {
  const m = a.m, B = m.B; if (!B || fxLow() && QUALITY.cur === 'potato' || a.sitK > .3 || a.downed) return; const dx = a.x - camera.position.x, dz = a.z - camera.position.z; if (dx * dx + dz * dz > 400) return;
  const L = m.legs || (m.legs = ['L', 'R'].map(s => [B(s + '_Thigh'), B(s + '_Calf'), B(s + '_Foot')])); if (L.some(l => !l[0] || !l[1] || !l[2])) return;
  const y0 = a.y || 0, f = a.fik || (a.fik = [0, 0, 0]), k = Math.min(1, dt * 14); let big = 0;
  const want = L.map((l, i) => { l[2].getWorldPosition(_ikF); const g = floorY(_ikF.x, _ikF.z, y0 + .45) - y0; f[i] += ((Math.abs(g) < .42 ? g : 0) - f[i]) * k; big = Math.max(big, Math.abs(f[i])); return f[i]; }); f[2] += (Math.min(0, want[0], want[1]) - f[2]) * k; if (big < .012 && Math.abs(f[2]) < .012) return;
  const T = L.map((l, i) => l[2].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, want[i], 0))); m.inner.position.y += f[2]; m.g.updateMatrixWorld(true); L.forEach((l, i) => legIK(l[0], l[1], l[2], T[i], Math.sin(a.h), Math.cos(a.h)));
}

// ---------- 3D sound ----------
const SPAT = { rev: null, revG: null, t: 0, room: 0 };
/* where a sound should be plugged in: muffled by distance and walls, placed around your head, with some of it sent to the echo */
AU.spatial = function (x, y, z) {
  const c = this.ctx; if (!c || x == null || !Number.isFinite(x + (y || 0) + z) || VIDEO.spatial === false || !c.createPanner) return this.master;
  const cp = camera.position, dx = x - cp.x, dy = (y == null ? cp.y : y) - cp.y, dz = z - cp.z, d = Math.hypot(dx, dy, dz); if (d < .4) return this.master;
  if (!Number.isFinite(d)) return this.master; let wall = false; if (d > 1.5) { const r = raycast(cp.x, cp.y, cp.z, dx / d, dy / d, dz / d, d - 1); wall = !!(r.box && !r.box.glass); }
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(19000 * Math.exp(-d / 70), 1400, 19000) * (wall ? .16 : 1); const g = c.createGain(); g.gain.value = wall ? .62 : 1;
  const p = c.createPanner(); p.panningModel = fxLow() ? 'equalpower' : 'HRTF'; p.rolloffFactor = 0; /* loudness over distance is worked out by the callers */ if (p.positionX) { p.positionX.value = x; p.positionY.value = cp.y + dy; p.positionZ.value = z; } else p.setPosition(x, cp.y + dy, z);
  f.connect(g); g.connect(p); p.connect(this.master); if (SPAT.revG) p.connect(SPAT.revG); return f;
};
/* run some sounds "at" a place: anything they connect to the master goes through that spot */
AU.at = function (x, y, z, fn) { if (!this.ctx) return; const m = this.master; try { this.master = this.spatial(x, y, z); fn(); } finally { this.master = m; } };
function spatTick(dt) {
  const c = AU.ctx; if (!c || !camera) return; const L = c.listener, e = camera.matrixWorld.elements, p = camera.position; if (!Number.isFinite(e[8] + e[9] + e[10] + p.x + p.y + p.z)) return;
  if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6]; } else if (L.setPosition) { L.setPosition(p.x, p.y, p.z); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
  if (fxLow() || VIDEO.spatial === false) { if (SPAT.revG) SPAT.revG.gain.value = 0; return; }
  if (!SPAT.rev) { const n = Math.floor(c.sampleRate * 1.3), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const a = b.getChannelData(k); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); } SPAT.rev = c.createConvolver(); SPAT.rev.buffer = b; SPAT.revG = c.createGain(); SPAT.revG.gain.value = 0; SPAT.revG.connect(SPAT.rev); SPAT.rev.connect(AU.master); }
  if ((SPAT.t -= dt) <= 0) { SPAT.t = .7; const up = raycast(p.x, p.y, p.z, .001, 1, .001, 14), town = districtAt(p.x, p.z) === 'downtown'; SPAT.room = up.box ? (up.t < 5 ? .16 : .3) : town ? .14 : .05; } SPAT.revG.gain.value += (SPAT.room - SPAT.revG.gain.value) * Math.min(1, dt * 3);
}

// ---------- hook-up ----------
{ const _uf = updateFX; updateFX = function (dt) { _uf(dt); emitterTick(dt); pfxTick(dt); rbTick(dt); };
  smokePuff = function (x, y, z, dark) { emit(dark ? 'dark' : 'smoke', x, y, z, 1, .3, .9, 0, .3, .8); }; /* soft puffs instead of the old grey balls */
  const _bh = bulletHole; bulletHole = function (x, y, z, nx, ny, nz, big) { _bh(x, y, z, nx, ny, nz, big); emit('dust', x + nx * .03, y + ny * .03, z + nz * .03, big ? 6 : 4, nx * 1.8, ny * 1.8 + .2, nz * 1.8, .5); debris('chip', x + nx * .03, y + ny * .03, z + nz * .03, big ? 5 : 3, .014, 2.6, nx, ny, nz, [0xb8b0a2, 0x8f897e, 0xcfc8ba]); if (big) emit('spark', x + nx * .02, y + ny * .02, z + nz * .02, 3, nx * 3, ny * 3 + 1, nz * 3, 1.6); };
  const _cs = carShot; carShot = function (V, x, y, z) { _cs(V, x, y, z); const dx = x - V.x, dz = z - V.z, l = Math.hypot(dx, dz) || 1; emit('spark', x, y, z, 9, dx / l * 3.5, 1.5, dz / l * 3.5, 2.2); };
  const _sh = shatter; shatter = function (pn, x, y, z) { const was = pn.broken; _sh(pn, x, y, z); if (was || !pn.box) return; const b = pn.box, thinX = b.x1 - b.x0 < b.z1 - b.z0; for (let i = 0; i < 16; i++) debris('glass', lerp(b.x0, b.x1, Math.random()), lerp(b.y0, b.y1, Math.random()), lerp(b.z0, b.z1, Math.random()), 1, .055, 1.5, thinX ? rand(-1, 1) : 0, 0, thinX ? 0 : rand(-1, 1), [0xd8ecf2, 0xc3dde6]); };
  const _dc = deformCar; deformCar = function (V, dx, dz, k, hy) { _dc(V, dx, dz, k, hy); if (hy != null || !(k > 6) || V.fxT > G.time) return; V.fxT = G.time + .3; const l = Math.hypot(dx, dz) || 1, r = (V.l || 4.6) * .45, x = V.x + dx / l * r, z = V.z + dz / l * r, y = (V.y || 0) + .55, q = clamp(k / 14, .4, 1.6);
    emit('spark', x, y, z, Math.round(16 * q), dx / l * 3, 2.5, dz / l * 3, 4); emit('dust', x, y - .3, z, Math.round(5 * q), 0, .5, 0, 1.4, 1.8); const pc = V.color != null ? V.color : 0x55595e; debris('metal', x, y, z, Math.round(5 * q), .11, 3.4, dx / l * .6, .5, dz / l * .6, [pc, 0x1c1e20, 0x2a2d30]); debris('glass', x, y + .3, z, Math.round(8 * q), .03, 3, dx / l * .5, .4, dz / l * .5, [0xe8f0f2, 0xff9a3c, 0xd43a2a]);
    if (V === PCAR && P.inCar && k > 9) hitStop(clamp(k * .005, .04, .09)); };
  const _mz = muzzle; muzzle = function (x, y, z) { _mz(x, y, z); emit('gun', x, y, z, 2, 0, .3, 0, .4); if (Math.hypot(x - camera.position.x, z - camera.position.z) < 18) fxCasing(x, y, z, rand(0, TAU), true); };
  const _da = damageActor; damageActor = function (a, dmg, src) { const was = a && a.alive; _da(a, dmg, src); if (was && src === 'player') hitStop(!a.alive ? .06 : typeof SL !== 'undefined' && G.time - (SL.lastPunch || -9) < .3 ? .045 : 0); };
  const _aa = animateAvatar; animateAvatar = function (a, dt) { _aa(a, dt); if (a.alive && a.m && a.m.B) footIK(a, dt); };
  const _ul = updateLighting; updateLighting = function (x, y, z) { _ul(x, y, z); const n = performance.now(); spatTick(Math.min(.1, (n - (spatTick.t || n)) / 1000)); spatTick.t = n; }; }
