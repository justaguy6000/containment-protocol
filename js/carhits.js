'use strict';
// ======================================================================
//  Cars under fire, and how each one drives.
//   - a round is traced against the car's real body: every window it
//     touches bursts and it carries on through; the first metal it meets
//     gets a dent and a hole exactly there. Parked cars and the crowd's
//     traffic become real cars the moment they are hit.
//   - CARSPEC: top speed (m/s), pull, brakes and steering for every model
// ======================================================================
const CARSPEC = { /* top, acceleration, braking, steering */
  x_model3: [60, 14, 20, 1.1], kiri: [57, 12.5, 19, 1.15], interceptor: [55, 12, 19, 1.05], cop: [53, 11, 18, 1],
  negotiator: [48, 9.5, 17, 1], fairheaven: [45, 8.5, 16.5, 1], riverside: [47, 8.8, 15.5, .95], taxi: [43, 8, 15.5, .95], x_corolla: [42, 7.6, 16, 1.05], x_smart: [37, 7.4, 17.5, 1.3],
  x_cybertruck: [52, 12, 13, .85], x_escalade: [50, 9.5, 13.5, .85], shvan: [41, 6.6, 12.5, .82], ambulance: [43, 7, 12, .8],
  lct95: [32, 4.4, 8.5, .68], armored: [35, 4.8, 9, .66],
};
const CARTYPE = { sedan: 'fairheaven', police: 'cop', interceptor: 'interceptor', suv: 'x_escalade', van: 'shvan', swat: 'armored' };
function carSpec(V) { if (V._cs && V._csM === V.model) return V._cs; const q = V.golf ? [9, 9, 17, 1] : CARSPEC[V.type === 'interceptor' ? 'interceptor' : V.model && CARSPEC[V.model.name] ? V.model.name : CARTYPE[V.type] || 'fairheaven']; V._csM = V.model; return V._cs = { top: q[0], acc: q[1], brk: q[2], turn: q[3] }; }

// ---------- bullets ----------
/* was it a parked car's solid that stopped the round? then make that car a real one */
function carBehind(wr, best, hx, hz) {
  carBehind.V = null; if (!wr.box || !wr.box.car || best !== wr.t) return false; let V = VEH.find(v => !v.gone && v.cols && v.cols.includes(wr.box)); if (!V) { const s = STATIC_CARS.find(c => !c.taken && c.cols.includes(wr.box)); if (s) { V = realizeCar(s); if (V.model) setVehicleDetail(V, true); } } carBehind.V = V || null; return !!V;
}
function carShotRay(V, o, d, hx, hy, hz) { CARHIT.o = o; CARHIT.d = d; try { carShot(V, hx, hy, hz); } finally { CARHIT.o = CARHIT.d = CARHIT.at = null; } }
const _cbR = new THREE.Raycaster(), _cbO = new THREE.Vector3(), _cbD = new THREE.Vector3(), _cbP = new THREE.Vector3(), _cbN = new THREE.Vector3(), _cbQ = new THREE.Quaternion(), _cbZ = new THREE.Vector3(0, 0, 1), CARHOLES = [];
function carMeshes(V) { const L = []; for (const o of V.g.children) { if (!o.visible) continue; if (o.isMesh) { if (!o.userData.hole && !o.userData.blob) L.push(o); } else if (o === V.door || V.wheels.includes(o)) for (const q of o.children) if (q.isMesh && q.visible && !q.userData.hole) L.push(q); } return L; }
function carBullet(V, o, d) {
  const L = carMeshes(V); if (!L.length) return false; V.g.updateMatrixWorld(true); _cbR.set(_cbO.set(o.x, o.y, o.z), _cbD.set(d.x, d.y, d.z)); const H_ = _cbR.intersectObjects(L, false); if (!H_.length) return true; /* past it, between the wheels or over the bonnet */
  for (const h of H_) { const q = h.object, m = Array.isArray(q.material) ? q.material[0] : q.material; if (!q.visible) continue;
    if (q.userData.gc) { paneBreak(V, q, h.point); continue; }
    if (!V.model && isGlassMat(m) || V.model && V.near === false && isGlassMat(m)) { carGlass(V, 2, V.g.worldToLocal(_cbP.copy(h.point)).x, _cbP.z); continue; }
    if (q.parent !== V.g && V.wheels.includes(q.parent)) { emit('dust', h.point.x, h.point.y, h.point.z, 3, 0, .3, 0, .6); return true; }
    carDent(V, q, h, d); return true; }
  return true;
}
/* one window bursts: gone from its frame, the pieces fall inside and out */
function paneBreak(V, q, at) {
  q.userData.lv = 2; q.visible = false; V.glassLv = 2; V.glassHits = (V.glassHits || 0) + 1; const g = q.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, wp = new THREE.Vector3(); sfx('glass_break', V.x, V.z, 1, 50);
  for (let i = 0; i < 7; i++) { wp.set(lerp(b.min.x, b.max.x, Math.random()), lerp(b.min.y, b.max.y, Math.random()), lerp(b.min.z, b.max.z, Math.random())); q.localToWorld(wp); debris('glass', wp.x, wp.y, wp.z, 4, .04, 1.6, 0, .2, 0, [0xd8ecf2, 0xbfd8e0, 0xe8f4f6]); } puff(at.x, at.y, at.z, 0xcfe6f2, 4, 2.4);
}
let _holeM = null;
function holeMats() { if (_holeM) return _holeM; const mk = (n, f) => { const t = ctex(n, n, f); return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .5, metalness: .2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); };
  const ring = (x, c, r0, r1, a, b) => { const g = x.createRadialGradient(c, c, r0, c, c, r1); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.arc(c, c, r1, 0, TAU); x.fill(); };
  const metal = mk(128, (x, w) => { x.clearRect(0, 0, w, w); const c = w / 2; ring(x, c, 10, 62, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)'); x.lineWidth = 7; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(c, c, 44, .15 * Math.PI, .85 * Math.PI); x.stroke(); ring(x, c, 12, 25, 'rgba(205,208,212,1)', 'rgba(150,154,160,.0)'); x.fillStyle = '#b9bdc2'; x.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 15 : 21; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill(); x.fillStyle = '#050505'; x.beginPath(); x.arc(c, c, 11.5, 0, TAU); x.fill(); });
  const glass = mk(256, (x, w) => { x.clearRect(0, 0, w, w); const c = w / 2; ring(x, c, 30, 124, 'rgba(215,232,238,.75)', 'rgba(215,232,238,0)'); x.strokeStyle = 'rgba(245,252,255,.9)'; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + Math.random() * .2, r = 60 + Math.random() * 62; x.lineWidth = 1 + Math.random() * 1.6; x.beginPath(); x.moveTo(c + Math.cos(a) * 20, c + Math.sin(a) * 20); x.lineTo(c + Math.cos(a + .08) * r * .6, c + Math.sin(a + .08) * r * .6); x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); x.stroke(); } for (let r = 40; r < 110; r += 17) { x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, q = r + Math.random() * 7; x.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } x.stroke(); } x.fillStyle = '#07090a'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 24 : 42 + Math.random() * 8; x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } x.fill(); });
  return _holeM = { metal, glass, geo: new THREE.PlaneGeometry(1, 1) }; }
/* a dent in the sheet metal with the hole in the middle of it (or a starred hole, on the one car whose windows are painted on) */
function carDent(V, q, h, d) {
  const M = holeMats(), wn = _cbN.copy(h.face.normal).transformDirection(q.matrixWorld); if (wn.dot(_cbD) > 0) wn.negate(); const painted = V.model && V.model.name === 'x_model3' && Math.abs(wn.y) < .85, lp = V.g.worldToLocal(_cbP.copy(h.point)).clone(), win = painted && lp.y > .98 && lp.y < V.model.roofY - .1;
  const now = performance.now(), iq = _cbQ.copy(V.g.quaternion).invert(), ld = _cbD.clone().applyQuaternion(iq), ln = wn.clone().applyQuaternion(iq); let sink = 0;
  if (win) { V.glassHits = (V.glassHits || 0) + 1; sfx('glass_break', V.x, V.z, 1, 50); debris('glass', h.point.x, h.point.y, h.point.z, 14, .03, 1.8, wn.x, .2, wn.z, [0xd8ecf2, 0xbfd8e0]); }
  else { /* bending the body costs more than marking it, so a burst bends it a few times a second and marks it every time */
    if (now - (V.dentT || 0) > 110) { V.dentT = now; const B = CARHIT.at = { x: lp.x, z: lp.z, dx: ld.x * .7 - ln.x * .3, dy: ld.y * .7 - ln.y * .3, dz: ld.z * .7 - ln.z * .3 }; deformCar(V, h.point.x - V.x, h.point.z - V.z, 2.6, lp.y); CARHIT.at = null; q.geometry.boundingBox = null; const r = _cbR.intersectObject(q, false)[0]; sink = r ? Math.min(.14, Math.max(0, r.distance - h.distance)) : 0; for (const o of CARHOLES) if (o.parent === V.g) { const e = Math.hypot(o.position.x - lp.x, o.position.y - lp.y, o.position.z - lp.z); if (e < .4) { const f = (1 - e / .45) ** 2 * .08; o.position.x += B.dx * f; o.position.y += B.dy * f; o.position.z += B.dz * f; } } }
    else V.dmg = (V.dmg || 0) + 1.5;
    AU.tone(rand(1500, 2400), .05, 'square', .05); puff(h.point.x, h.point.y, h.point.z, 0xffd27a, 2, 3); }
  const s = win ? .62 : rand(.15, .2), o = new THREE.Mesh(M.geo, win ? M.glass : M.metal); o.userData.hole = o.userData.sharedGeo = true; o.scale.set(s, s, 1); o.quaternion.setFromUnitVectors(_cbZ, ln); o.position.copy(lp).addScaledVector(ld, sink).addScaledVector(ln, .006); o.renderOrder = 2; V.g.add(o); CARHOLES.push(o); if (CARHOLES.length > (QUALITY.tier === 'low' ? 70 : 160)) { const x = CARHOLES.shift(); if (x.parent) x.parent.remove(x); }
}
/* traffic further away is only a drawing until something happens to it: a round that reaches it makes it real */
function ambCarOnRay(o, d, max) {
  if (typeof AMB === 'undefined' || !AMB.cars || !AMB.group || !AMB.group.visible) return; let best = null, bt = max; for (const c of AMB.cars) { if (c.V || c.dead) continue; const x = c.x - o.x, z = c.z - o.z, t = x * d.x + z * d.z; if (t < 0 || t > bt + 4 || t > 160 || Math.abs(x * d.z - z * d.x) > 3) continue; const k = Math.cos(c.h), s = Math.sin(c.h), px = -x * k + z * s, pz = -x * s - z * k, vx = d.x * k - d.z * s, vz = d.x * s + d.z * k; let a = 0, b = bt; for (const [p, v, r0, r1] of [[px, vx, -.95, .95], [pz, vz, -2.4, 2.4], [o.y, d.y, 0, 1.5]]) { if (Math.abs(v) < 1e-6) { if (p < r0 || p > r1) { a = 1e9; } continue; } let u = (r0 - p) / v, w = (r1 - p) / v; if (u > w) [u, w] = [w, u]; a = Math.max(a, u); b = Math.min(b, w); } if (a < b && a < bt) { bt = a; best = c; } }
  if (best) { ambPromoteCar(best); const V = best.V; if (V) { V.g.visible = true; if (V.model) setVehicleDetail(V, true); } }
}
{ const _ds = doShot; doShot = function (o, d, w, mz) { const r = raycast(o.x, o.y, o.z, d.x, d.y, d.z, 160); ambCarOnRay(o, d, r.box ? r.t : 160); return _ds(o, d, w, mz); }; }

// ---------- the speedometer (bottom right while you drive); the same dial in every car ----------
const SPEEDO = { c: null, face: null, last: '' };
function speedoFace() {
  const c = document.createElement('canvas'); c.width = c.height = 340; const x = c.getContext('2d'), at = k => (.75 + k / 260 * 1.5) * Math.PI; x.translate(170, 170);
  x.fillStyle = 'rgba(8,10,12,.78)'; x.beginPath(); x.arc(0, 0, 166, 0, TAU); x.fill(); x.lineWidth = 4; x.strokeStyle = '#5b636a'; x.stroke();
  for (let k = 0; k <= 260; k += 10) { const a = at(k), big = k % 20 === 0; x.strokeStyle = big ? '#f2f5f7' : '#8d969d'; x.lineWidth = big ? 5 : 2.5; x.beginPath(); x.moveTo(Math.cos(a) * 156, Math.sin(a) * 156); x.lineTo(Math.cos(a) * (big ? 136 : 145), Math.sin(a) * (big ? 136 : 145)); x.stroke(); }
  x.fillStyle = '#f2f5f7'; x.font = '600 25px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let k = 0; k <= 260; k += 20) { const a = at(k); x.fillText(k, Math.cos(a) * 115, Math.sin(a) * 115); }
  return c;
}
function speedoTick() {
  let c = SPEEDO.c; if (!c) { c = SPEEDO.c = document.createElement('canvas'); c.id = 'speedo'; c.width = c.height = 340; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Speedometer'); c.hidden = true; $('br').insertBefore(c, $('wname')); }
  const V = G && P.inCar && P.alive ? PCAR : null; if (c.hidden !== !V) { c.hidden = !V; SPEEDO.last = ''; } if (!V) return;
  const kmh = Math.abs(V.v || 0) * 3.6, fuel = clamp(V.fuel != null ? V.fuel : 1, 0, 1), key = kmh.toFixed(0) + '|' + fuel.toFixed(2); if (key === SPEEDO.last) return; SPEEDO.last = key;
  const x = c.getContext('2d'), a = (.75 + Math.min(260, kmh) / 260 * 1.5) * Math.PI; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 340, 340); x.drawImage(SPEEDO.face || (SPEEDO.face = speedoFace()), 0, 0); x.translate(170, 170);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '700 58px "Barlow Condensed", Arial'; x.fillText(Math.round(kmh), 0, 62); x.fillStyle = '#c5cbd0'; x.font = '500 21px "Barlow Condensed", Arial'; x.fillText('km/h', 0, 96);
  x.fillStyle = '#3a4046'; x.fillRect(-34, 126, 68, 8); x.fillStyle = fuel < .15 ? '#ff5a4a' : '#e8b84a'; x.fillRect(-34, 126, 68 * fuel, 8); x.fillStyle = '#c5cbd0'; x.font = '600 18px "Barlow Condensed", Arial'; x.fillText('E', -46, 130); x.fillText('F', 46, 130);
  x.strokeStyle = '#ff5a2a'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-Math.cos(a) * 20, -Math.sin(a) * 20); x.lineTo(Math.cos(a) * 132, Math.sin(a) * 132); x.stroke(); x.fillStyle = '#1b1f23'; x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.fill(); x.strokeStyle = '#7b848b'; x.lineWidth = 3; x.stroke();
}
{ const _do = drawOverlay; drawOverlay = function () { const r = _do.apply(this, arguments); speedoTick(); return r; }; }
