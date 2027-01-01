'use strict';
// ======================================================================
//  The "they got away" ending: a cinematic in its own downtown scene.
//  Aerial approach → semi truck stops in an intersection → driver bails →
//  explosion (flash, fireball, shockwave, bursting windows, debris,
//  slow motion) → smoke column → black → GAME OVER.
// ======================================================================
const CUT = { on: false, t: 0, scene: null, cam: null, objs: {}, parts: [], ts: 1 };

function truckEnding(then) {
  if (CUT.on || G.ended) return; CUT.then = then || null; /* 'after': the in-game blast and the Aftermath follow the cutscene */
  closeUI(); try { document.exitPointerLock(); } catch (e) {}
  AU.stopAll && AU.stopAll(); G.paused = false; $('hud').hidden = true; $('pause').hidden = true;
  buildCutScene(); CUT.on = true; CUT.t = 0; CUT.ts = 1; CUT.boom = false; CUT.ended = false;
  const bars = document.createElement('div'); bars.id = 'cinebars'; bars.innerHTML = '<i></i><i></i><b id="cineflash"></b><p id="cinecap"></p>'; document.body.appendChild(bars);
  cutAudio('start');
}

// ---------- scene ----------
function buildCutScene() {
  const S = new THREE.Scene(); CUT.scene = S; CUT.parts = []; const O = CUT.objs = {};
  S.background = lin(0xc9b8a2); S.fog = new THREE.FogExp2(lin(0xcdb9a0), .0032);
  if (buildWorld.env) S.environment = buildWorld.env;
  if (buildWorld.skyTex) { const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ map: buildWorld.skyTex, side: THREE.BackSide, fog: false, color: lin(0xffd2a6) })); sky.rotation.y = 2.2; S.add(sky); }
  const sun = new THREE.DirectionalLight(lin(0xffc58a), 3.2); sun.position.set(-260, 120, -180); S.add(sun);
  if (QUALITY.cur !== 'low' && QUALITY.cur !== 'potato') { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -120; sc.right = sc.top = 120; sc.near = 10; sc.far = 700; sun.shadow.bias = -.0004; }
  S.add(new THREE.HemisphereLight(lin(0xbcd0ff), lin(0x6a5a4a), 1.25));
  const box = (w, h, d, mat, x, y, z, sh) => { const m = new THREE.Mesh(boxGeo(w, h, d, 4), mat); m.position.set(x, y + h / 2, z); m.castShadow = !!sh; m.receiveShadow = true; S.add(m); return m; };
  // roads, intersection, sidewalks, crosswalks
  const road = MAT.road || lam(0x3a3c40), side = MAT.sidewalk || lam(0x9a968c);
  const g1 = new THREE.Mesh(new THREE.PlaneGeometry(1400, 22), road); g1.rotation.x = -Math.PI / 2; g1.receiveShadow = true; S.add(g1);
  const g2 = g1.clone(); g2.rotation.z = Math.PI / 2; S.add(g2);
  const asph = MAT.asphalt || road; { const gnd = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), asph); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.02; gnd.receiveShadow = true; S.add(gnd); }
  // a real downtown grid: avenues at x = 0 / z = 0, cross streets every 90 m, a sidewalk block between each
  const LINES = [-360, -270, -180, -90, 0, 90, 180, 270, 360];
  const prevScene = scene, prevST = STATIC_CARS.length; scene = S; // batch the city into a handful of meshes
  for (let i = 0; i < LINES.length - 1; i++) for (let j = 0; j < LINES.length - 1; j++) { const a = LINES[i] + (LINES[i] === 0 ? 11 : 7), b = LINES[i + 1] - (LINES[i + 1] === 0 ? 11 : 7), c = LINES[j] + (LINES[j] === 0 ? 11 : 7), d = LINES[j + 1] - (LINES[j + 1] === 0 ? 11 : 7); sbox((a + b) / 2, -.05, (c + d) / 2, b - a, .18, d - c, side, false, 4); }
  const white = lam(0xeeeeea, { roughness: .6 });
  for (let i = -4; i <= 4; i++) for (const [ax, sgn] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const off = sgn * 14; const m = new THREE.Mesh(new THREE.BoxGeometry(ax ? 3.6 : .6, .02, ax ? .6 : 3.6), white); m.position.set(ax ? off : i * 1.25, .02, ax ? i * 1.25 : off); S.add(m); }
  for (let z = 20; z < 600; z += 9) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.18, .02, 4), lam(0xd9b23a)); m.position.set(s * .25, .02, z * (s > 0 ? 1 : -1)); S.add(m); }
  // skyscrapers: glass curtain walls with lit and unlit windows
  const towerTex = (tint, lit) => { const t = ctex(256, 512, (x, w, h) => { x.fillStyle = tint; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { const on = Math.random() < lit; x.fillStyle = on ? `rgba(255,${200 + Math.random() * 40 | 0},${140 + Math.random() * 60 | 0},.9)` : `rgba(${20 + Math.random() * 30 | 0},${30 + Math.random() * 30 | 0},${45 + Math.random() * 30 | 0},.95)`; x.fillRect(c * 32 + 2, r * 32 + 3, 28, 26); } x.fillStyle = 'rgba(200,205,210,.5)'; for (let r = 0; r <= 16; r++) x.fillRect(0, r * 32, w, 2); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const tmats = [['#3d4a57', .12], ['#55606a', .08], ['#2a3540', .15], ['#6a6258', .1]].map(([c, l]) => new THREE.MeshStandardMaterial({ map: towerTex(c, l), roughness: .18, metalness: .65, envMapIntensity: 1.1 }));
  O.towers = []; O.windows = [];
  const towers = [[38, 36, 30, 30, 210], [-40, 38, 34, 28, 170], [40, -40, 28, 34, 240], [-38, -42, 30, 30, 190], [42, 96, 32, 40, 140], [-44, 100, 36, 36, 160], [44, -110, 30, 36, 180], [-46, -104, 34, 30, 150], [100, 40, 40, 30, 120], [-100, -36, 40, 34, 130], [-104, 44, 36, 40, 110], [104, -44, 34, 34, 125]];
  const photo = MAT.towers && MAT.towers.length ? MAT.towers : tmats;
  const podium = [MAT.granite, MAT.precast, lam(0x2b2f33, { roughness: .4 })];
  for (let i = 0; i < LINES.length - 1; i++) for (let j = 0; j < LINES.length - 1; j++) {
    const bx0 = LINES[i] + (LINES[i] === 0 ? 11 : 7) + 3, bx1 = LINES[i + 1] - (LINES[i + 1] === 0 ? 11 : 7) - 3, bz0 = LINES[j] + (LINES[j] === 0 ? 11 : 7) + 3, bz1 = LINES[j + 1] - (LINES[j + 1] === 0 ? 11 : 7) - 3;
    const near = Math.hypot((bx0 + bx1) / 2, (bz0 + bz1) / 2), hero = Math.abs((bx0 + bx1) / 2) < 110 && Math.abs((bz0 + bz1) / 2) < 140;
    // split the block into 2–4 lots, each a tower on a podium; the blocks right at the blast hold the hero towers instead
    const nx = Math.random() < .5 ? 2 : 1, nz = 2, lw = (bx1 - bx0) / nx, ld = (bz1 - bz0) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const cx = bx0 + lw * (a + .5), cz = bz0 + ld * (b + .5); if (hero && towers.some(t => Math.abs(t[0] - cx) < t[2] / 2 + lw / 2 && Math.abs(t[1] - cz) < t[3] / 2 + ld / 2)) continue;
      const h = (near < 200 ? rand(90, 230) : near < 330 ? rand(60, 170) : rand(40, 120)) * (Math.random() < .15 ? .5 : 1), w = lw - rand(1, 4), d = ld - rand(1, 4), m = pick(photo);
      sbox(cx, 0, cz, w + .6, 8, d + .6, pick(podium), false, 4); sbox(cx, 8, cz, w, h - 8, d, m, false, 8);
      if (h > 120 && Math.random() < .6) { sbox(cx, h, cz, w * .7, rand(8, 20), d * .7, m, false, 8); }
      sbox(cx, h - .4, cz, w + .5, .8, d + .5, MAT.galv || MAT.precast, false, 2);
    }
  }
  for (const [x, z, w, d, h] of towers) { const m = box(w, h, d, tmats[O.towers.length % 4], x, 0, z, true); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6 / 4, uv.getY(i) * 2.6 / 4 * .55); O.towers.push({ m, x, z, w, d, h }); box(w + 1.2, 6, d + 1.2, lam(0x2b2f33), x, 0, z); }
  // street furniture: lamp posts, traffic lights
  const pole = lam(0x2a2d30, { metalness: .6, roughness: .4 });
  for (const [x, z] of [[13, 13], [-13, 13], [13, -13], [-13, -13]]) { box(.3, 6.5, .3, pole, x, 0, z); const arm = box(5, .25, .25, pole, x - Math.sign(x) * 2.5, 6.3, z); const L = box(.5, .8, .4, lam(0xd8a21c), x - Math.sign(x) * 4.8, 5.4, z); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color: [0x401010, 0x403010, 0x30ff60][i], toneMapped: false })); b.position.set(x - Math.sign(x) * 4.8, 6.05 - i * .25, z + .21); S.add(b); } }
  for (let z = -300; z <= 300; z += 32) for (const s of [-1, 1]) if (Math.abs(z) > 20) { box(.18, 8, .18, pole, s * 12.4, 0, z); box(1.6, .15, .3, pole, s * 11.7, 7.9, z); }
  // parked and stopped cars
  O.cars = [];
  const car = (type, x, z, h) => { const V = makeVehicle(type, pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0xc9a227, 0xe8e8e6])); if (V.g.parent) V.g.parent.remove(V.g); V.g.position.set(x, 0, z); V.g.rotation.y = h; S.add(V.g); O.cars.push({ g: V.g, vx: 0, vy: 0, vz: 0, spin: 0, x, z }); return V; };
  for (const [x, z, h] of [[-4, 26, Math.PI], [-4, 34, Math.PI], [4, -28, 0], [26, -4, -Math.PI / 2], [34, -4, -Math.PI / 2], [-26, 4, Math.PI / 2], [-9.3, 52, 0], [9.3, -60, 0], [9.3, 70, Math.PI], [-9.3, -80, Math.PI], [60, 9.3, Math.PI / 2], [-70, -9.3, -Math.PI / 2]]) car(pick(['sedan', 'sedan', 'suv', 'van']), x, z, h);
  // jammed traffic on both avenues and the cross streets, plus parked cars at the kerbs (static, batched)
  const paint = MAT.paint || [lam(0x888888)];
  for (let x = -350; x <= 350; x += rand(5.6, 7.5)) for (const lane of [-7.5, -3.6, 3.6, 7.5]) { if (Math.abs(x) < 24 || Math.random() < .28) continue; streetCar(x + rand(-.6, .6), lane + rand(-.3, .3), lane < 0 ? Math.PI / 2 : -Math.PI / 2, pick(paint), false); }
  for (let z = -350; z <= 350; z += rand(5.6, 7.5)) for (const lane of [-7.5, -3.6, 3.6, 7.5]) { if (Math.abs(z) < 24 || Math.random() < .3 || (z > 0 && Math.abs(lane) < 4)) continue; streetCar(lane + rand(-.3, .3), z + rand(-.6, .6), lane > 0 ? 0 : Math.PI, pick(paint), false); }
  for (const L of [-270, -180, -90, 90, 180, 270]) for (let t = -340; t <= 340; t += rand(6, 9)) { if (Math.abs(t) < 20 || Math.random() < .45) continue; if (Math.random() < .5) streetCar(L + 4.6, t, 0, pick(paint), false); else streetCar(t, L + 4.6, Math.PI / 2, pick(paint), false); }
  flushBatches(S); scene = prevScene; STATIC_CARS.length = prevST;
  // people: a packed lunchtime sidewalk crowd that scatters when it goes off
  O.peds = [];
  try { if (ASSETS.ok) for (let i = 0; i < 40; i++) {
    const fem = Math.random() < .45, avn = pickAvatar('civilian', fem, {}); if (!avn) break; const m = makeAvatar(avn, LOOKS.civilian); if (m.g.parent) m.g.parent.remove(m.g); S.add(m.g);
    const along = Math.random() < .5, sgn = Math.random() < .5 ? 1 : -1, off = sgn * rand(12.5, 16.5), t = (Math.random() < .5 ? 1 : -1) * rand(18, 150), dir = Math.random() < .5 ? 1 : -1;
    const x = along ? off : t, z = along ? t : off; m.g.position.set(x, .13, z); m.g.rotation.y = along ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    setAvState(m, 'walk', rand(.9, 1.1)); m.mixer.update(rand(0, 2)); O.peds.push({ m, vx: along ? 0 : dir * 1.3, vz: along ? dir * 1.3 : 0, run: false });
  } } catch (e) { console.warn(e); }
  // the semi truck: cab + 13.5 m trailer
  const T = new THREE.Group(); O.truck = T; S.add(T);
  const red = lam(0x7c1c18, { metalness: .5, roughness: .35 }), chrome = MAT.chrome || lam(0xdddddd, { metalness: 1, roughness: .15 }), black = lam(0x141414), tglass = lam(0x101820, { metalness: .8, roughness: .05 });
  const tb = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(boxGeo(w, h, d, 2), mat); m.position.set(x, y, z); m.castShadow = true; T.add(m); return m; };
  tb(2.5, 1.9, 2.4, red, 0, 1.95, 8.2); tb(2.45, 1.0, 1.6, red, 0, 1.4, 9.95); tb(2.3, .9, .08, tglass, 0, 2.55, 9.42); tb(2.2, .8, .06, chrome, 0, 1.25, 10.78); tb(2.5, .3, 3.6, black, 0, .7, 8.6);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 2.6, 10), chrome); st.position.set(s * 1.3, 3.2, 7.1); T.add(st); }
  O.door = tb(.06, 1.2, 1.1, red, 1.27, 2.0, 8.6);
  const trailer = new THREE.MeshStandardMaterial({ map: ctex(512, 128, (x, w, h) => { x.fillStyle = '#e9e7e2'; x.fillRect(0, 0, w, h); x.fillStyle = '#9aa3ab'; for (let i = 0; i < 24; i++) x.fillRect(i * 22, 0, 2, h); x.fillStyle = '#2a4f8f'; x.font = '700 44px Arial'; x.fillText('NORTHLINE FREIGHT', 40, 80); }), roughness: .55 });
  tb(2.6, 3.0, 13.5, trailer, 0, 2.7, -.6); tb(2.4, .3, 13.5, black, 0, 1.05, -.6);
  const wg = new THREE.CylinderGeometry(.52, .52, .35, 18); wg.rotateZ(Math.PI / 2); O.wheels = [];
  for (const z of [9.6, 7.0, 5.8, -4.6, -5.8]) for (const s of [-1, 1]) { const m = new THREE.Mesh(wg, MAT.rubber || black); m.position.set(s * 1.15, .52, z); m.castShadow = true; T.add(m); O.wheels.push(m); }
  if (ASSETS.semi) { for (const ch of T.children) ch.visible = false; const sm = new THREE.Group(); for (const p of ASSETS.semi) { const q = p.mat, mat = new THREE.MeshStandardMaterial({ map: q.map, normalMap: q.normalMap, roughnessMap: q.roughnessMap, roughness: .6, metalness: .2, alphaTest: .45, side: THREE.DoubleSide, envMapIntensity: 1 }); const m = new THREE.Mesh(p.geo, mat); m.castShadow = true; sm.add(m); } /* a fresh material: the imported one renders black in this scene */ sm.position.z = 10.9 - 9; T.add(sm); } // the real truck (Sketchfab)
  T.position.set(0, 0, 420); T.rotation.y = Math.PI; // rolling down the avenue, cab first
  // the driver
  O.driver = null;
  try { const avn = ASSETS.ok ? pickAvatar('robber', false, {}) : null; if (avn) { const m = makeAvatar(avn, LOOKS.robber); if (m.g.parent) m.g.parent.remove(m.g); S.add(m.g); m.g.visible = false; O.driver = m; } } catch (e) {}
  // light from the fire (after the blast)
  O.fireL = new THREE.PointLight(lin(0xff8a3a), 0, 260, 1.6); O.fireL.position.set(0, 12, 0); S.add(O.fireL);
  // particle pools
  const soft = ctex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const puffT = ctex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < 14; i++) { const cx = 64 + rand(-26, 26), cy = 64 + rand(-26, 26), r = rand(18, 40), g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); } });
  CUT.tex = { soft, puffT };
  O.ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 64), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); O.ring.rotation.x = -Math.PI / 2; O.ring.position.y = .6; S.add(O.ring);
  O.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); S.add(O.dome);
  const cam = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .2, 2500); CUT.cam = cam;
}
function cutPart(o) { // { kind, x,y,z, vx,vy,vz, life, size, grow, color, opacity, additive, gravity, drag }
  const mat = new THREE.SpriteMaterial({ map: o.puff ? CUT.tex.puffT : CUT.tex.soft, color: o.color, transparent: true, depthWrite: false, opacity: o.opacity, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !o.additive, fog: false }); // the game's custom height fog doesn't apply to sprites
  const s = new THREE.Sprite(mat); s.position.set(o.x, o.y, o.z); s.scale.setScalar(o.size); s.material.rotation = rand(0, TAU); CUT.scene.add(s);
  CUT.parts.push(Object.assign({ s, t: 0, op0: o.opacity }, o));
}
function cutDebris(x, y, z, vx, vy, vz, sz, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * rand(.3, 1), sz * rand(.5, 1.5)), mat); m.position.set(x, y, z); m.castShadow = true; CUT.scene.add(m); CUT.parts.push({ mesh: m, t: 0, life: 9, vx, vy, vz, gravity: 9.8, drag: .995, spinX: rand(-6, 6), spinZ: rand(-6, 6) }); }

// ---------- timeline ----------
const SHOTS = [ // [start, end, camera(t) -> [px,py,pz, lx,ly,lz], fov]
  [0, 6, u => [lerp(-6, -3, u), lerp(260, 150, u), lerp(-300, -150, u), 0, 0, lerp(180, 60, u)], 40],
  [6, 11.5, u => [7.5, 1.1, -16 + u * 2, lerp(-2, 0, u), lerp(2.6, 2.2, u), lerp(30, 4, u)], 30],
  [11.5, 14.6, u => [lerp(-15, -12, u), lerp(2.2, 2.6, u), lerp(-20, -17, u), -1.5, 2.0, -8.4], 34],
  [14.6, 21.5, u => [lerp(-6, -9, u), lerp(7, 10, u), lerp(-98, -92, u), 0, lerp(8, 34, u), 0], 44],
  [21.5, 28, u => [lerp(-4, 4, u), lerp(70, 135, u), lerp(-150, -260, u), 0, lerp(35, 70, u), 0], 42],
];
const BOOM_T = 16.2;
function updateCut(dt) {
  const O = CUT.objs; CUT.t += dt * CUT.ts; const t = CUT.t, D = dt * CUT.ts;
  // slow motion right after the blast
  CUT.ts = t > BOOM_T && t < BOOM_T + 1.6 ? .32 : 1;
  // truck: rolls in, brakes, stops in the middle of the intersection
  const T = O.truck, stopZ = 0;
  if (t < 10.5) { const k = Math.min(1, t / 10.5), e = 1 - Math.pow(1 - k, 2.2); T.position.z = lerp(420, stopZ, e); for (const w of O.wheels) w.rotation.x += D * (1 - e) * 28; }
  if (t > 9.4 && !CUT.brake) { CUT.brake = true; cutAudio('brake'); }
  // driver bails out and runs off
  if (t > 11.8 && O.driver) { const m = O.driver; if (!m.g.visible) { m.g.visible = true; m.g.position.set(-2.2, 0, -8.6); } O.door.rotation.y = -Math.min(1.3, (t - 11.8) * 3); m.g.rotation.y = -Math.PI / 2 - .3; if (t > 12.3) { m.g.position.x -= D * 5.2; m.g.position.z -= D * 1.4; setAvState(m, 'run', 1.3); } else setAvState(m, 'idle', 1); m.mixer.update(D); }
  if (t > 13.2 && t < 16 && Math.floor(t * 2) !== Math.floor((t - D) * 2)) cutAudio('beep');
  for (const p of O.peds || []) { const g = p.m.g;
    if (CUT.boom && !p.run) { p.run = true; const d = Math.hypot(g.position.x, g.position.z) || 1; p.vx = g.position.x / d * rand(4.5, 6.5); p.vz = g.position.z / d * rand(4.5, 6.5); g.rotation.y = Math.atan2(p.vx, p.vz); setAvState(p.m, 'run', 1.3); }
    g.position.x += p.vx * D; g.position.z += p.vz * D; p.m.mixer.update(D); }
  // the explosion
  if (t >= BOOM_T && !CUT.boom) cutBoom();
  if (CUT.boom) {
    const bt = t - BOOM_T;
    O.ring.scale.setScalar(1 + bt * 140); O.ring.material.opacity = Math.max(0, .9 - bt * 1.2);
    O.dome.scale.setScalar(Math.min(22, 4 + bt * 80)); O.dome.position.set(0, 4 + bt * 2, 0); O.dome.material.opacity = Math.max(0, .45 - bt * 1.6);
    O.fireL.intensity = Math.max(0, (bt < .3 ? 14 : 7 * Math.exp(-(bt - .3) * .3)) * (.8 + Math.random() * .4));
    // keep the fire and smoke column fed
    if (bt < 12 && Math.random() < D * 30) cutPart({ puff: true, x: rand(-6, 6), y: rand(4, 10), z: rand(-6, 6), vx: rand(-.8, .8) + .6, vy: rand(9, 15), vz: rand(-.8, .8), life: rand(9, 13), size: rand(9, 15), grow: 3.5, color: new THREE.Color().setHSL(.06, .1, rand(.1, .22)), opacity: .9, drag: .995 });
    if (bt < 7 && Math.random() < D * 9) cutPart({ x: rand(-4, 4), y: rand(1, 4), z: rand(-4, 4), vx: rand(-1.5, 1.5), vy: rand(3, 6), vz: rand(-1.5, 1.5), life: rand(.8, 1.6), size: rand(3, 6), grow: 1.5, color: new THREE.Color(1, rand(.25, .45), .05), opacity: .5, additive: true, drag: .97 });
    for (const c of O.cars) if (c.vy || c.vx) { c.g.position.x += c.vx * D; c.g.position.y = Math.max(0, c.g.position.y + c.vy * D); c.g.position.z += c.vz * D; c.vy -= 9.8 * D; c.g.rotation.x += c.spin * D; c.g.rotation.z += c.spin * .6 * D; if (c.g.position.y <= 0 && c.vy < 0) { c.vx *= .5; c.vz *= .5; c.vy = 0; c.spin *= .3; } }
  }
  // particles
  for (let i = CUT.parts.length - 1; i >= 0; i--) {
    const p = CUT.parts[i]; p.t += D; const u = p.t / p.life;
    if (u >= 1) { const q = p.s || p.mesh; if (q.parent) q.parent.remove(q); CUT.parts.splice(i, 1); continue; }
    p.vy -= (p.gravity || 0) * D; const dr = Math.pow(p.drag || 1, D * 60); p.vx *= dr; p.vy *= dr; p.vz *= dr;
    const o = p.s || p.mesh; o.position.x += p.vx * D; o.position.y += p.vy * D; o.position.z += p.vz * D;
    if (p.mesh) { if (o.position.y < .1) { o.position.y = .1; p.vy *= -.25; p.vx *= .6; p.vz *= .6; p.spinX *= .5; } o.rotation.x += p.spinX * D; o.rotation.z += p.spinZ * D; }
    else { o.scale.setScalar(p.size + p.grow * p.t * (p.size * .3)); o.material.opacity = p.op0 * (1 - u) * Math.min(1, p.t * 8); }
  }
  // camera
  const sh = SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh[0]) / (sh[1] - sh[0]), 0, 1), e = u * u * (3 - 2 * u), c = sh[2](e);
  const cam = CUT.cam; cam.fov = sh[3]; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  let shake = 0; if (CUT.boom) { const bt = t - BOOM_T; shake = bt < 2.5 ? (2.5 - bt) * .5 : 0; }
  cam.position.set(c[0] + rand(-shake, shake), c[1] + rand(-shake, shake) * .6, c[2] + rand(-shake, shake)); cam.lookAt(c[3], c[4], c[5]);
  // captions / fades
  const cap = $('cinecap'); if (cap) cap.textContent = t < 5 ? 'Downtown — 4 minutes after the robbers went to ground' : '';
  if (t > 26.2 && !CUT.ended) { CUT.ended = true; const fl = $('cineflash'); fl.style.transition = 'opacity 1.6s'; fl.style.background = '#000'; fl.style.opacity = 1; setTimeout(cutFinish, 1800); }
}
function cutBoom() {
  CUT.boom = true; const O = CUT.objs; O.truck.visible = false; cutAudio('boom');
  const fl = $('cineflash'); fl.style.transition = 'none'; fl.style.background = '#fff6e0'; fl.style.opacity = 1; requestAnimationFrame(() => { fl.style.transition = 'opacity 1.4s'; fl.style.opacity = 0; });
  // fireball
  for (let i = 0; i < 26; i++) { const a = rand(0, TAU), up = rand(.1, 1), sp = rand(8, 22); cutPart({ x: 0, y: 3, z: 0, vx: Math.cos(a) * sp * (1 - up * .5), vy: up * sp * 1.1, vz: Math.sin(a) * sp * (1 - up * .5), life: rand(1.2, 2.4), size: rand(6, 11), grow: 2, color: new THREE.Color(1, rand(.5, .8), rand(.15, .3)), opacity: .55, additive: true, drag: .93 }); }
  for (let i = 0; i < 45; i++) { const a = rand(0, TAU), up = rand(.15, 1), sp = rand(6, 18); cutPart({ puff: true, x: 0, y: 3, z: 0, vx: Math.cos(a) * sp * (1 - up * .5), vy: up * sp, vz: Math.sin(a) * sp * (1 - up * .5), life: rand(1.6, 3), size: rand(7, 13), grow: 2.4, color: new THREE.Color(1, rand(.28, .5), rand(.04, .12)), opacity: .95, drag: .93 }); } // the orange body of the fireball
  for (let i = 0; i < 40; i++) { const a = rand(0, TAU), sp = rand(4, 14); cutPart({ puff: true, x: 0, y: 2, z: 0, vx: Math.cos(a) * sp, vy: rand(2, 9), vz: Math.sin(a) * sp, life: rand(6, 11), size: rand(8, 16), grow: 3, color: new THREE.Color().setHSL(.07, .2, rand(.1, .25)), opacity: .85, drag: .97 }); }
  // dust skirt racing along the street
  for (let i = 0; i < 50; i++) { const ax = Math.random() < .5, s = Math.random() < .5 ? 1 : -1, sp = rand(20, 55); cutPart({ puff: true, x: 0, y: 1, z: 0, vx: ax ? s * sp : rand(-3, 3), vy: rand(.5, 2), vz: ax ? rand(-3, 3) : s * sp, life: rand(3, 6), size: rand(5, 9), grow: 2.5, color: new THREE.Color().setHSL(.08, .15, rand(.45, .6)), opacity: .6, drag: .95 }); }
  // debris: twisted metal and chunks of trailer
  const mets = [lam(0x7c1c18), lam(0x2a2a2a), lam(0xe9e7e2), lam(0x555555)];
  for (let i = 0; i < 90; i++) { const a = rand(0, TAU), sp = rand(10, 45); cutDebris(rand(-1, 1), rand(1, 3), rand(-4, 4), Math.cos(a) * sp, rand(5, 30), Math.sin(a) * sp, rand(.2, 1.1), pick(mets)); }
  // windows burst out of the nearest towers: glinting shards falling down their faces
  for (const tw of O.towers.slice(0, 4)) {
    for (let i = 0; i < 110; i++) {
      const side = Math.abs(tw.x) > Math.abs(tw.z) ? 0 : 1, fx = side ? rand(tw.x - tw.w / 2, tw.x + tw.w / 2) : tw.x - Math.sign(tw.x) * tw.w / 2, fz = side ? tw.z - Math.sign(tw.z) * tw.d / 2 : rand(tw.z - tw.d / 2, tw.z + tw.d / 2), fy = rand(2, 55);
      cutPart({ x: fx, y: fy, z: fz, vx: side ? rand(-2, 2) : -Math.sign(tw.x) * rand(3, 9), vy: rand(-1, 3), vz: side ? -Math.sign(tw.z) * rand(3, 9) : rand(-2, 2), life: rand(2.5, 5), size: rand(.25, .7), grow: 0, color: new THREE.Color(.75, .85, .95), opacity: .9, additive: true, gravity: 9.8 });
    }
  }
  // nearby cars are thrown
  for (const c of O.cars) { const d = Math.hypot(c.x, c.z); if (d < 45) { const f = (45 - d) / 45; c.vx = c.x / d * 18 * f; c.vz = c.z / d * 18 * f; c.vy = 10 * f; c.spin = rand(-4, 4) * f; } }
}
function cutFinish() {
  CUT.on = false; const b = $('cinebars'); if (b) b.remove();
  if (CUT.scene) { CUT.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); CUT.scene = null; }
  AU.stopAll && AU.stopAll(); if (CUT.audio) { try { CUT.audio.forEach(n => n.stop && n.stop()); } catch (e) {} }
  if (CUT.then === 'after' && typeof aftermathStart === 'function') { /* back to you, wherever you are, as the blast reaches you */
    CUT.then = null; $('hud').hidden = false; G.paused = false; $('pause').hidden = true; aftermathStart();
    later(.5, () => toast(G.wasFired ? 'With you gone, nobody stopped the gunmen. Their truck bomb just went off downtown. Click to look around.' : 'Click to look around.', G.wasFired ? 6 : 3)); return; }
  if (CUT.then && CUT.then.fired) { const o = CUT.then.fired; CUT.then = null; endGame('lose', { mode: 'truck', afterCut: true, reason: `${o.reason} With you gone, nobody stopped the gunmen — four minutes later their truck bomb went off in the heart of downtown.` }, 0); return; }
  endGame('lose', { mode: 'truck', reason: 'The gunmen were never stopped. Four minutes after they went to ground, a freight truck packed with explosives detonated in the heart of downtown.' }, 0);
}
function renderCut() {
  const S = CUT.scene, cam = CUT.cam; if (!S) return;
  if (COMPOSER) {
    const rp = PASSES.render || PASSES.ssao; const s0 = rp.scene, c0 = rp.camera; rp.scene = S; rp.camera = cam; if (PASSES.ssao) { PASSES.ssao.scene = S; PASSES.ssao.camera = cam; }
    PASSES.vm.enabled = false; COMPOSER.render(); rp.scene = s0; rp.camera = c0; if (PASSES.ssao) { PASSES.ssao.scene = s0; PASSES.ssao.camera = c0; }
  } else { renderer.autoClear = true; renderer.render(S, cam); }
}

// ---------- synthesized sound ----------
function cutAudio(k) {
  const C = AU.ctx; if (!C) return; const out = AU.master, now = C.currentTime; CUT.audio = CUT.audio || [];
  const noise = (dur) => { const b = C.createBuffer(1, Math.ceil(C.sampleRate * dur), C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = C.createBufferSource(); s.buffer = b; return s; };
  if (k === 'start') { // city bed + diesel engine approaching
    const n = noise(30), f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = C.createGain(); g.gain.value = .06; n.connect(f); f.connect(g); g.connect(out); n.start(); CUT.audio.push(n);
    const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52; const og = C.createGain(); og.gain.setValueAtTime(.0, now); og.gain.linearRampToValueAtTime(.09, now + 9); og.gain.linearRampToValueAtTime(.02, now + 12); og.gain.linearRampToValueAtTime(0, now + 16); const lf = C.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 300; o.connect(lf); lf.connect(og); og.connect(out); o.start(); o.stop(now + 17); CUT.audio.push(o);
    for (let i = 0; i < 3; i++) AU.tone(rand(380, 460), .35, 'square', .02, rand(1, 6)); // distant horns
  }
  if (k === 'brake') { const n = noise(1.4), f = C.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const g = C.createGain(); g.gain.setValueAtTime(.18, now); g.gain.exponentialRampToValueAtTime(.001, now + 1.4); n.connect(f); f.connect(g); g.connect(out); n.start(); }
  if (k === 'beep') AU.tone(1900, .09, 'square', .05);
  if (k === 'boom') {
    const n = noise(6), f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, now); f.frequency.exponentialRampToValueAtTime(120, now + 4); const g = C.createGain(); g.gain.setValueAtTime(1.2, now); g.gain.exponentialRampToValueAtTime(.001, now + 6); n.connect(f); f.connect(g); g.connect(out); n.start();
    const o = C.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, now); o.frequency.exponentialRampToValueAtTime(22, now + 2.5); const og = C.createGain(); og.gain.setValueAtTime(1.4, now); og.gain.exponentialRampToValueAtTime(.001, now + 3.5); o.connect(og); og.connect(out); o.start(); o.stop(now + 3.6);
    for (let i = 0; i < 30; i++) AU.tone(rand(2500, 6000), .05, 'triangle', .02, rand(.6, 3.5)); // glass raining down
    for (let i = 0; i < 6; i++) { AU.tone(900, .25, 'square', .02, 4 + i * .5); AU.tone(700, .25, 'square', .02, 4.25 + i * .5); } // car alarms
  }
}
