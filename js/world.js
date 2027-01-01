'use strict';
// ================= scene & materials =================
let scene, camera, renderer;
const MAT = {}, TEX = {};
const DOORS = [], COVER = [], MAPR = [], SIGNS = [];
const H = 3.6; // interior wall height

function lam(color, o) { o = Object.assign({ roughness: .86, metalness: 0 }, o || {}); return new THREE.MeshStandardMaterial(Object.assign({ color: lin(color) }, o)); }
const LIGHTPTS = [];
const FLOOR2 = 3.72, CEIL2 = 7.4, STAIR = { x0: -9.8, x1: -7.6, zTop: 14.6, zBot: 22.2 };
// ---- multi-level floors: extra levels (rectangles at a height), ramps (stairs) and holes in the ground ----
const LEVELS = [ // [x0, z0, x1, z1, y]
  [-32, 12.15, 32, 24, FLOOR2],              // second floor, front wing
];
const RAMPS = [ // [x0, x1, zA, zB, yA, yB]  (height interpolates from zA to zB)
  [STAIR.x0, STAIR.x1, STAIR.zTop, STAIR.zBot, FLOOR2, 0],
];
function floorY(x, z, y) {
  y = y == null ? 0 : y;
  for (const [x0, x1, zA, zB, yA, yB] of RAMPS) {
    if (x <= x0 || x >= x1 || z <= Math.min(zA, zB) - .02 || z >= Math.max(zA, zB) + .02) continue;
    const ry = lerp(yA, yB, clamp((z - zA) / (zB - zA), 0, 1)); if (y > ry - 1.2 && y < ry + 1.3) return ry;
  }
  let best = -1e9;
  if (0 <= y + .6) best = 0;
  for (const [x0, z0, x1, z1, ly] of LEVELS) if (x > x0 && x < x1 && z > z0 && z < z1 && ly <= y + .6 && ly > best) best = ly;
  return best > -1e8 ? best : 0;
}
const ROOMS2 = [['Second floor corridor', -32, 12, 32, 14.6], ['Training room', -32, 14.6, -20, 24], ['Locker room', -20, 14.6, -10, 24], ['Stairwell', -10, 14.6, -7.6, 24], ['SWAT ready room', -7.6, 14.6, 10, 24], ['Tactical armory', 10, 14.6, 20, 24], ['Command & comms', 20, 14.6, 32, 24]];

function makeTextures() {
  TEX.tile = ctex(512, 512, (x, w) => { noiseFill(x, w, w, '#d9dcdc', .035, 9000); for (let i = 0; i < 700; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(90,100,110,.25)' : 'rgba(255,255,255,.35)'; x.fillRect(Math.random() * w, Math.random() * w, 2, 2); }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { x.fillStyle = `rgba(${(r + c) % 2 ? '0,0,0,.025' : '255,255,255,.03'})`; x.fillRect(c * 256, r * 256, 256, 256); }
    x.strokeStyle = 'rgba(120,128,134,.7)'; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, w); x.stroke(); x.beginPath(); x.moveTo(0, i * 256); x.lineTo(w, i * 256); x.stroke(); } });
  TEX.ceil = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#eceae4', .03, 2500); for (let i = 0; i < 1600; i++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(Math.random() * w, Math.random() * w, 1.5, 1.5); } x.fillStyle = '#c9c7c0'; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128 - 2, 0, 4, w); x.fillRect(0, i * 128 - 2, w, 4); } });
  TEX.panel = ctex(128, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffefa'); g.addColorStop(.5, '#fffdf4'); g.addColorStop(1, '#fffefa'); x.fillStyle = '#d8d8d4'; x.fillRect(0, 0, w, h); x.fillStyle = g; x.fillRect(4, 4, w - 8, h - 8); x.strokeStyle = 'rgba(200,200,190,.6)'; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(4 + i * (w - 8) / 8, 4); x.lineTo(4 + i * (w - 8) / 8, h - 4); x.stroke(); } });
  TEX.carpet = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#3d4450', .09, 16000); for (let i = 0; i < 4000; i++) { x.fillStyle = 'rgba(120,130,150,.12)'; x.fillRect(Math.random() * w, Math.random() * w, 1, 3); } });
  TEX.vent = ctex(64, 64, (x, w) => { x.fillStyle = '#d4d4d0'; x.fillRect(0, 0, w, w); x.fillStyle = '#8c8e8c'; for (let i = 0; i < 7; i++) x.fillRect(6, 6 + i * 8, w - 12, 4); });
  TEX.cork = ctex(128, 96, (x, w, h) => { noiseFill(x, w, h, '#b48a5a', .12, 3000); const cols = ['#fff', '#fffa9e', '#bfe3ff', '#ffd0d0']; for (let i = 0; i < 9; i++) { x.fillStyle = cols[i % 4]; const px = 8 + (i % 3) * 40 + Math.random() * 6, py = 6 + Math.floor(i / 3) * 30 + Math.random() * 4; x.save(); x.translate(px, py); x.rotate(rand(-.08, .08)); x.fillRect(0, 0, 30, 24); x.fillStyle = '#888'; for (let k = 0; k < 4; k++) x.fillRect(3, 5 + k * 5, 22, 1); x.restore(); x.fillStyle = '#c0302a'; x.beginPath(); x.arc(px + 15, py + 2, 2, 0, TAU); x.fill(); } x.strokeStyle = '#7a5a3a'; x.lineWidth = 6; x.strokeRect(0, 0, w, h); });
  TEX.wall = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#e8e6e0', .018, 2500); x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, 0, 2, w); });
  TEX.epoxy = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#8fa0a8', .06, 6000); });
  TEX.concrete = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#9c9a94', .07, 7000); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 126, w, 3); x.fillRect(126, 0, 3, w); });
  TEX.facadeLab = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#c4c0b5', .05, 5000); for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(90,80,60,.05)'; x.fillRect(Math.random() * w, 0, 2 + Math.random() * 3, w); } x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, w / 2, w, 2); });
  TEX.upper = ctex(512, 512, (x, w) => { // precast spandrels + ribbon windows, 5 m tile, one storey
    noiseFill(x, w, w, '#c4c0b5', .05, 9000); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, w);
    for (let c = 0; c < 2; c++) { const X = c * 256 + 18, Y = 150, W = 220, Hh = 200; const g = x.createLinearGradient(0, Y, 0, Y + Hh); g.addColorStop(0, '#3c4f5e'); g.addColorStop(.5, '#24323c'); g.addColorStop(1, '#5b6e78'); x.fillStyle = g; x.fillRect(X, Y, W, Hh);
      x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(X, Y + 40); x.lineTo(X + 80, Y); x.lineTo(X + 120, Y); x.lineTo(X, Y + 90); x.fill();
      if (Math.random() < .35) { x.fillStyle = 'rgba(240,226,190,.35)'; x.fillRect(X + 10, Y + 10, W - 20, 60); }
      x.fillStyle = '#7b8389'; x.fillRect(X - 6, Y - 6, W + 12, 6); x.fillRect(X - 6, Y + Hh, W + 12, 10); for (let k = 0; k <= 3; k++) x.fillRect(X + k * W / 3 - 3, Y, 6, Hh); }
    x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(0, 380, w, 4); });
  TEX.louver = ctex(128, 128, (x, w) => { x.fillStyle = '#9a9c98'; x.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(0, i * 8, 0, i * 8 + 8); g.addColorStop(0, '#c9cac6'); g.addColorStop(1, '#5f625f'); x.fillStyle = g; x.fillRect(0, i * 8, w, 7); } });
  TEX.curtain = ctex(256, 256, (x, w) => { const g = x.createLinearGradient(0, 0, w, w); g.addColorStop(0, '#6f8ea6'); g.addColorStop(.5, '#3d566b'); g.addColorStop(1, '#8aa5b8'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = '#2b3036'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 3, 0, 6, w); x.fillRect(0, i * 64 - 2, w, 4); } });
  TEX.brick = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#8a4a36', .1, 6000); x.fillStyle = 'rgba(210,200,185,.55)'; for (let r = 0; r < 32; r++) { x.fillRect(0, r * 8, w, 1.5); for (let c = 0; c < 9; c++) x.fillRect(c * 32 + (r % 2) * 16, r * 8, 1.5, 8); } });
  TEX.store = [0, 1, 2, 3].map(v => ctex(256, 128, (x, w, h) => { // ground-floor storefront, 4.2 m tile: lit shop window + door
    x.fillStyle = ['#2b2f33', '#7a3e2c', '#d9d3c4', '#3d4a3a'][v]; x.fillRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 34, 0, 120); g.addColorStop(0, '#f3dfb0'); g.addColorStop(.55, '#b89a6c'); g.addColorStop(1, '#5d4a36'); x.fillStyle = g; x.fillRect(10, 34, 168, 84);
    for (let r = 0; r < 3; r++) { x.fillStyle = 'rgba(70,50,30,.55)'; x.fillRect(14, 58 + r * 20, 160, 3); for (let i = 0; i < 12; i++) { x.fillStyle = ['#c0302a', '#2a4f8f', '#e6c13a', '#3b7a4c', '#eee'][(i + r + v) % 5]; x.fillRect(18 + i * 13, 48 + r * 20, 9, 10); } }
    x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(10, 70); x.lineTo(60, 34); x.lineTo(84, 34); x.lineTo(10, 100); x.fill();
    x.fillStyle = '#2a2420'; x.fillRect(188, 38, 58, 84); const dg = x.createLinearGradient(0, 44, 0, 120); dg.addColorStop(0, '#e6d3a8'); dg.addColorStop(1, '#6b5640'); x.fillStyle = dg; x.fillRect(194, 44, 46, 72); x.fillStyle = '#c9a227'; x.fillRect(232, 80, 4, 10);
    x.fillStyle = ['#111', '#3a2418', '#8f897c', '#1f2a1f'][v]; x.fillRect(0, 26, w, 8); x.fillRect(0, 118, w, 10); for (const k of [10, 64, 120, 176]) x.fillRect(k, 34, 4, 84); x.fillRect(186, 34, 4, 88); x.fillRect(244, 34, 4, 88); }));
  TEX.asphalt = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#3b3d40', .08, 9000); });
  TEX.road = ctex(256, 256, (x, w) => { // 16m wide x 16m long, length along u
    noiseFill(x, w, w, '#3a3c3f', .08, 9000);
    x.fillStyle = '#e8e8e0'; x.fillRect(0, 6, w, 4); x.fillRect(0, w - 10, w, 4);
    x.fillStyle = '#e6c13a'; x.fillRect(0, w / 2 - 5, w, 3); x.fillRect(0, w / 2 + 2, w, 3);
    x.fillStyle = '#e8e8e0'; for (const yy of [w / 4, w * 3 / 4]) for (let i = 0; i < 2; i++) x.fillRect(i * 128 + 10, yy - 2, 64, 4);
  });
  TEX.inter = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#3a3c3f', .08, 9000); x.fillStyle = 'rgba(235,235,225,.9)'; for (let i = 0; i < 9; i++) { x.fillRect(22 + i * 24, 2, 12, 20); x.fillRect(22 + i * 24, w - 22, 12, 20); x.fillRect(2, 22 + i * 24, 20, 12); x.fillRect(w - 22, 22 + i * 24, 20, 12); } });
  TEX.sidewalk = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#b7b3aa', .05, 3000); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, w); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } });
  TEX.grass = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#56703f', .1, 9000); });
  TEX.lot = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#45474a', .07, 7000); x.fillStyle = '#ddd'; x.fillRect(0, 0, 4, w * .6); x.fillRect(128, 0, 4, w * .6); });
  const fac = (base, win, rows, cols, frame) => ctex(256, 256, (x, w) => {
    noiseFill(x, w, w, base, .05, 2500);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cw = w / cols, rh = w / rows; const lit = Math.random() < .18;
      x.fillStyle = lit ? '#f1d9a0' : win; x.fillRect(c * cw + cw * .14, r * rh + rh * .2, cw * .72, rh * .58);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(c * cw + cw * .14, r * rh + rh * .2, cw * .72, rh * .12);
      if (frame) { x.strokeStyle = frame; x.lineWidth = 2; x.strokeRect(c * cw + cw * .14, r * rh + rh * .2, cw * .72, rh * .58); }
    }
  });
  TEX.f1 = fac('#8d8579', '#2b3a48', 2, 3, '#6a6359');
  TEX.f2 = fac('#7a4a3a', '#27323c', 2, 3, '#e0d6c8');
  TEX.f3 = fac('#5d6f80', '#1d2a36', 2, 2, null);
  TEX.f4 = fac('#c7c2b6', '#33414d', 2, 4, '#9a958a');
  TEX.f5 = ctex(256, 256, (x, w) => { const g = x.createLinearGradient(0, 0, w, w); g.addColorStop(0, '#5b7f9c'); g.addColorStop(1, '#2d4a63'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(20,30,40,.6)'; for (let i = 0; i < 4; i++) { x.fillRect(0, i * 64, w, 3); x.fillRect(i * 64, 0, 3, w); } });
  TEX.f6 = fac('#3f3b38', '#202428', 2, 3, '#555');
  TEX.ware = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#7b7f78', .06, 3000); x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 16; i++) x.fillRect(i * 16, 0, 3, w); x.fillStyle = 'rgba(120,60,30,.25)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * w, Math.random() * w, 6, 20); });
  TEX.fence = ctex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = 'rgba(190,195,200,.9)'; x.lineWidth = 2; for (let i = -w; i < w * 2; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + w, w); x.stroke(); x.beginPath(); x.moveTo(i + w, 0); x.lineTo(i, w); x.stroke(); } });
  TEX.hazard = ctex(128, 128, (x, w) => { x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, w); x.fillStyle = '#1a1a1a'; for (let i = -w; i < w * 2; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 + w, w); x.lineTo(i + w, w); x.fill(); } });
  TEX.bio = ctex(256, 256, (x, w) => {
    x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2 + 6); x.strokeStyle = '#111'; x.fillStyle = '#111';
    for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * TAU / 3); x.lineWidth = 18; x.beginPath(); x.arc(0, -46, 44, 0, TAU); x.stroke(); x.restore(); }
    x.lineWidth = 10; x.beginPath(); x.arc(0, 0, 40, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill();
  });
  TEX.cctv = ctex(512, 256, (x, w, h) => {
    x.fillStyle = '#0b0f12'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const X = 6 + c * 126, Y = 6 + r * 83; const g = x.createLinearGradient(X, Y, X, Y + 75); g.addColorStop(0, '#5d6b70'); g.addColorStop(1, '#262d30'); x.fillStyle = g; x.fillRect(X, Y, 120, 77);
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X + 20 + Math.random() * 40, Y + 30, 30 + Math.random() * 40, 30);
      x.fillStyle = '#d8ffd8'; x.font = '10px monospace'; x.fillText('CAM ' + (r * 4 + c + 1).toString().padStart(2, '0'), X + 4, Y + 12);
      x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(X + 112, Y + 9, 3, 0, TAU); x.fill();
    }
  });
  TEX.server = ctex(128, 256, (x, w, h) => { x.fillStyle = '#16191c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { x.fillStyle = '#23282d'; x.fillRect(6, 6 + i * 12.4, w - 12, 9); for (let k = 0; k < 6; k++) { x.fillStyle = Math.random() < .5 ? '#33ff77' : (Math.random() < .3 ? '#ffaa22' : '#113322'); x.fillRect(14 + k * 8, 9 + i * 12.4, 3, 3); } } });
  TEX.monitor = ctex(128, 96, (x, w, h) => { x.fillStyle = '#0d2a3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#5ad1ff'; for (let i = 0; i < 9; i++) x.fillRect(8, 8 + i * 9, 20 + Math.random() * 90, 3); });
  TEX.pegboard = ctex(128, 128, (x, w) => { x.fillStyle = '#5b5f55'; x.fillRect(0, 0, w, w); x.fillStyle = '#3a3d36'; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { x.beginPath(); x.arc(8 + i * 16, 8 + k * 16, 2, 0, TAU); x.fill(); } });
  TEX.wood = ctex(128, 128, (x, w) => { noiseFill(x, w, w, '#7a5636', .06, 800); x.strokeStyle = 'rgba(40,20,5,.25)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 11 + Math.random() * 4); x.bezierCurveTo(40, i * 11 + 6, 80, i * 11 - 4, w, i * 11 + 2); x.stroke(); } });
  TEX.crate = ctex(128, 128, (x, w) => { noiseFill(x, w, w, '#8b6a3e', .08, 900); x.strokeStyle = '#5a4022'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, w - 8); x.beginPath(); x.moveTo(4, 4); x.lineTo(w - 4, w - 4); x.stroke(); });
  TEX.vault = ctex(256, 256, (x, w) => { noiseFill(x, w, w, '#7e858b', .05, 2000); x.strokeStyle = '#4d5357'; x.lineWidth = 10; x.beginPath(); x.arc(w / 2, w / 2, w * .38, 0, TAU); x.stroke(); x.lineWidth = 6; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(w / 2, w / 2); x.lineTo(w / 2 + Math.cos(i * TAU / 8) * w * .3, w / 2 + Math.sin(i * TAU / 8) * w * .3); x.stroke(); } x.fillStyle = '#c5262c'; x.fillRect(w / 2 - 40, 16, 80, 20); });
}

function makeMaterials() {
  const L = (t, c) => lam(c || 0xffffff, { map: t });
  Object.assign(MAT, {
    tile: L(TEX.tile), wall: L(TEX.wall), epoxy: L(TEX.epoxy), concrete: L(TEX.concrete), facade: L(TEX.facadeLab), upper: L(TEX.upper), louver: lam(0xffffff, { map: TEX.louver, metalness: .4, roughness: .5 }), curtain: lam(0xffffff, { map: TEX.curtain, metalness: .55, roughness: .15 }), brick: L(TEX.brick),
    store: TEX.store.map(t => lam(0xffffff, { map: t, roughness: .3, metalness: .2 })), precast: lam(0xb9b4a8), granite: lam(0x3b3c3e, { roughness: .35 }), galv: lam(0xa7adb2, { metalness: .7, roughness: .45 }), redwhite: lam(0xc0302a, { roughness: .5 }),
    asphalt: L(TEX.asphalt), road: L(TEX.road), inter: L(TEX.inter), sidewalk: L(TEX.sidewalk), grass: L(TEX.grass), lot: L(TEX.lot),
    f1: L(TEX.f1), f2: L(TEX.f2), f3: L(TEX.f3), f4: L(TEX.f4), f5: L(TEX.f5), f6: L(TEX.f6), ware: L(TEX.ware),
    hazard: L(TEX.hazard), pegboard: L(TEX.pegboard), wood: L(TEX.wood), crate: L(TEX.crate),
    glass: new THREE.MeshStandardMaterial({ color: lin(0xa9d4e6), transparent: true, opacity: .2, depthWrite: false, roughness: .03, metalness: .25 }),
    fence: new THREE.MeshStandardMaterial({ map: TEX.fence, transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .5, metalness: .6 }),
    light: new THREE.MeshBasicMaterial({ map: TEX.panel, toneMapped: false }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff1c4, toneMapped: false }),
    steel: lam(0x9aa0a6, { metalness: .65, roughness: .38 }), dsteel: lam(0x4b5157, { metalness: .55, roughness: .45 }), black: lam(0x1b1c1e, { roughness: .55 }), white: lam(0xf2f2ef, { roughness: .5 }), offwhite: lam(0xdedad2, { roughness: .6 }),
    ceil: L(TEX.ceil), carpet: L(TEX.carpet), vent: L(TEX.vent), cork: L(TEX.cork), base: lam(0x4a4d52, { roughness: .5 }), stripe: lam(0x2f7f86, { roughness: .5 }), frame: lam(0x8b939a, { metalness: .5, roughness: .4 }),
    fire: lam(0xc4221c, { roughness: .35, metalness: .2 }), exitg: new THREE.MeshBasicMaterial({ color: 0x18c060, toneMapped: false }), wallw: lam(0xf0efe9, { roughness: .9 }),
    desk: lam(0xb9a891), deskdark: lam(0x5a4a3c), chair: lam(0x2c3036), blue: lam(0x2f5d8c), red: lam(0xa8262b), green: lam(0x3b7a4c),
    yellow: lam(0xe0b22e), navy: lam(0x1f2a44), plant: lam(0x3f7a38), pot: lam(0x6b5a4a), trunk: lam(0x5a4330), leaf: lam(0x4a6f35), leaf2: lam(0x5f8040),
    rubber: lam(0x161616, { roughness: .95 }), chrome: lam(0xc7ccd2, { metalness: .95, roughness: .15 }), curb: lam(0xa9a59c), roof: lam(0x5d5f61), roof2: lam(0x6e6a63), jersey: lam(0xc8c4bb),
    monitor: new THREE.MeshBasicMaterial({ map: TEX.monitor, toneMapped: false }), cctv: new THREE.MeshBasicMaterial({ map: TEX.cctv, toneMapped: false }), server: new THREE.MeshBasicMaterial({ map: TEX.server, toneMapped: false }),
    bio: L(TEX.bio), vault: lam(0xffffff, { map: TEX.vault, metalness: .6, roughness: .4 }), glow: new THREE.MeshBasicMaterial({ color: 0x6dff9a, toneMapped: false }), redglow: new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }),
    blueglow: new THREE.MeshBasicMaterial({ color: 0x2a6cff, toneMapped: false }), amber: new THREE.MeshBasicMaterial({ color: 0xffb020, toneMapped: false }), greenLed: new THREE.MeshBasicMaterial({ color: 0x29ff6a, toneMapped: false }),
    suit: lam(0x3b74c4), dark: lam(0x2a2d31), sofa: lam(0x5b2f2f), cyl: lam(0xc9ccd0),
  });
  MAT.glass.userData.pane = true;
  MAT.paint = [0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0x2e5d3b, 0xc9a227, 0x5a2f6a, 0x8a8d91, 0x4a2c20, 0xe8e8e6, 0x111111].map(c => lam(c, { roughness: .26, metalness: .5 }));
  MAT.tile.roughness = .32; MAT.epoxy.roughness = .28; MAT.desk.roughness = .5; MAT.wood.roughness = .55; MAT.deskdark.roughness = .45; MAT.road.roughness = .92; MAT.asphalt.roughness = .9;
  MAT.navy = lam(0x1a2233, { roughness: .3, metalness: .45 });
}

// ================= walls & doors =================
const DOOR_COL = [0x9aa4ab, 0x3e6fa3, 0x3f8a5a, 0xd9a521, 0xa82f2f];
function wallSeg(x0, z0, x1, z1, mat, y0 = 0, y1 = H, isSolid = true, thick = .3) {
  const horiz = z0 === z1; const len = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0); if (len < .01) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (horiz) sbox(cx, y0, cz, len, y1 - y0, thick, mat, isSolid, 2); else sbox(cx, y0, cz, thick, y1 - y0, len, mat, isSolid, 2);
  if (mat === MAT.wall && y0 === 0 && y1 > 2) { // vinyl cove base + wayfinding stripe
    if (horiz) { sbox(cx, 0, cz, len, .11, thick + .025, MAT.base, false); sbox(cx, 1.02, cz, len, .07, thick + .012, MAT.stripe, false); }
    else { sbox(cx, 0, cz, thick + .025, .11, len, MAT.base, false); sbox(cx, 1.02, cz, thick + .012, .07, len, MAT.stripe, false); }
  }
  if (isSolid && y0 < 1) MAPR.push(horiz ? [Math.min(x0, x1), cz - .25, Math.max(x0, x1), cz + .25, '#cfd6dc'] : [cx - .25, Math.min(z0, z1), cx + .25, Math.max(z0, z1), '#cfd6dc']);
}
// axis 'x': wall runs along x at fixed z
function wall(axis, fixed, a, b, gaps, mat) {
  gaps = (gaps || []).slice().sort((p, q) => p.c - q.c); let cur = a;
  const seg = (p, q, y0, y1, s = true, m = mat) => axis === 'x' ? wallSeg(p, fixed, q, fixed, m, y0, y1, s) : wallSeg(fixed, p, fixed, q, m, y0, y1, s);
  for (const g of gaps) {
    const g0 = g.c - g.w / 2, g1 = g.c + g.w / 2;
    if (g0 > cur) seg(cur, g0, 0, H);
    if (g.win) { // window: low wall, glass, header
      const lo = g.lo || 1, hi = g.hi || 2.3, gh = hi - lo; seg(g0, g1, 0, lo); seg(g0, g1, hi, H);
      if (axis === 'x') { sbox((g0 + g1) / 2, lo, fixed, g1 - g0, gh, .06, MAT.glass, { glass: true, noRay: true }); }
      else { sbox(fixed, lo, (g0 + g1) / 2, .06, gh, g1 - g0, MAT.glass, { glass: true, noRay: true }); }
      const nm = Math.max(1, Math.round((g1 - g0) / 1.3)), fb = (c, y, w_, h_, d_) => axis === 'x' ? sbox(c, y, fixed, w_, h_, d_, MAT.frame, false) : sbox(fixed, y, c, d_, h_, w_, MAT.frame, false);
      for (let i = 0; i <= nm; i++) fb(g0 + (g1 - g0) * i / nm, lo, .06, gh, .14);
      fb((g0 + g1) / 2, lo - .04, g1 - g0 + .1, .06, .4); fb((g0 + g1) / 2, hi - .02, g1 - g0, .05, .14);
    } else {
      seg(g0, g1, g.h || (g.door && g.door.style && g.door.h) || 2.5, H);
      if (mat === MAT.wall || mat === MAT.facade) { const hh = g.h || 2.5; for (const e of [g0, g1]) { if (axis === 'x') sbox(e, 0, fixed, .07, hh, .36, MAT.frame, false); else sbox(fixed, 0, e, .36, hh, .07, MAT.frame, false); } if (axis === 'x') sbox((g0 + g1) / 2, hh - .06, fixed, g1 - g0 + .14, .08, .36, MAT.frame, false); else sbox(fixed, hh - .06, (g0 + g1) / 2, .36, .08, g1 - g0 + .14, MAT.frame, false); }
      if (g.door) makeDoor(axis, axis === 'x' ? g.c : fixed, axis === 'x' ? fixed : g.c, g.w, g.door);
    }
    cur = g1;
  }
  if (b > cur) seg(cur, b, 0, H);
}

const DOORMATS = {};
function makeDoor(axis, x, z, w, o) {
  if (o.style && typeof makeStyledDoor === 'function') return makeStyledDoor(axis, x, z, w, o); // real panelled / veneer / glass doors (js/buildings.js)
  const lvl = o.level || 0, col = o.color || DOOR_COL[Math.min(lvl, 4)];
  const mat = o.glass ? MAT.glass : (DOORMATS[col] || (DOORMATS[col] = lam(col, { roughness: .42, metalness: .35 })));
  const panels = [], H_ = o.h || 2.45, swing = !o.auto && !o.glass, ax = axis === 'x';
  const mk = (pw, side) => { // side: +1 leaf hinged at the low end, -1 at the high end
    const piv = new THREE.Group(); scene.add(piv);
    const m = new THREE.Mesh(new THREE.BoxGeometry(ax ? pw - .02 : .055, H_ - .02, ax ? .055 : pw - .02), mat); piv.add(m);
    m.position.set(ax ? side * pw / 2 : 0, H_ / 2, ax ? 0 : side * pw / 2);
    if (!o.glass) {
      const T = (w_, h_, d_, px, py, pz, mt) => { const q = new THREE.Mesh(new THREE.BoxGeometry(ax ? w_ : d_, h_, ax ? d_ : w_), mt); q.position.set(ax ? px : 0, py, ax ? 0 : px); q.position[ax ? 'z' : 'x'] = pz; m.add(q); return q; };
      const vp = T(pw * .22, .62, .065, -side * pw * .12, .48, 0, MAT.frame); T(pw * .18, .56, .07, -side * pw * .12, .48, 0, MAT.glass); vp.castShadow = false;
      if (lvl >= 3) T(pw - .03, .22, .062, 0, -.85, 0, MAT.hazard);
      T(pw - .04, .24, .062, 0, -H_ / 2 + .14, 0, MAT.steel);
      const hx = side * (pw / 2 - .11);
      for (const sd of [-1, 1]) { // lever handles + escutcheons
        T(.05, .16, .012, hx, -.2, sd * .034, MAT.chrome); T(.14, .025, .025, hx - side * .055, -.17, sd * .05, MAT.chrome);
      }
      if (o.exit) for (const sd of [-1]) T(pw - .2, .06, .06, 0, -.15, sd * .06, MAT.chrome); // push bar
      for (const hy of [-.9, 0, .9]) { const hg = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .1, 8), MAT.chrome); hg.position.set(ax ? side * .005 : 0, H_ / 2 + hy, ax ? 0 : side * .005); piv.add(hg); }
      const cl = new THREE.Mesh(new THREE.BoxGeometry(ax ? .28 : .05, .05, ax ? .05 : .28), MAT.dsteel); cl.position.set(ax ? side * .2 : .06, H_ - .08, ax ? .06 : side * .2); piv.add(cl);
      m.castShadow = true;
    }
    panels.push({ piv, m, side, pw });
    return m;
  };
  if (o.double) { mk(w / 2, 1); mk(w / 2, -1); } else mk(w, 1);
  const box = solid(axis === 'x' ? x - w / 2 : x - .15, 0, axis === 'x' ? z - .15 : z - w / 2, axis === 'x' ? x + w / 2 : x + .15, 2.5, axis === 'x' ? z + .15 : z + w / 2, {});
  const d = { axis, x, z, w, level: lvl, name: o.name || 'Door', open: 0, target: 0, hold: 0, panels, box, auto: !!o.auto, exit: !!o.exit, locked: !!o.locked, double: !!o.double, h: o.h || 2.45, ledMats: [], noReader: !!o.noReader, noSign: !!o.noSign, glass: !!o.glass, swing, swingDir: o.exit ? -1 : 1, heavy: lvl >= 4 };
  box.door = d;
  // keycard readers on both sides + sign
  if (!o.noReader) for (const side of [-1, 1]) {
    const led = new THREE.MeshBasicMaterial({ color: lvl ? 0xff3030 : 0x30ff60 }); d.ledMats.push(led);
    const rx = axis === 'x' ? x + w / 2 + .35 : x + side * .2, rz = axis === 'x' ? z + side * .2 : z + w / 2 + .35;
    const rd = new THREE.Mesh(rbox(axis === 'x' ? .1 : .035, .16, axis === 'x' ? .035 : .1, .008), MAT.black); rd.position.set(rx, 1.3, rz); scene.add(rd);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? .07 : .04, .07, axis === 'x' ? .04 : .07), MAT.dsteel); pad.position.set(rx, 1.27, rz); scene.add(pad);
    d.readers = d.readers || []; d.readers.push([rx, 1.3, rz]);
    const l = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? .05 : .07, .05, axis === 'x' ? .07 : .05), led); l.position.set(rx, 1.36, rz); scene.add(l);
  }
  if (o.name && !o.noSign) for (const side of [-1, 1]) {
    const t = signTex(o.name, '#1f2830', '#f2f2ee', 512, 96, lvl ? 'Clearance level ' + lvl : null);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(1.6, w * .9), .32), new THREE.MeshBasicMaterial({ map: t }));
    s.position.set(axis === 'x' ? x : x + side * .17, 2.78, axis === 'x' ? z + side * .17 : z);
    s.rotation.y = axis === 'x' ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(s);
  }
  DOORS.push(d); updateDoorMesh(d); return d;
}
// open a door, swinging it away from whoever opens it (emergency exits always swing outward)
function openDoor(d, ox, oz, hold) {
  if (d.swing && d.open < .04 && !d.exit) { const n = d.axis === 'x' ? oz - d.z : ox - d.x; d.swingDir = n >= 0 ? -1 : 1; }
  d.target = 1; d.hold = Math.max(d.hold, hold || 1.2);
}
function updateDoorMesh(d) {
  const e = d.open * d.open * (3 - 2 * d.open);
  d.panels.forEach(({ piv, side, pw }) => {
    const hx = d.axis === 'x' ? d.x - side * d.w / 2 : d.x, hz = d.axis === 'x' ? d.z : d.z - side * d.w / 2;
    if (d.swing) {
      piv.position.set(hx, 0, hz);
      const a = d.ang != null && d._o === d.open ? d.ang : e * 1.55 * d.swingDir;
      piv.rotation.y = d.axis === 'x' ? -side * a : side * a;
    } else { // sliding (automatic glass doors)
      const off = side * -e * pw * .95; piv.position.set(d.axis === 'x' ? hx + off : hx, 0, d.axis === 'x' ? hz : hz + off); piv.rotation.y = 0;
    }
  });
}

// ================= rooms =================
const ROOMS = [
  ['Lobby', -10, 12, 10, 24], ['Armory', -32, 12, -20, 24], ['Helix Café', -20, 12, -10, 24], ['Management', 10, 12, 20, 24], ['Security office', 20, 12, 32, 24],
  ['Main corridor', -32, 8, 32, 12], ['Lab A — Virology', -32, -14, -12, 8], ['Storage', -12, -14, -3, 8], ['Central corridor', -3, -14, 3, 8], ['Server room', 3, -14, 12, 8], ['Lab B — Diagnostics', 12, -14, 32, 8],
  ['Rear corridor', -32, -18, 32, -14], ['Cold storage', -32, -34, -12, -18], ['Airlock', -3, -22, 3, -18], ['Vault', -5, -34, 5, -28], ['BSL-4 containment', -12, -34, 12, -18], ['Conference room', 12, -34, 32, -18],
];
function roomAt(x, z, y) { if (y > 2.2) { for (const r of ROOMS2) if (x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]) return r[0]; } for (const r of ROOMS) if (x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]) return r[0]; return null; }
const inBuilding = (x, z, y) => x > -32 && x < 32 && z > -34 && z < 24;
const inLobby = (x, z) => x > -10 && x < 10 && z > 12 && z < 24;

// ================= props =================
function desk(x, z, w, d, rot, mat) { // desk with monitor
  const sw = rot ? d : w, sd = rot ? w : d;
  if (ASSETS.props.desk) { placeProp('desk', x, 0, z, rot ? Math.PI / 2 : 0, propFit('desk', w, .79, d)); solid(x - sw / 2, 0, z - sd / 2, x + sw / 2, .79, z + sd / 2, { cover: true }); return; }
  sbox(x, .74, z, sw, .05, sd, mat || MAT.desk, false);
  sbox(x, 0, z, sw - .1, .74, sd - .1, MAT.deskdark, { cover: true });
}
function monitorAt(x, y, z, ry) { sbox(x, y, z, .05, .06, .05, MAT.black, false); sgeo(new THREE.BoxGeometry(.56, .34, .04), MAT.black, x, y + .26, z, 0, ry); sgeo(new THREE.PlaneGeometry(.5, .29), MAT.monitor, x + Math.sin(ry) * .025, y + .26, z + Math.cos(ry) * .025, 0, ry); }
function chair(x, z, ry) {
  sgeo(rbox(.5, .08, .48, .03), MAT.chair, x, .47, z, 0, ry); sgeo(rbox(.46, .52, .07, .03), MAT.chair, x - Math.sin(ry) * .25, .8, z - Math.cos(ry) * .25, -.0, ry);
  sgeo(new THREE.CylinderGeometry(.03, .03, .38, 8), MAT.chrome, x, .25, z);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; sgeo(new THREE.BoxGeometry(.3, .03, .04), MAT.black, x + Math.cos(a) * .14, .06, z + Math.sin(a) * .14, 0, -a); sgeo(new THREE.SphereGeometry(.03, 6, 4), MAT.black, x + Math.cos(a) * .28, .03, z + Math.sin(a) * .28); }
  for (const s of [-1, 1]) sgeo(new THREE.BoxGeometry(.04, .2, .3), MAT.black, x + Math.cos(ry) * s * .24, .6, z - Math.sin(ry) * s * .24, 0, ry);
}
function plant(x, z) {
  if (placeProp(Math.random() < .5 ? 'plant' : 'plant2', x, 0, z, rand(0, TAU))) { solid(x - .25, 0, z - .25, x + .25, .9, z + .25); return; }
  sgeo(new THREE.CylinderGeometry(.26, .2, .55, 14), MAT.pot, x, .275, z); sgeo(new THREE.CylinderGeometry(.23, .23, .02, 14), MAT.dark, x, .54, z);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rand(-.2, .2), t = rand(.35, .9); sgeo(new THREE.ConeGeometry(.09, .75, 4), i % 2 ? MAT.plant : MAT.leaf2, x + Math.cos(a) * .12, .9 + t * .2, z + Math.sin(a) * .12, Math.sin(a) * t, 0, -Math.cos(a) * t, 1, 1, .25); }
  sgeo(new THREE.IcosahedronGeometry(.22, 1), MAT.plant, x, 1.05, z);
  solid(x - .25, 0, z - .25, x + .25, .9, z + .25);
}
function bench(x, z, w, d) { // lab bench with equipment
  sbox(x, .88, z, w, .06, d, MAT.black, false); sbox(x, 0, z, w - .1, .88, d - .1, MAT.offwhite, { cover: true });
  for (let i = 0; i < Math.floor(w / .9); i++) {
    const px = x - w / 2 + .5 + i * .9 + rand(-.1, .1), pz = z + rand(-d / 4, d / 4), t = Math.random();
    if (t < .22 && placeProp('microscope', px, .94, pz, Math.random() < .5 ? 0 : Math.PI)) continue;
    if (t > .88 && i < Math.floor(w / .9) - 1 && placeProp('chemset', px + .2, .94, z, Math.random() < .5 ? 0 : Math.PI, .8)) continue;
    if (t < .3) { sgeo(new THREE.CylinderGeometry(.05, .05, .2, 8), MAT.glass, px, 1.03, pz); sgeo(new THREE.CylinderGeometry(.04, .04, .14, 8), MAT.glow, px, 1.0, pz); }
    else if (t < .55) { sbox(px, .94, pz, .3, .28, .35, MAT.white, false); sbox(px, 1.22, pz, .28, .02, .3, MAT.dsteel, false); }
    else if (t < .75) { sbox(px, .94, pz, .14, .06, .18, MAT.black, false); sbox(px, 1.0, pz, .04, .3, .04, MAT.dsteel, false); sbox(px, 1.27, pz + .05, .05, .12, .05, MAT.black, false); }
    else { sbox(px, .94, pz, .42, .08, .3, MAT.steel, false); sgeo(new THREE.CylinderGeometry(.18, .18, .14, 12), MAT.white, px, 1.09, pz); }
  }
}
function shelf(x, z, w, d, h, mat) {
  if (ASSETS.props.shelfW) {
    const alongX = w >= d, L = alongX ? w : d, D = alongX ? d : w, n = Math.max(1, Math.round(L / 1.08)), uw = L / n;
    for (let i = 0; i < n; i++) {
      const o = -L / 2 + uw * (i + .5), ux = alongX ? x + o : x, uz = alongX ? z : z + o;
      placeProp('shelfW', ux, 0, uz, alongX ? 0 : Math.PI / 2, propFit('shelfW', uw, h, D));
      for (const f of [.04, .285, .52, .755]) if (Math.random() < .8) { const k = Math.random() < .55 ? 'box' : 'crate', sz = ASSETS.props[k].size, sc = Math.min(.95, D * .85 / sz.z, (h * .2) / sz.y);
        placeProp(k, ux + (alongX ? rand(-.15, .15) * uw : 0), f * h + .02, uz + (alongX ? 0 : rand(-.15, .15) * uw), (alongX ? 0 : Math.PI / 2) + (Math.random() < .5 ? 0 : Math.PI), sc); }
    }
    solid(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2); return;
  }
  for (let k = 0; k < 4; k++) sbox(x, k * h / 4 + .1, z, w, .04, d, MAT.steel, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sbox(x + sx * (w / 2 - .03), 0, z + sz * (d / 2 - .03), .05, h, .05, MAT.dsteel, false);
  solid(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  for (let k = 0; k < 4; k++) for (let i = 0; i < Math.floor(w / .45); i++) if (Math.random() < .75) { const bw = rand(.25, .4), bh = rand(.2, h / 4 - .12); sbox(x - w / 2 + .25 + i * .45, k * h / 4 + .14, z, bw, bh, d * .8, mat || (Math.random() < .5 ? MAT.crate : MAT.offwhite), false); }
}
function sign(text, x, y, z, ry, w, h, bg, fg, sub) {
  const t = signTex(text, bg || '#1f2830', fg || '#f4f2ea', 512, Math.round(512 * h / w), sub);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}
function plane(tex, x, y, z, ry, w, h, basic) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex }) : lam(0xffffff, { map: tex })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; }
function ceilingLights(x0, z0, x1, z1, step) {
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) {
    sbox(x, H - .045, z, 1.24, .045, .64, MAT.frame, false); sbox(x, H - .05, z, 1.18, .01, .58, MAT.light, false); LIGHTPTS.push([x, z]);
  }
  // acoustic tile accents: vents and smoke detectors
  for (let x = x0 + step; x < x1 - 1; x += step * 2) for (let z = z0 + step; z < z1 - 1; z += step * 2) {
    if (Math.random() < .5) sbox(x, H - .02, z, .6, .02, .6, MAT.vent, false); else { sgeo(new THREE.CylinderGeometry(.07, .07, .04, 12), MAT.white, x, H - .03, z); sgeo(new THREE.SphereGeometry(.01, 6, 4), MAT.redglow, x + .03, H - .055, z); }
  }
}
function streetCar(x, z, h, mat, isSolid) {
  const type = mat === MAT.navy ? 'police' : pick(['sedan', 'sedan', 'sedan', 'suv', 'interceptor', 'sedan']);
  const spec = vehicleParts(type), S = spec.S, c = Math.cos(h), sn = Math.sin(h);
  // every parked car is a static batch (cheap), but it is recorded so it can be swapped for a real, drivable car when you steal it
  const rec = { x, z, h, type, hex: mat.color.clone().convertLinearToSRGB().getHex(), ranges: [], cols: [], dist: typeof BUILD_DIST !== 'undefined' ? BUILD_DIST : null, isStatic: true };
  STATIC_CARS.push(rec); const prevTag = BATCH_TAG; BATCH_TAG = rec;
  for (const ch in spec.geos) sgeo(spec.geos[ch], ch === 'paint' ? mat : KM[ch], x, 0, z, 0, h);
  const wg = wheelGeos();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (S.w / 2 - .14), lz = sz * spec.wb; for (const ch in wg) sgeo(wg[ch], KM[ch], x + lx * c + lz * sn, S.wr, z - lx * sn + lz * c, 0, h + (sx < 0 ? Math.PI : 0), 0, S.wr); }
  BATCH_TAG = prevTag;
  if (isSolid) { const r = 1.15, hl = S.l / 2 - r; for (const k of [-hl, 0, hl]) rec.cols.push(solid(x + k * sn - r, 0, z + k * c - r, x + k * sn + r, 1.5, z + k * c + r, Object.assign({ cover: true, car: true }, typeof isSolid === 'object' ? isSolid : {}))); }
}
const STATIC_CARS = [];

// ================= the lab =================
function buildLab() {
  // floors
  sbox(0, -.1, 0 - 5, 64, .1, 58, MAT.tile, false, 2.4); // whole floor base (z -34..24)
  sbox(-22, -.09, -3, 20, .1, 22, MAT.epoxy, false, 4); sbox(22, -.09, -3, 20, .1, 22, MAT.epoxy, false, 4);
  sbox(0, -.09, -26, 24, .1, 16, MAT.epoxy, false, 4);
  sbox(0, H, -11, 64, .12, 46, MAT.ceil, false, 1.2); // ceiling (rear + middle)
  for (const [x0, z0, x1, z1] of [[-32, 12, STAIR.x0, 24], [STAIR.x1, 12, 32, 24], [STAIR.x0, 12, STAIR.x1, STAIR.zTop], [STAIR.x0, STAIR.zBot, STAIR.x1, 24]]) {
    sbox((x0 + x1) / 2, H, (z0 + z1) / 2, x1 - x0, .12, z1 - z0, MAT.ceil, false, 1.2); solid(x0, H, z0, x1, FLOOR2, z1, { slab: true });
  }
  const RH = 8.6; sbox(0, RH, -5, 64.9, .35, 58.9, MAT.roof, false, 4); // roof slab (two-storey shell)
  MAPR.push([-32, -34, 32, 24, '#2a3440']);
  // exterior walls (outer skin concrete + inner white)
  const ext = (axis, fixed, a, b, gaps, out) => { wall(axis, fixed + out * .2, a, b, gaps, MAT.facade); wall(axis, fixed - out * .05, a, b, (gaps || []).map(g => ({ c: g.c, w: g.w, win: g.win, h: g.h })), MAT.wall); };
  // front: glass lobby
  ext('x', 24, -32, -10, [{ c: -15, w: 4, win: true }], 1); ext('x', 24, 10, 32, [{ c: 15, w: 4, win: true }], 1); // no window behind the security office's CCTV video wall
  wallSeg(-10, 24, -2, 24, MAT.glass, 0, H, { glass: true, noRay: true }, .08); wallSeg(2, 24, 10, 24, MAT.glass, 0, H, { glass: true, noRay: true }, .08);
  for (let x = -10; x <= 10; x += 2) if (Math.abs(x) >= 2) sbox(x, 0, 24, .12, H, .12, MAT.dsteel, false);
  sbox(0, 2.6, 24, 4, 1, .3, MAT.dsteel, false);
  makeDoor('x', 0, 24, 4, { double: true, glass: true, auto: true, name: 'Main entrance', noReader: true, noSign: true });
  ext('x', -34, -32, 32, [{ c: 18, w: 3, win: true }, { c: 26.5, w: 3, win: true }], -1);
  ext('z', -32, -34, 24, [{ c: 10, w: 1.8, door: { level: 0, name: 'Emergency exit', exit: true, color: 0xb8402c, noReader: true } }, { c: 20, w: 2.6, win: true }], -1);
  ext('z', 32, -34, 24, [{ c: 19.5, w: 3, win: true }, { c: -21.5, w: 3, win: true }, { c: -30, w: 3, win: true }, { c: -2.5, w: 3, win: true }, { c: 2.6, w: 2.4, win: true }], 1);
  // ---- upper storey skin, plinth, spandrel band, pilasters, parapet ----
  const band = (x0, z0, x1, z1, mat, y0, y1, t, uv) => { const hz = z0 === z1; sbox((x0 + x1) / 2, y0, (z0 + z1) / 2, hz ? Math.abs(x1 - x0) : t, y1 - y0, hz ? t : Math.abs(z1 - z0), mat, false, uv); };
  band(-32.5, -34.2, 32.5, -34.2, MAT.upper, H, RH, .3, 5); band(-32.2, -34.2, -32.2, 12, MAT.upper, H, RH, .3, 5); band(32.2, -34.2, 32.2, 12, MAT.upper, H, RH, .3, 5);
  buildUpstairs(RH);
  for (const [x0, z0, x1, z1] of [[-32.6, 24.45, -10, 24.45], [10, 24.45, 32.6, 24.45], [-32.6, -34.45, 32.6, -34.45], [-32.45, -34.45, -32.45, 24.45], [32.45, -34.45, 32.45, 24.45]]) {
    band(x0, z0, x1, z1, MAT.granite, 0, .55, .2, 2); band(x0, z0, x1, z1, MAT.precast, H - .05, H + .55, .25, 2);
  }
  band(-10, 24.5, 10, 24.5, MAT.precast, H - .05, H + .55, .3, 2);
  for (const x of [-32, -20, -10.2, 10.2, 20, 32]) sbox(x, 0, 24.5, .5, RH + .9, .35, MAT.precast, false, 2);
  for (const x of [-32, -22, -12, 0, 12, 22, 32]) sbox(x, 0, -34.5, .5, RH + .9, .35, MAT.precast, false, 2);
  for (const z of [-34, -26, -18, -14, -8, 8, 12, 16, 24]) { if (z !== 8 && z !== 12) sbox(-32.5, 0, z, .35, RH + .9, .5, MAT.precast, false, 2); sbox(32.5, 0, z, .35, RH + .9, .5, MAT.precast, false, 2); }
  for (const [cx, cz, w_, d_] of [[0, 24.35, 65.4, .3], [0, -34.35, 65.4, .3], [-32.35, -5, .3, 59], [32.35, -5, .3, 59]]) { sbox(cx, RH, cz, w_, 1.0, d_, MAT.precast, false, 2); sbox(cx, RH + 1, cz, w_ + (d_ < 1 ? 0 : .2), .1, d_ + (d_ < 1 ? .2 : 0), MAT.galv, false); }
  // ---- roof equipment: penthouse, AHUs, BSL exhaust stacks, ducts, antenna ----
  const rt = RH + .35;
  sbox(0, rt, -6, 16, 4.2, 10, MAT.louver, false, 2.5); sbox(0, rt + 4.2, -6, 16.4, .3, 10.4, MAT.galv, false);
  for (const [x, z] of [[-20, 14], [-12, 14], [14, 14], [22, 14], [-22, -22], [22, -24]]) { sbox(x, rt, z, 5, 2.2, 2.6, MAT.offwhite, false, 2); for (const k of [-1.2, 1.2]) { sgeo(new THREE.CylinderGeometry(.9, .9, .12, 18), MAT.dark, x + k, rt + 2.26, z); sgeo(new THREE.CylinderGeometry(.08, .08, .14, 6), MAT.black, x + k, rt + 2.3, z); } sbox(x, rt + .6, z + 1.6, 1.2, 1.2, .8, MAT.galv, false); }
  for (const [x, z] of [[-22, -3], [22, -3], [-4, -26], [4, -26], [0, -31]]) { // high-plume lab exhaust fans
    sbox(x, rt, z, 2.2, 1.6, 2.2, MAT.galv, false); sgeo(new THREE.CylinderGeometry(.45, .6, 7, 16), MAT.galv, x, rt + 1.6 + 3.5, z); sgeo(new THREE.CylinderGeometry(.5, .45, .35, 16), MAT.dark, x, rt + 8.75, z);
    for (const y of [2.6, 4.4, 6.2]) sgeo(new THREE.TorusGeometry(.5, .04, 6, 16), MAT.dsteel, x, rt + y, z, Math.PI / 2);
  }
  sgeo(new THREE.BoxGeometry(18, .9, .9), MAT.galv, -9, rt + 1.2, 6); sgeo(new THREE.BoxGeometry(.9, .9, 16), MAT.galv, -16, rt + 1.2, -2); sgeo(new THREE.BoxGeometry(.9, .9, 14), MAT.galv, 16, rt + 1.2, -2);
  sgeo(new THREE.CylinderGeometry(.07, .1, 9, 6), MAT.dsteel, 26, rt + 4.5, -14); sgeo(new THREE.SphereGeometry(.09, 6, 4), MAT.redglow, 26, rt + 9.05, -14);
  sgeo(new THREE.SphereGeometry(.9, 16, 8, 0, TAU, 0, Math.PI / 2), MAT.white, 18, rt + .6, -12, -Math.PI / 2 + .5, .4, 0); sbox(18, rt, -12, .2, .9, .2, MAT.dsteel, false);
  for (let i = 0; i < 6; i++) sbox(-30 + i * 1.1, rt, -32.5, .8, .02, .8, MAT.dark, false);
  sign('BUILDING 7', -27, 7.4, 24.62, 0, 4.2, .6, '#3a3b3d', '#e9e6dd');
  // canopy + building sign
  for (const x of [-5.6, 5.6]) { sgeo(new THREE.CylinderGeometry(.18, .18, 3.3, 14), MAT.dsteel, x, 1.65, 29.9); sgeo(new THREE.CylinderGeometry(.26, .26, .2, 14), MAT.granite, x, .1, 29.9); }
  sign('HELIX BIOCONTAINMENT INSTITUTE', 0, 6.4, 24.62, 0, 15, 1.1, '#13202b', '#f1efe6');
  plane(TEX.bio, 8.6, 6.4, 24.63, 0, 1, 1);
  sbox(0, 3.25, 27.1, 12.6, .45, 6.4, MAT.precast, false, 2); sbox(0, 3.2, 27.1, 12, .06, 6, MAT.ceil, false, 1.2);
  for (const [x, z] of [[-4, 26], [4, 26], [-4, 28.5], [4, 28.5]]) sgeo(new THREE.CylinderGeometry(.09, .09, .05, 12), MAT.lamp, x, 3.2, z);
  for (const x of [-9, 9]) { sbox(x, 0, 26.2, 2.6, .55, 1.2, MAT.precast, true, 2); for (let i = 0; i < 4; i++) sgeo(new THREE.IcosahedronGeometry(.35, 1), MAT.leaf, x - .9 + i * .6, .75, 26.2, 0, 0, 0, 1, .75, 1); }

  // interior walls
  const D = (level, name, extra) => Object.assign({ level, name }, extra || {});
  wall('x', 12, -32, 32, [{ c: -26, w: 1.6, door: D(1, 'Armory') }, { c: -15, w: 1.6, door: D(0, 'Helix Café') }, { c: 0, w: 3.2, door: D(1, 'Secure area', { double: true }) }, { c: 15, w: 1.6, door: D(1, 'Management') }, { c: 26, w: 1.6, door: D(1, 'Security office') }, { c: -6, w: 3, win: true }, { c: 6, w: 3, win: true }], MAT.wall);
  for (const x of [-20, -10, 10, 20]) wall('z', x, 12, 24, [], MAT.wall);
  wall('x', 8, -32, 32, [{ c: -28, w: 4, win: true }, { c: -22, w: 2, door: D(2, 'Lab A — Virology') }, { c: -16, w: 4, win: true }, { c: -7.5, w: 1.6, door: D(1, 'Storage') }, { c: 0, w: 6, h: 3 }, { c: 7.5, w: 1.6, door: D(2, 'Server room') }, { c: 16, w: 4, win: true }, { c: 22, w: 2, door: D(2, 'Lab B — Diagnostics') }, { c: 28, w: 4, win: true }], MAT.wall);
  for (const x of [-12, -3, 3, 12]) wall('z', x, -14, 8, x === -12 || x === 12 ? [{ c: -2, w: 5, win: true }] : [], MAT.wall);
  wall('x', -14, -32, 32, [{ c: -22, w: 2, door: D(2, 'Lab A — Virology') }, { c: 0, w: 6, h: 3 }, { c: 22, w: 2, door: D(2, 'Lab B — Diagnostics') }], MAT.wall);
  wall('x', -18, -32, 32, [{ c: -22, w: 2, door: D(2, 'Cold storage') }, { c: 0, w: 2.4, door: D(3, 'BSL-4 airlock') }, { c: 22, w: 2, door: D(2, 'Conference room') }, { c: -6, w: 4, win: true }, { c: 6, w: 4, win: true }], MAT.wall);
  for (const x of [-12, 12]) wall('z', x, -34, -18, [], MAT.wall);
  for (const x of [-3, 3]) wall('z', x, -22, -18, [], MAT.wall);
  wall('x', -22, -3, 3, [{ c: 0, w: 2.4, door: D(3, 'BSL-4 containment') }], MAT.wall);
  wall('x', -28, -5, 5, [{ c: 0, w: 2, door: D(4, 'Pathogen vault', { color: 0x6c7379 }) }], MAT.wall);
  for (const x of [-5, 5]) wall('z', x, -34, -28, [], MAT.wall);

  // ---- Lobby ----
  ceilingLights(-10, 12, 10, 24, 4);
  // security desk: tall counter faces the entrance, guard stands behind it
  sbox(5, 0, 18.75, 3.6, 1.08, .55, MAT.wood, { cover: true }); sbox(5, 1.08, 18.7, 3.75, .05, .75, MAT.offwhite, false); sbox(5, .72, 18.3, 3.5, .04, .5, MAT.desk, false);
  sbox(7.05, 0, 17.6, .5, 1.08, 2.2, MAT.wood, { cover: true }); sbox(7.05, 1.08, 17.6, .62, .05, 2.3, MAT.offwhite, false);
  sbox(5, .02, 19.03, 3.6, .12, .02, MAT.base, false);
  monitorAt(4.3, .76, 18.45, Math.PI); monitorAt(5.5, .76, 18.45, Math.PI); monitorAt(6.6, .76, 17.6, -Math.PI / 2);
  sgeo(rbox(.45, .02, .15, .005), MAT.black, 4.9, .77, 18.1); sgeo(rbox(.07, .02, .1, .01), MAT.black, 5.3, .77, 18.1);
  sgeo(new THREE.BoxGeometry(.12, .22, .06), MAT.black, 6.4, .86, 18.35); sgeo(new THREE.CylinderGeometry(.004, .004, .2, 4), MAT.black, 6.42, 1.05, 18.35);
  chair(5, 17.0, 0);
  sign('SECURITY · VISITOR CHECK-IN', 5, .78, 19.04, 0, 2.6, .26, '#13202b', '#f1efe6');
  for (const z of [16, 19]) { if (placeProp('sofa', -4.6, 0, z, 0, 1.12)) solid(-5.6, 0, z - .45, -3.6, .75, z + .45, { cover: true }); else { sbox(-4.6, 0, z, 2.4, .45, .7, MAT.sofa, { cover: true }); sbox(-4.6, .45, z - .3, 2.4, .5, .12, MAT.sofa, false); } } plant(9.2, 23.2); plant(-9.2, 12.8); plant(9.2, 12.8);
  for (const x of [-1.2, 1.2]) { sbox(x - .5, 0, 13.4, .1, 2.2, .7, MAT.steel, false); sbox(x + .5, 0, 13.4, .1, 2.2, .7, MAT.steel, false); sbox(x, 2.1, 13.4, 1.1, .1, .7, MAT.steel, false); }
  plane(TEX.bio, 6, 2.95, 12.2, 0, .8, .8); // above the right window (the backlit HELIX panel sits above the left one)
  sbox(0, .01, 21, 3, .01, 3, MAT.dark, false);
  // ---- Armory ----
  ceilingLights(-32, 12, -20, 24, 4);
  sbox(-26, 0, 18, 9, 1.1, .7, MAT.dsteel, { cover: true }); sbox(-26, 1.1, 18, 9.1, .05, .8, MAT.black, false);
  plane(TEX.pegboard, -26, 1.9, 23.6, Math.PI, 10, 2.2);
  for (let i = 0; i < 10; i++) { const x = -30.5 + i; sbox(x, 1.15 + (i % 2) * .9, 23.5, .7, .12, .1, MAT.black, false); sbox(x - .1, 1.05 + (i % 2) * .9, 23.5, .1, .14, .08, MAT.black, false); }
  for (let i = 0; i < 4; i++) sbox(-31.4, 0, 13 + i * .9, .6, 1.9, .85, MAT.steel, false); solid(-31.7, 0, 12.5, -31.1, 1.9, 16.6);
  if (ASSETS.props.milcrate) { for (let i = 0; i < 2; i++) { placeProp('milcrate', -21.6 - i * 1.35, 0, 13.25, 0); solid(-22.25 - i * 1.35, 0, 13, -20.95 - i * 1.35, .46, 13.5, { cover: true }); } placeProp('milcrate', -22.3, .46, 13.25, .1); for (let i = 0; i < 5; i++) placeProp('ammo', -29.5 + i * .35, 1.15, 17.9, Math.PI / 2); placeProp('medbox', -23.2, 1.15, 18, 0); }
  else for (let i = 0; i < 3; i++) sbox(-21 - i * .8, 0, 13.2, .7, .5, .5, MAT.green, { cover: true });
  sign('ARMORY — requisitions', -26, 2.8, 23.55, Math.PI, 4, .45, '#2d1e14', '#f6e7c8');
  // ---- Helix Café (formerly the break room) ----
  buildCafe();
  // ---- Management: operations manager + institute director ----
  ceilingLights(10, 12, 20, 24, 4);
  sbox(15, .005, 18.5, 9.4, .01, 11.4, MAT.carpet, false, 2);
  desk(12.6, 16.8, 2, 1, true, MAT.wood); monitorAt(12.8, .79, 16.5, -Math.PI / 2); monitorAt(12.8, .79, 17.15, -Math.PI / 2); chair(11.45, 16.8, Math.PI / 2); chair(13.95, 16.3, -Math.PI / 2); chair(13.95, 17.35, -Math.PI / 2);
  sgeo(rbox(.12, .2, .1, .02), MAT.white, 12.5, .87, 17.6); sgeo(new THREE.CylinderGeometry(.04, .035, .1, 10), MAT.red, 12.4, .84, 16.1);
  desk(16.5, 20.55, 2.8, 1.15, false, MAT.deskdark); monitorAt(16.9, .79, 20.85, 0); chair(16.5, 21.75, Math.PI); chair(15.9, 19.35, 0); chair(17.15, 19.35, 0);
  sgeo(rbox(.4, .03, .3, .01), MAT.black, 16.0, .78, 20.75); sgeo(new THREE.CylinderGeometry(.035, .03, .09, 10), MAT.white, 17.6, .83, 20.4);
  sbox(16.5, 0, 23.55, 3.2, .9, .5, MAT.deskdark, true); for (let i = 0; i < 6; i++) sbox(15.2 + i * .45, .9, 23.6, .3, rand(.2, .32), .22, pick([MAT.navy, MAT.red, MAT.green, MAT.offwhite]), false);
  for (const [fx, c] of [[19.2, MAT.blue], [19.55, MAT.red]]) { sgeo(new THREE.CylinderGeometry(.02, .02, 2.2, 6), MAT.chrome, fx, 1.1, 23.5); sbox(fx + .22, 1.55, 23.5, .42, .6, .02, c, false); }
  shelf(19.5, 16.5, .6, 3, 2.1, MAT.wood); plant(10.8, 23); plant(10.8, 13);
  sign('OPERATIONS MANAGEMENT', 15, 2.95, 23.77, Math.PI, 3.2, .34);
  sign('DR. ELIAS VOSS · INSTITUTE DIRECTOR', 16.5, .9, 19.96, Math.PI, .9, .1, '#2d1e14', '#f6e7c8'); sign('DANA WHITFIELD · OPERATIONS MANAGER', 13.12, .9, 16.8, Math.PI / 2, .9, .1, '#13202b', '#f1efe6');
  plane(TEX.bio, 11.2, 2.0, 12.18, 0, .5, .5);
  // ---- Security office ----
  ceilingLights(20, 12, 32, 24, 4);
  sbox(26, 0, 22.4, 10, .78, 1.1, MAT.dsteel, { cover: true }); plane(TEX.cctv, 26, 2.1, 23.58, Math.PI, 8, 2, true);
  for (let i = 0; i < 4; i++) monitorAt(22.5 + i * 2.2, .78, 22.3, Math.PI); chair(24, 21.3, 0); chair(28, 21.3, 0);
  sbox(21, 0, 13.5, 1.6, .75, .8, MAT.desk, { cover: true }); sbox(20.5, 0, 16.5, .5, 1.9, 2.4, MAT.steel, true);
  sbox(31.3, 0, 14, .6, 2, 2.5, MAT.server, true);
  // ---- Main corridor & central corridor ----
  ceilingLights(-32, 8, 32, 12, 4); ceilingLights(-3, -14, 3, 8, 4); ceilingLights(-32, -18, 32, -14, 4);
  sign('LAB A ←   CONTAINMENT ↓   LAB B →', 0, 3.25, 8.2, 0, 5, .3, '#f2c230', '#141414');
  // ---- Lab A ----
  ceilingLights(-32, -14, -12, 8, 4);
  for (const z of [3, -2, -7]) for (const x of [-26, -18]) bench(x, z, 5, 1.4);
  for (let i = 0; i < 4; i++) { const z = 6 - i * 4.5; sbox(-31.3, 0, z, 1.2, .9, 1.6, MAT.offwhite, true); sbox(-31.3, .9, z, 1.1, 1.3, .08, MAT.glass, false); sbox(-31.5, 2.2, z, .8, .8, 1.6, MAT.offwhite, false); }
  sbox(-12.8, 0, -11, .9, 2, 1.8, MAT.white, true); plane(TEX.bio, -12.32, 1.5, -11, -Math.PI / 2, .5, .5);
  sign('VIROLOGY', -22, 3.24, 7.83, Math.PI, 2.6, .42, '#2a4f8f', '#fff');
  // ---- Storage ----
  ceilingLights(-12, -14, -3, 8, 4);
  for (const z of [4, 0, -4, -8, -12]) shelf(-7.5, z, 6.5, .7, 2.2);
  // ---- Server room ----
  ceilingLights(3, -14, 12, 8, 4);
  for (const z of [4, 0, -4, -8]) for (const x of [5.5, 9.5]) { sbox(x, 0, z, 2.4, 2.1, .9, MAT.black, true); sgeo(new THREE.PlaneGeometry(2.3, 2), MAT.server, x, 1.05, z + .46); }
  // ---- Lab B ----
  ceilingLights(12, -14, 32, 8, 4);
  for (const z of [3, -2, -7]) for (const x of [18, 26]) bench(x, z, 5, 1.4);
  for (let i = 0; i < 5; i++) { sbox(31.2, 0, 6 - i * 3.5, 1.1, 1.1, 1.4, MAT.white, true); sbox(31.2, 1.1, 6 - i * 3.5, .4, .5, 1, MAT.black, false); }
  sign('DIAGNOSTICS', 22, 3.24, 7.83, Math.PI, 2.6, .42, '#2e5d3b', '#fff');
  // ---- Cold storage ----
  ceilingLights(-32, -34, -12, -18, 4);
  for (let i = 0; i < 6; i++) sbox(-30.9, 0, -20 - i * 2.2, 1.5, 2, 1.9, MAT.white, true);
  for (let i = 0; i < 4; i++) sbox(-20 + (i % 2) * 4, 0, -24 - Math.floor(i / 2) * 5, 2.4, 1, 1.2, MAT.white, { cover: true });
  for (let i = 0; i < 5; i++) { sgeo(new THREE.CylinderGeometry(.35, .35, 1.2, 14), MAT.cyl, -14 - (i % 2) * .9, .6, -30 - Math.floor(i / 2) * 1.2); }
  solid(-15.5, 0, -32.5, -13.5, 1.2, -29.4, { cover: true });
  // ---- Conference room ----
  ceilingLights(12, -34, 32, -18, 4);
  sbox(22, .005, -26, 19.4, .01, 15.4, MAT.carpet, false, 2);
  sbox(22, .74, -26, 7, .06, 1.8, MAT.deskdark, false); sbox(22, 0, -26, 6.4, .74, 1.2, MAT.dark, { cover: true });
  for (let i = 0; i < 5; i++) { chair(19.2 + i * 1.4, -27.4, 0); chair(19.2 + i * 1.4, -24.6, Math.PI); }
  sgeo(new THREE.BoxGeometry(3.2, 1.8, .06), MAT.black, 22, 1.8, -33.8); plane(TEX.monitor, 22, 1.8, -33.76, 0, 3.0, 1.65, true);
  sbox(31.6, 1, -26, .05, 1.2, 3, MAT.white, false); sbox(15, 0, -32.5, 3, .45, .9, MAT.sofa, { cover: true }); plant(13, -19); plant(31, -33);
  // ---- Containment ----
  ceilingLights(-12, -34, 12, -22, 4);
  sbox(0, -.08, -21.5, 24, .03, .6, MAT.hazard, false, 1.2);
  for (const z of [-24, -30]) for (const x of [-9, 9]) { sbox(x, 0, z, 2, 1, .9, MAT.white, { cover: true }); sbox(x, 1, z, 2, 1.1, .06, MAT.glass, false); }
  for (let i = 0; i < 5; i++) sbox(-11.6, .4, -23 - i * .9, .25, 1.4, .6, MAT.suit, false);
  for (const x of [-1.6, 1.6]) for (const z of [-19, -21]) sgeo(new THREE.CylinderGeometry(.08, .12, .2, 8), MAT.chrome, x, 3.2, z);
  plane(TEX.bio, -2.83, 1.8, -20, Math.PI / 2, .8, .8); plane(TEX.bio, 0, 1.8, -27.84, 0, 1, 1);
  sign('BSL-4 — AUTHORIZED PERSONNEL ONLY', 0, 3.15, -17.82, 0, 4.5, .35, '#f2c230', '#141414');
  // vault
  sbox(0, 0, -31.5, 1.2, 1, 1.2, MAT.dsteel, { cover: true });
  sgeo(new THREE.CylinderGeometry(.28, .28, .9, 16, 1, true), MAT.glass, 0, 1.45, -31.5);
  for (let i = 0; i < 4; i++) sbox(-4.4, 0, -29 - i * 1.2, .9, 2, 1, MAT.steel, true);
  for (let i = 0; i < 4; i++) sbox(4.4, 0, -29 - i * 1.2, .9, 2, 1, MAT.steel, true);
  decorateLab();
}

// ================= signage & set dressing =================
const ICONCOL = { lab: '#2a4f8f', diag: '#2e5d3b', sec: '#a8262b', ops: '#6b4f9a', exit: '#18a058', cont: '#d9a521', gen: '#4d5a66' };
function wayTex(rows, w, h) {
  return ctex(w, h, (x) => {
    x.fillStyle = '#16232f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, 6);
    const rh = (h - 12) / rows.length;
    rows.forEach(([arrow, text, col], i) => {
      const y = 10 + i * rh;
      if (i) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(16, y, w - 32, 2); }
      x.fillStyle = col || '#4d5a66'; x.fillRect(18, y + rh * .22, rh * .56, rh * .56);
      x.fillStyle = '#f4f2ea'; x.font = `600 ${Math.floor(rh * .46)}px "Barlow Condensed", Arial Narrow, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'left';
      x.fillText(text, 30 + rh * .62, y + rh / 2, w - rh * 2.2);
      x.save(); x.translate(w - rh * .7, y + rh / 2); x.rotate({ '↑': 0, '→': Math.PI / 2, '↓': Math.PI, '←': -Math.PI / 2 }[arrow] || 0);
      x.fillStyle = '#f4f2ea'; x.beginPath(); const a = rh * .3; x.moveTo(0, -a); x.lineTo(a * .85, 0); x.lineTo(a * .32, 0); x.lineTo(a * .32, a); x.lineTo(-a * .32, a); x.lineTo(-a * .32, 0); x.lineTo(-a * .85, 0); x.closePath(); x.fill(); x.restore();
    });
  });
}
function hangSign(x, z, ry, rowsA, rowsB, w = 2.1) {
  const h = .2 + Math.max(rowsA.length, rowsB.length) * .2, y = H - .55 - h / 2;
  sbox(x, y - h / 2, z, Math.abs(Math.sin(ry)) > .5 ? .05 : w, h, Math.abs(Math.sin(ry)) > .5 ? w : .05, MAT.dark, false);
  for (const s of [-1, 1]) { const ox = Math.abs(Math.sin(ry)) > .5 ? 0 : s * w * .4, oz = Math.abs(Math.sin(ry)) > .5 ? s * w * .4 : 0; sgeo(new THREE.CylinderGeometry(.008, .008, H - y - h / 2, 4), MAT.chrome, x + ox, (H + y + h / 2) / 2, z + oz); }
  const mk = (rows, r, off) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: wayTex(rows, 512, Math.round(512 * h / w)), toneMapped: false })); m.position.set(x + Math.sin(r) * off, y, z + Math.cos(r) * off); m.rotation.y = r; scene.add(m); };
  mk(rowsA, ry, .03); mk(rowsB, ry + Math.PI, .03);
}
function wallSign(rows, x, y, z, ry, w) { const h = .16 + rows.length * .19; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: wayTex(rows, 512, Math.round(512 * h / w)), toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; }
function plaqueTex(num, name, lvl) {
  return ctex(256, 176, (x, w, h) => {
    x.fillStyle = '#eef0f0'; x.fillRect(0, 0, w, h); x.fillStyle = ['#7d868d', '#3e6fa3', '#3f8a5a', '#d9a521', '#a82f2f'][Math.min(4, lvl)]; x.fillRect(0, 0, w, 34);
    x.fillStyle = '#fff'; x.font = '700 22px "Barlow Condensed", Arial'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(lvl ? 'CLEARANCE L' + lvl : 'OPEN ACCESS', 12, 18);
    x.fillStyle = '#16202a'; x.font = '700 52px "Barlow Condensed", Arial'; x.fillText(num, 12, 72); x.font = '600 26px "Barlow Condensed", Arial'; x.fillText(name.toUpperCase(), 12, 120, w - 24);
    x.font = '500 15px Barlow, Arial'; x.fillStyle = '#5a6670'; x.fillText(lvl >= 2 ? 'Badge required · No tailgating' : 'Helix Biocontainment Institute', 12, 152, w - 70);
    if (lvl >= 2) { x.save(); x.translate(w - 34, 70); x.strokeStyle = '#111'; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * TAU / 3); x.beginPath(); x.arc(0, -11, 10, 0, TAU); x.stroke(); x.restore(); } x.restore(); }
    x.fillStyle = '#c8ccce'; x.fillRect(w - 42, 136, 30, 30); x.fillStyle = '#16202a'; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) if ((i * 7 + k * 3 + num.length) % 3) x.fillRect(w - 40 + i * 4.5, 138 + k * 4.5, 3, 3);
  });
}
function clockTex() { return ctex(128, 128, (x, w) => { x.fillStyle = '#f7f7f4'; x.beginPath(); x.arc(64, 64, 60, 0, TAU); x.fill(); x.lineWidth = 6; x.strokeStyle = '#222'; x.stroke(); x.fillStyle = '#222'; for (let i = 0; i < 12; i++) { x.save(); x.translate(64, 64); x.rotate(i * TAU / 12); x.fillRect(-2, -54, 4, i % 3 ? 7 : 12); x.restore(); } x.save(); x.translate(64, 64); x.rotate(TAU * (9.68 / 12)); x.fillRect(-3, -34, 6, 38); x.restore(); x.save(); x.translate(64, 64); x.rotate(TAU * (41 / 60)); x.fillRect(-2, -48, 4, 52); x.restore(); x.fillStyle = '#c0302a'; x.save(); x.translate(64, 64); x.rotate(TAU * .3); x.fillRect(-1, -50, 2, 56); x.restore(); }); }
function posterTex(title, lines, col) { return ctex(256, 352, (x, w, h) => { x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.fillStyle = col; x.fillRect(0, 0, w, 80); x.fillStyle = '#fff'; x.font = '700 34px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText(title, w / 2, 50, w - 20); x.fillStyle = '#1b232b'; x.font = '500 20px Barlow, Arial'; lines.forEach((l, i) => x.fillText(l, w / 2, 120 + i * 34, w - 24)); x.fillStyle = col; x.fillRect(20, h - 30, w - 40, 6); }); }
function extinguisher(x, z, ry) { addExt(x, 0, z, ry); }
function extinguisherStatic(x, z, ry) {
  const ox = Math.sin(ry) * .1, oz = Math.cos(ry) * .1;
  sgeo(new THREE.CylinderGeometry(.075, .075, .46, 14), MAT.fire, x + ox, .92, z + oz); sgeo(new THREE.SphereGeometry(.075, 12, 6, 0, TAU, 0, Math.PI / 2), MAT.fire, x + ox, 1.15, z + oz);
  sgeo(new THREE.BoxGeometry(.05, .08, .05), MAT.black, x + ox, 1.24, z + oz); sgeo(new THREE.CylinderGeometry(.012, .012, .35, 6), MAT.black, x + ox * 1.6 + Math.cos(ry) * .06, 1.05, z + oz * 1.6 - Math.sin(ry) * .06, .15);
  sgeo(new THREE.BoxGeometry(.2, .04, .2), MAT.dsteel, x + ox * .5, .68, z + oz * .5, 0, ry);
  const t = signTex('FIRE EXTINGUISHER', '#c4221c', '#ffffff', 256, 96); const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .13), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x + Math.sin(ry) * .012, 1.62, z + Math.cos(ry) * .012); m.rotation.y = ry; scene.add(m);
}
function exitSign(x, y, z, ry, arrow) {
  sgeo(new THREE.BoxGeometry(.5, .2, .06), MAT.white, x - Math.sin(ry) * .03, y, z - Math.cos(ry) * .03, 0, ry);
  const t = ctex(256, 96, (c, w, h) => { c.fillStyle = '#12a350'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 58px "Barlow Condensed", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((arrow === '←' ? '← ' : '') + 'EXIT' + (arrow === '→' ? ' →' : ''), w / 2, h / 2 + 2);
    c.beginPath(); c.arc(30, 30, 7, 0, TAU); c.fill(); c.fillRect(25, 38, 9, 26); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.46, .17), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x + Math.sin(ry) * .005, y, z + Math.cos(ry) * .005); m.rotation.y = ry; scene.add(m);
}
function domeCam(x, z, y = H) { sgeo(new THREE.CylinderGeometry(.13, .13, .03, 16), MAT.white, x, y - .015, z); sgeo(new THREE.SphereGeometry(.1, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), MAT.black, x, y - .03, z); sgeo(new THREE.SphereGeometry(.012, 6, 4), MAT.redglow, x + .06, y - .05, z); }
function stool(x, z) { if (placeProp('stool', x, 0, z, rand(0, TAU))) return; sgeo(new THREE.CylinderGeometry(.18, .18, .05, 14), MAT.black, x, .66, z); sgeo(new THREE.CylinderGeometry(.025, .025, .62, 6), MAT.chrome, x, .33, z); sgeo(new THREE.CylinderGeometry(.2, .22, .03, 14), MAT.chrome, x, .02, z); sgeo(new THREE.TorusGeometry(.15, .01, 4, 16), MAT.chrome, x, .28, z, Math.PI / 2); }
function decorateLab() {
  // door plaques (both sides, opposite the badge reader)
  let n = 0; const wing = (x, z) => z > 12 ? 'G' : z > -14 ? (x < 0 ? 'A' : 'B') : 'C';
  for (const d of DOORS) {
    if (!d.name || d.noSign || d.auto || d.exit || d.locked || !inBuilding(d.x, d.z)) continue;
    const num = wing(d.x, d.z) + '-' + (101 + n++);
    const mat = new THREE.MeshStandardMaterial({ map: plaqueTex(num, d.name, d.level), roughness: .35, metalness: .1 });
    for (const sd of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .21), mat);
      if (d.axis === 'x') { m.position.set(d.x - d.w / 2 - .45, 1.55, d.z + sd * .171); m.rotation.y = sd > 0 ? 0 : Math.PI; }
      else { m.position.set(d.x + sd * .171, 1.55, d.z - d.w / 2 - .45); m.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; }
      scene.add(m);
    }
  }
  // hanging wayfinding signs
  const L_ = ICONCOL;
  hangSign(-4.5, 10, Math.PI / 2, [['↑', 'Storage · Lab A — Virology', L_.lab], ['↑', 'Café · Armory', L_.sec], ['↑', 'Emergency exit', L_.exit]], [['↑', 'Lobby · Containment', L_.cont], ['↑', 'Management · Security office', L_.ops]]);
  hangSign(4.5, 10, -Math.PI / 2, [['↑', 'Server room · Lab B — Diagnostics', L_.diag], ['↑', 'Management · Security office', L_.ops]], [['↑', 'Lobby · Containment', L_.cont], ['↑', 'Lab A · Armory · Exit', L_.lab]]);
  hangSign(0, 1, 0, [['↑', 'Lobby · Main entrance', L_.gen], ['↑', 'Armory · Security office', L_.sec]], [['↑', 'BSL-4 Containment', L_.cont], ['↑', 'Cold storage · Conference room', L_.lab]], 2.3);
  hangSign(-10, -16, Math.PI / 2, [['↑', 'Cold storage', L_.lab], ['↑', 'Lab A (rear entrance)', L_.lab]], [['↑', 'BSL-4 Airlock', L_.cont], ['↑', 'Conference room · Lab B', L_.diag]]);
  hangSign(10, -16, -Math.PI / 2, [['↑', 'Conference room', L_.ops], ['↑', 'Lab B (rear entrance)', L_.diag]], [['↑', 'BSL-4 Airlock', L_.cont], ['↑', 'Cold storage · Lab A', L_.lab]]);
  hangSign(-20, 10, Math.PI / 2, [['↑', 'Emergency exit', L_.exit], ['←', 'Armory', L_.sec]], [['↑', 'Lobby · Labs', L_.gen]], 1.6);
  // wall directory in the lobby
  wallSign([['', 'FACILITY DIRECTORY', '#f2c230'], ['', 'G  Lobby · Armory · Café · Management · Security', L_.sec], ['', 'A  Lab A — Virology · Storage', L_.lab], ['', 'B  Lab B — Diagnostics · Server room', L_.diag], ['', 'C  BSL-4 Containment · Cold storage · Conference', L_.cont]], -3.4, 1.65, 12.2, 0, 2.1);
  wallSign([['←', 'West wing: Lab A · Storage · Armory', L_.lab], ['→', 'East wing: Lab B · Server · Management', L_.diag], ['↓', 'South: BSL-4 Containment', L_.cont]], -5.2, 2.05, 8.17, 0, 2.3);
  // exit signs
  exitSign(-31.75, 3.22, 10, Math.PI / 2); exitSign(0, 3.1, 23.85, Math.PI); exitSign(0, 3.28, 12.17, 0, '↑');
  exitSign(-12, 2.75, 8.16, 0, '←'); exitSign(-3, 2.9, 11.84, Math.PI, '→');
  // fire safety
  for (const [x, z, r] of [[-19, 11.84, Math.PI], [9, 11.84, Math.PI], [19, 11.84, Math.PI], [-12, 8.16, 0], [12, 8.16, 0], [-2.84, -8, Math.PI / 2], [2.84, 3, -Math.PI / 2], [-15, -14.16, Math.PI], [15, -17.84, 0], [9.84, 16, -Math.PI / 2], [-31.84, 2.5, Math.PI / 2], [31.84, 0, -Math.PI / 2], [-11.85, -30, -Math.PI / 2]]) extinguisher(x, z, r);
  for (const [x, z, r] of [[-31.84, 11.2, Math.PI / 2], [2.2, 23.82, Math.PI]]) { sbox(x + Math.sin(r) * .04, 1.25, z + Math.cos(r) * .04, Math.abs(Math.sin(r)) > .5 ? .06 : .12, .16, Math.abs(Math.sin(r)) > .5 ? .12 : .06, MAT.fire, false); }
  // AED cabinet
  sbox(-9.8, 1.1, 14.15, .08, .5, .4, MAT.white, false); sign('AED', -9.755, 1.42, 14.15, Math.PI / 2, .36, .12, '#12a350', '#fff');
  // cameras
  for (const [x, z] of [[-24, 10], [0, 10], [24, 10], [0, -4], [0, -16], [-24, -16], [24, -16], [8.5, 22.5], [-8.5, 13.5], [0, -26], [-22, -4], [22, -4], [-26, 22], [26, 14], [0, -30]]) domeCam(x, z);
  // clocks
  const ct = clockTex(); for (const [x, y, z, r] of [[9.83, 2.6, 18, -Math.PI / 2], [-19.83, 2.4, 17.5, Math.PI / 2], [31.8, 2.5, 18, -Math.PI / 2], [-31.8, 3.25, -3, Math.PI / 2], [17, 2.55, 12.2, 0]]) { if (placeProp('clock', x + Math.sin(r) * .03, y - .16, z + Math.cos(r) * .03, r)) continue; const m = plane(ct, x, y, z, r, .34, .34); m.material.transparent = true; }
  // posters & boards
  plane(posterTex('PPE REQUIRED', ['Lab coat · Gloves · Eye protection', 'beyond this point.', '', 'No food or drink', 'in laboratory areas.'], '#2a4f8f'), -12.18, 1.6, 4.5, -Math.PI / 2, .6, .82);
  plane(posterTex('WASH YOUR HANDS', ['20 seconds · soap & water', 'before leaving the lab.', '', 'Report every spill', 'to the lab supervisor.'], '#2e5d3b'), 12.18, 1.6, 4.5, Math.PI / 2, .6, .82);
  plane(posterTex('SEE SOMETHING?', ['Say something.', 'Security ext. 4400', '', 'Never hold a secure', 'door for anyone.'], '#a8262b'), -10.18, 1.6, 21.5, -Math.PI / 2, .6, .82);
  plane(posterTex('DAYS WITHOUT', ['A SECURITY INCIDENT', '', '214', '', 'Keep it that way.'], '#13202b'), 20.18, 1.7, 20, Math.PI / 2, .6, .82);
  plane(posterTex('BSL-4 PROTOCOL', ['Positive-pressure suit only.', 'Two-person rule in effect.', 'Chemical shower on exit.', '', 'Airlock: Level 3+'], '#d9a521'), -2.85, 1.6, -16.2, Math.PI / 2, .6, .82);
  // lab stools, sinks, waste bins
  for (const [x, z] of [[-26, 1.9], [-18, 1.9], [-26, -3.1], [-18, -8.1], [18, 1.9], [26, 1.9], [26, -3.1], [18, -8.1]]) stool(x + rand(-1, 1), z);
  for (const x of [-14, 14]) { sbox(x, 0, 6.9, 1.4, .9, .6, MAT.offwhite, true); sbox(x, .9, 6.9, 1.42, .04, .62, MAT.steel, false); sgeo(new THREE.TorusGeometry(.1, .015, 6, 12, Math.PI), MAT.chrome, x, 1.1, 7.05, 0, 0, 0); }
  for (const [x, z] of [[-13, 6.6], [13, 6.6], [-12.7, -12.5], [12.7, -12.5]]) { sgeo(new THREE.CylinderGeometry(.2, .18, .6, 12), MAT.red, x, .3, z); plane(TEX.bio, x, .35, z + .205, 0, .2, .2); }
  // BSL-4 floor markings in the rear corridor
  sbox(0, .006, -17.2, 3.2, .005, .25, MAT.hazard, false, .5); sbox(0, .006, -14.8, 3.2, .005, .1, MAT.hazard, false, .5);
  const st = signTex('STOP · LEVEL 3 CLEARANCE', '#f2c230', '#141414', 512, 96); const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .45), new THREE.MeshBasicMaterial({ map: st })); sm.rotation.x = -Math.PI / 2; sm.position.set(0, .012, -16.5); scene.add(sm);
  // lobby: logo floor inlay, rug, coffee table, framed art
  const lt = ctex(256, 256, (x, w) => { x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, w, w); x.strokeStyle = '#13202b'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 110, 0, TAU); x.stroke(); x.fillStyle = '#13202b'; x.font = '700 64px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HELIX', 128, 132); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: .3, polygonOffset: true, polygonOffsetFactor: -1 })); lm.rotation.x = -Math.PI / 2; lm.position.set(0, .013, 18.5); scene.add(lm);
  sbox(-4.6, .004, 17.5, 3, .01, 4.6, MAT.carpet, false, 2); sbox(-5.5, 0, 17.5, .9, .42, 1.1, MAT.deskdark, { cover: true }); sbox(-5.5, .42, 17.5, 1, .03, 1.2, MAT.glass, false);
  for (const [z, c] of [[12.95, '#2a4f8f'], [20.5, '#2e5d3b']]) { const t = ctex(160, 120, (x, w, h) => { x.fillStyle = '#e9e6df'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c); g.addColorStop(1, '#c9d6dd'); x.fillStyle = g; x.fillRect(12, 12, w - 24, h - 24); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w / 2, h / 2, 8 + i * 8, 0, TAU); x.stroke(); } }); sbox(-9.82, 1.25, z, .04, .92, 1.22, MAT.dark, false); plane(t, -9.795, 1.71, z, Math.PI / 2, 1.1, .8); }
  // corridor benches + recycling
  sbox(-9, 0, 8.45, 1.6, .45, .45, MAT.wood, false); sbox(10, 0, 11.55, 1.6, .45, .45, MAT.wood, false);
  // exposed cable tray, conduit and emergency lighting in the corridors (industrial research-building look)
  for (const [x0, x1, z, y] of [[-31.5, 31.5, 11.35, 3.28], [-31.5, 31.5, -17.4, 3.25]]) { sbox((x0 + x1) / 2, y, z, x1 - x0, .03, .42, MAT.galv, false); for (const e of [-.2, .2]) sbox((x0 + x1) / 2, y, z + e, x1 - x0, .09, .02, MAT.galv, false); for (let x = x0 + 1; x < x1; x += 2.4) sbox(x, y + .03, z, .02, H - y - .03, .02, MAT.dsteel, false); for (let i = 0; i < 4; i++) sgeo(new THREE.CylinderGeometry(.025, .025, x1 - x0, 6), [MAT.dark, MAT.blue, MAT.red, MAT.dark][i], (x0 + x1) / 2, y + .06, z - .12 + i * .08, 0, 0, Math.PI / 2); }
  sbox(2.6, 3.28, -3, .42, .03, 21, MAT.galv, false); sgeo(new THREE.CylinderGeometry(.03, .03, 21, 6), MAT.dark, 2.5, 3.33, -3, Math.PI / 2);
  for (const [x, z, r] of [[-20, 11.84, Math.PI], [8, 11.84, Math.PI], [-2.84, -2, Math.PI / 2], [20, -17.84, 0], [-20, -14.16, Math.PI]]) { sgeo(new THREE.BoxGeometry(.4, .14, .1), MAT.white, x + Math.sin(r) * .05, 3.05, z + Math.cos(r) * .05, 0, r); for (const o of [-.1, .1]) sgeo(new THREE.CylinderGeometry(.04, .04, .06, 8), MAT.lamp, x + Math.cos(r) * o + Math.sin(r) * .12, 3.0, z - Math.sin(r) * o + Math.cos(r) * .12, Math.PI / 2, r, 0); }
  // pipes along the rear corridor ceiling
  for (const [y, z, m] of [[3.35, -14.4, MAT.chrome], [3.2, -14.4, MAT.yellow], [3.35, -17.6, MAT.green]]) sgeo(new THREE.CylinderGeometry(.05, .05, 64, 10), m, 0, y, z, 0, 0, Math.PI / 2);
}

// ================= second floor: stairs + SWAT wing =================
function lights2(x0, z0, x1, z1, step, Y) { for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) { sbox(x, Y - .045, z, 1.24, .045, .64, MAT.frame, false); sbox(x, Y - .05, z, 1.18, .01, .58, MAT.light, false); LIGHTPTS.push([x, z, Y]); } }
function chairAt(x, Y, z, ry) { sgeo(rbox(.5, .08, .48, .03), MAT.chair, x, Y + .47, z, 0, ry); sgeo(rbox(.46, .52, .07, .03), MAT.chair, x - Math.sin(ry) * .25, Y + .8, z - Math.cos(ry) * .25, 0, ry); sgeo(new THREE.CylinderGeometry(.03, .03, .4, 8), MAT.chrome, x, Y + .22, z); sgeo(new THREE.CylinderGeometry(.28, .28, .03, 10), MAT.black, x, Y + .02, z); }
function screenAt(tex, x, Y, z, ry, w, h) { sgeo(new THREE.BoxGeometry(w + .08, h + .08, .06), MAT.black, x - Math.sin(ry) * .03, Y, z - Math.cos(ry) * .03, 0, ry); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(x, Y, z); m.rotation.y = ry; scene.add(m); }
function buildUpstairs(RH) {
  const Y = FLOOR2, Hh = CEIL2 - FLOOR2, W2 = (x0, z0, x1, z1, gaps, mat) => { // upstairs wall with doorway gaps along its length
    const hz = z0 === z1, a = hz ? x0 : z0, b = hz ? x1 : z1; let cur = a;
    for (const [c, w] of (gaps || []).sort((p, q) => p[0] - q[0])) { if (c - w / 2 > cur) seg(cur, c - w / 2); if (hz) sbox(c, Y + 2.4, z0, w, Hh - 2.4, .2, mat || MAT.wall, false); else sbox(x0, Y + 2.4, c, .2, Hh - 2.4, w, mat || MAT.wall, false);
      for (const e of [c - w / 2, c + w / 2]) hz ? sbox(e, Y, z0, .07, 2.4, .26, MAT.frame, false) : sbox(x0, Y, e, .26, 2.4, .07, MAT.frame, false); cur = c + w / 2; }
    if (b > cur) seg(cur, b);
    function seg(p, q) { if (hz) { sbox((p + q) / 2, Y, z0, q - p, Hh, .2, mat || MAT.wall, true); sbox((p + q) / 2, Y, z0, q - p, .1, .23, MAT.base, false); } else { sbox(x0, Y, (p + q) / 2, .2, Hh, q - p, mat || MAT.wall, true); sbox(x0, Y, (p + q) / 2, .23, .1, q - p, MAT.base, false); } }
  };
  // floors (carpet tiles in rooms, vinyl in the corridor) and ceiling
  sbox(0, Y, 13.3, 64, .01, 2.6, MAT.tile, false, 2.4);
  for (const [x0, x1] of [[-32, STAIR.x0], [STAIR.x1, 32]]) sbox((x0 + x1) / 2, Y, 19.3, x1 - x0, .012, 9.4, MAT.carpet, false, 2);
  sbox(0, CEIL2, 18, 64, .12, 12, MAT.ceil, false, 1.2); lights2(-32, 12, 32, 24, 4, CEIL2);
  // ---- exterior: precast spandrels with real glazing, curtain wall over the atrium ----
  const win = (x0, z0, x1, z1) => { const hz = z0 === z1, len = hz ? x1 - x0 : z1 - z0, c = hz ? (x0 + x1) / 2 : (z0 + z1) / 2, put = (y, h, m, t, sld) => hz ? sbox(c, y, z0, len, h, t, m, sld, 2) : sbox(x0, y, c, t, h, len, m, sld, 2);
    put(H, 1.0 + (Y - H), MAT.precast, .3, true); put(Y + 1.0, 1.9, MAT.glass, .05, { glass: true, noRay: true }); put(Y + 2.9, RH - Y - 2.9, MAT.precast, .3, true);
    const n = Math.round(len / 1.5); for (let i = 0; i <= n; i++) { const o = (hz ? x0 : z0) + len * i / n; hz ? sbox(o, Y + 1.0, z0, .07, 1.9, .16, MAT.frame, false) : sbox(x0, Y + 1.0, o, .16, 1.9, .07, MAT.frame, false); }
    hz ? sbox(c, Y + .97, z0, len, .05, .45, MAT.frame, false) : sbox(x0, Y + .97, c, .45, .05, len, MAT.frame, false); };
  win(-32.3, 24.2, -10, 24.2); win(10, 24.2, 32.3, 24.2); win(-32.2, 12, -32.2, 24.2); win(32.2, 12, 32.2, 24.2);
  sbox(0, H, 24.2, 20, Y + .1 - H, .3, MAT.precast, true, 2); sbox(0, Y + .1, 24.2, 20, RH - Y - .1, .04, MAT.glass, { glass: true, noRay: true });
  for (let x = -10; x <= 10; x += 2) sbox(x, Y, 24.24, .09, RH - Y, .14, MAT.frame, false); for (const y of [Y + 1.4, Y + 3.0]) sbox(0, y, 24.24, 20, .06, .14, MAT.frame, false);
  sbox(0, RH - .2, 24.2, 20, .2, .32, MAT.precast, false, 2);
  // ---- stairs: precast treads, anti-slip nosings, glass balustrade, handrail ----
  const n = 19, run = (STAIR.zBot - STAIR.zTop) / n, rise = Y / n, sx = (STAIR.x0 + STAIR.x1) / 2, sw = STAIR.x1 - STAIR.x0;
  for (let i = 0; i < n; i++) { const z = STAIR.zBot - (i + .5) * run; sbox(sx, 0, z, sw, (i + 1) * rise, run, MAT.precast, false, 2); sbox(sx, (i + 1) * rise, z + run / 2 - .04, sw, .012, .06, MAT.yellow, false); }
  solid(STAIR.x1 - .06, 0, STAIR.zTop, STAIR.x1 + .06, Y + 1.1, STAIR.zBot, { glass: true }); solid(STAIR.x0, 0, 12.2, STAIR.x1, H, STAIR.zTop, {});
  for (let i = 0; i < n; i++) { const z = STAIR.zBot - (i + .5) * run; sbox(STAIR.x1, (i + 1) * rise, z, .03, .95, run + .01, MAT.glass, false); }
  const hr = Math.hypot(STAIR.zBot - STAIR.zTop, Y); sgeo(new THREE.CylinderGeometry(.03, .03, hr, 8), MAT.chrome, STAIR.x1, Y / 2 + 1.0, (STAIR.zBot + STAIR.zTop) / 2, Math.atan2(STAIR.zBot - STAIR.zTop, Y), 0, 0);
  sbox(sx, Y, STAIR.zBot + .05, sw, 1.05, .05, MAT.glass, { glass: true, noRay: true }); solid(STAIR.x0, Y, STAIR.zBot - .05, STAIR.x1, Y + 1.1, STAIR.zBot + .1, { glass: true });
  for (let i = 0; i < 6; i++) sbox(STAIR.x1 + .05, i * rise * 3, STAIR.zBot - (i * 3 + 1.5) * run, .05, rise * 3, run * 3, MAT.wall, false); // under-stair wall
  // ---- upstairs walls ----
  W2(-32, 12, 32, 12); // corridor north wall (mechanical floor beyond)
  W2(-32, 14.6, -10, 14.6, [[-26, 1.6], [-15, 1.6]]); W2(STAIR.x1, 14.6, 32, 14.6, [[2, 2.4], [15, 1.6], [26, 1.6]]);
  W2(-10, 14.6, -10, 24); W2(-20, 14.6, -20, 24); W2(10, 14.6, 10, 24); W2(20, 14.6, 20, 24);
  sbox(STAIR.x1, Y, 24 - .9, .06, 1.05, 1.8, MAT.glass, { glass: true, noRay: true });
  for (const [x, z, t] of [[-26, 14.5, 'TRAINING'], [-15, 14.5, 'LOCKERS'], [2, 14.5, 'SWAT READY ROOM'], [15, 14.5, 'TACTICAL ARMORY'], [26, 14.5, 'COMMAND & COMMS']]) sign(t, x, Y + 2.75, z - .02, Math.PI, 2.2, .3, '#1d2b3a', '#f2f2ee');
  sign('2ND FLOOR · TACTICAL RESPONSE UNIT', -4, Y + 2.2, 12.13, 0, 3.6, .34, '#13202b', '#f2c230');
  wallSign([['↑', 'Ready room · Armory · Command', '#a8262b'], ['←', 'Training · Lockers', '#4d5a66']], -5.5, Y + 1.6, 12.13, 0, 2.6);
  // ---- SWAT ready room ----
  sbox(1.5, Y + .74, 19.6, 6, .06, 1.6, MAT.deskdark, false); sbox(1.5, Y, 19.6, 5.4, .74, 1.1, MAT.dark, { cover: true });
  for (let i = 0; i < 4; i++) { chairAt(-.6 + i * 1.4, Y, 18.3, 0); chairAt(-.6 + i * 1.4, Y, 20.9, Math.PI); }
  const mapT = ctex(512, 288, (x, w, h) => { x.fillStyle = '#0d1a24'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5ad1ff'; x.lineWidth = 2; x.strokeRect(40, 30, 430, 200); for (const [a, b, c, d] of [[40, 80, 470, 80], [40, 110, 470, 110], [160, 30, 160, 80], [300, 30, 300, 80], [240, 110, 240, 230], [300, 160, 400, 160]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(240, 205, 8, 0, TAU); x.fill(); x.fillStyle = '#e8f2f6'; x.font = '600 18px Barlow, Arial'; x.fillText('HELIX INSTITUTE — VAULT ACCESS ROUTES', 40, 22); x.font = '500 14px Barlow, Arial'; x.fillText('VAULT', 252, 210); x.fillText('LOBBY', 220, 60); x.fillText('BSL-4', 250, 180); x.fillStyle = '#9fe0a0'; x.fillText('TEAM 1 → STAIRS → LOBBY → SECURE DOOR', 40, 262); });
  screenAt(mapT, 1.5, Y + 1.7, 14.75, 0, 3.2, 1.8);
  for (let i = 0; i < 2; i++) { sbox(-5.6 + i * 2.6, Y, 23.3, 2.2, .45, .8, MAT.sofa, { cover: true }); sbox(-5.6 + i * 2.6, Y + .45, 23.65, 2.2, .45, .12, MAT.sofa, false); }
  for (let i = 0; i < 7; i++) { const z = 15.4 + i * 1.15; sbox(9.55, Y, z, .7, 1.95, 1.05, MAT.dsteel, true); sgeo(new THREE.SphereGeometry(.14, 10, 6, 0, TAU, 0, Math.PI / 2), MAT.dark, 9.55, Y + 2.0, z); sbox(9.25, Y + 1.0, z, .1, .5, .45, MAT.dark, false); }
  sign('SWAT READY ROOM — STAY GEARED, STAY READY', 1.5, Y + 2.95, 14.78, 0, 4, .32, '#13202b', '#f2f2ee');
  sbox(-6.8, Y, 15.3, .6, 1.0, .5, MAT.dark, true); sgeo(new THREE.CylinderGeometry(.08, .08, .2, 10), MAT.white, -6.8, Y + 1.1, 15.3);
  // ---- tactical armory: rifle racks, shields, ammo ----
  sbox(15, Y, 23.6, 9.4, 2.1, .25, MAT.pegboard, true);
  for (let i = 0; i < 9; i++) { const gm = gunModel(i % 3 ? 'm4' : 'hk416').group; gm.position.set(11 + i * 1.0, Y + 1.15, 23.38); gm.rotation.set(Math.PI / 2, Math.PI / 2, 0); scene.add(gm); }
  for (let i = 0; i < 4; i++) { sgeo(rbox(.6, 1.2, .07, .03), MAT.black, 19.3, Y + .65, 16 + i * .8, .1, Math.PI / 2, 0); sgeo(new THREE.BoxGeometry(.04, .12, .3), MAT.glass, 19.25, Y + 1.0, 16 + i * .8, 0, Math.PI / 2, 0); }
  for (let i = 0; i < 6; i++) sbox(11.5 + (i % 3) * .9, Y + Math.floor(i / 3) * .4, 16, .8, .38, .5, MAT.green, i < 3 ? { cover: true } : false);
  sbox(14.5, Y, 19.5, 3, .9, 1, MAT.steel, { cover: true }); sbox(14.5, Y + .9, 19.5, 3.1, .05, 1.1, MAT.dark, false);
  // ---- command & comms ----
  sbox(26, Y, 22.6, 10, .78, 1.1, MAT.dsteel, { cover: true }); for (let i = 0; i < 4; i++) monitorAt(22.5 + i * 2.2, Y + .78, 22.5, Math.PI);
  for (const x of [24, 28]) chairAt(x, Y, 21.3, 0);
  const cityT = ctex(512, 256, (x, w, h) => { x.fillStyle = '#0d1a24'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2c4456'; x.lineWidth = 6; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(20 + i * 64, 0); x.lineTo(20 + i * 64, h); x.stroke(); x.beginPath(); x.moveTo(0, 16 + i * 32); x.lineTo(w, 16 + i * 32); x.stroke(); } x.fillStyle = '#5ad1ff'; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(rand(20, w - 20), rand(20, h - 20), 4, 0, TAU); x.fill(); } x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(w / 2 - 12, h / 2, 7, 0, TAU); x.fill(); });
  screenAt(cityT, 26, Y + 2.2, 23.75, Math.PI, 6, 1.6); sbox(31.3, Y, 16, .6, 2, 2.5, MAT.server, true);
  // ---- training room ----
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { sbox(-29 + c * 4.5, Y + .72, 17.2 + r * 2, 3.2, .05, .7, MAT.desk, false); sbox(-29 + c * 4.5, Y, 17.2 + r * 2, 3, .72, .1, MAT.dark, false); chairAt(-29.8 + c * 4.5, Y, 17.9 + r * 2, Math.PI); chairAt(-28.2 + c * 4.5, Y, 17.9 + r * 2, Math.PI); }
  sbox(-26, Y + .9, 14.75, 4, 2.2, .04, MAT.white, false); placeProp('projector', -30.6, Y, 15.5, 0);
  // ---- locker room ----
  for (let i = 0; i < 8; i++) { sbox(-19.6, Y, 15.4 + i * 1.0, .55, 1.95, .95, MAT.steel, true); sbox(-10.45, Y, 15.4 + i * 1.0, .55, 1.95, .95, MAT.blue, true); }
  sbox(-15, Y, 19.5, 3.2, .45, .45, MAT.wood, false);
}

// ================= compound (outside lab) =================
const WIRES = []; // [x0,y0,z0,x1,y1,z1] thin wire segments, drawn as one LineSegments
function wireSpan(a, b, sag) { const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y = t => lerp(a[1], b[1], t) - sag * 4 * t * (1 - t); WIRES.push(lerp(a[0], b[0], t0), y(t0), lerp(a[2], b[2], t0), lerp(a[0], b[0], t1), y(t1), lerp(a[2], b[2], t1)); } }
function warnSignTex(t1, t2, col) { return ctex(256, 160, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = col || '#c0302a'; x.fillRect(0, 0, w, 52); x.fillStyle = '#fff'; x.font = '700 36px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText(t1, w / 2, 40); x.fillStyle = '#16202a'; x.font = '600 22px "Barlow Condensed", Arial'; t2.forEach((l, i) => x.fillText(l, w / 2, 86 + i * 28, w - 16)); x.strokeStyle = '#16202a'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); }); }
function buildCompound() {
  sbox(0, -.12, 30.5, 74, .1, 13, MAT.lot, false, 6); // parking lot
  sbox(0, -.12, 0, 74, .08, 74, MAT.concrete, false, 6);
  MAPR.unshift([-37, -37, 37, 37, '#3a3f45'], [-37, 24, 37, 37, '#474c52']);
  // ---- high-security perimeter: chain link, outriggers, three strands of barbed wire, warning signs ----
  const warn = new THREE.MeshStandardMaterial({ map: warnSignTex('RESTRICTED AREA', ['NO TRESPASSING', 'Use of deadly force authorized']), roughness: .5 });
  const fence = (x0, z0, x1, z1, out) => { const h = z0 === z1; const len = h ? Math.abs(x1 - x0) : Math.abs(z1 - z0); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    sbox(cx, 0, cz, h ? len : .05, 2.6, h ? .05 : len, MAT.fence, { noRay: true }, 2.4);
    sbox(cx, 2.55, cz, h ? len : .06, .06, h ? .06 : len, MAT.galv, false); sbox(cx, .05, cz, h ? len : .05, .05, h ? .05 : len, MAT.galv, false);
    const ox = h ? 0 : out * .45, oz = h ? out * .45 : 0;
    for (let t = 0; t <= len + .01; t += 3) { const px = h ? Math.min(x0, x1) + t : cx, pz = h ? cz : Math.min(z0, z1) + t;
      sgeo(new THREE.CylinderGeometry(.045, .045, 2.7, 8), MAT.galv, px, 1.35, pz); sgeo(new THREE.CylinderGeometry(.02, .02, .65, 4), MAT.galv, px + ox * .5, 2.9, pz + oz * .5, h ? out * .78 : 0, 0, h ? 0 : -out * .78);
      if (Math.round(t) % 15 === 6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.6, .38), warn); m.position.set(px + (h ? 1.5 : out * .04), 1.5, pz + (h ? out * .04 : 1.5)); m.rotation.y = h ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(m); } }
    for (let k = 0; k < 3; k++) { const f = (k + 1) / 3; wireSpan([h ? x0 : cx + ox * f, 2.62 + f * .4, h ? cz + oz * f : z0], [h ? x1 : cx + ox * f, 2.62 + f * .4, h ? cz + oz * f : z1], 0); }
    MAPR.push(h ? [Math.min(x0, x1), cz - .3, Math.max(x0, x1), cz + .3, '#8a949c'] : [cx - .3, Math.min(z0, z1), cx + .3, Math.max(z0, z1), '#8a949c']); };
  fence(-37, 37, -7, 37, 1); fence(7, 37, 37, 37, 1); fence(-37, -37, 37, -37, -1); fence(-37, -37, -37, 37, -1); fence(37, -37, 37, 37, 1);
  // ---- vehicle checkpoint ----
  sbox(10.5, 0, 34.3, 3.2, .25, 3.2, MAT.precast, true, 2);
  sbox(10.5, .25, 34.3, 2.6, 1.05, 2.6, MAT.offwhite, true, 2); sbox(10.5, 1.3, 34.3, 2.62, 1.3, 2.62, MAT.glass, false); for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) sbox(10.5 + dx, .25, 34.3 + dz, .1, 2.4, .1, MAT.dsteel, false);
  sbox(10.5, 2.6, 34.3, 3.6, .3, 3.6, MAT.precast, false, 2); sbox(10.5, 2.9, 34.3, 3.2, .12, 3.2, MAT.galv, false); sgeo(new THREE.CylinderGeometry(.12, .12, .5, 8), MAT.galv, 11.4, 3.2, 33.6);
  sbox(10.5, .25, 34.3, 1.6, .8, .6, MAT.desk, false); monitorAt(10.3, 1.05, 34.3, Math.PI);
  sign('SECURITY CHECKPOINT', 10.5, 2.75, 36.12, 0, 3, .3, '#13202b', '#f2c230');
  const stp = new THREE.MeshStandardMaterial({ map: warnSignTex('STOP', ['ALL VEHICLES', 'Present ID to officer'], '#c0302a'), roughness: .5 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .56), stp); m.position.set(7.6, 1.9, 39.2); scene.add(m); sgeo(new THREE.CylinderGeometry(.04, .04, 2.2, 6), MAT.galv, 7.6, 1.1, 39.18); }
  // drop-arm barrier + wedge barrier plates (lowered) + bollards
  sbox(-7.6, 0, 37.1, .5, 1.1, .5, MAT.yellow, true); sbox(-3.7, .95, 37.1, 7.2, .12, .12, MAT.white, false); for (let i = 0; i < 9; i++) sbox(-6.9 + i * .8, .951, 37.1, .4, .122, .122, MAT.redwhite, false);
  sbox(0, -.07, 40.2, 12, .06, 1.6, MAT.hazard, false, 1);
  for (let x = -6; x <= 6; x += 1.5) if (Math.abs(x) > 1) sgeo(new THREE.CylinderGeometry(.14, .14, 1, 12), MAT.yellow, x, .5, 24.9);
  for (const x of [-12.6, 12.6]) for (let i = 0; i < 3; i++) sgeo(new THREE.CylinderGeometry(.15, .15, .95, 12), MAT.precast, x + (x > 0 ? 1 : -1) * i * 1.4, .47, 36.2);
  // monument sign by the gate
  sbox(-14, 0, 39.4, 7, 1.4, .8, MAT.granite, true, 2); sign('HELIX BIOCONTAINMENT INSTITUTE', -14, .85, 39.81, 0, 6.2, .55, '#3b3c3e', '#e9e6dd');
  sign('A FEDERALLY REGULATED RESEARCH FACILITY', -14, .38, 39.81, 0, 5, .22, '#3b3c3e', '#b9b4a8');
  // parking stripes & parked cars
  for (let i = 0; i < 6; i++) { const x = -34 + i * 3.2; sbox(x, -.06, 33, .12, .01, 5, MAT.white, false); }
  for (let i = 0; i < 6; i++) { const x = 18 + i * 3.2; sbox(x, -.06, 33, .12, .01, 5, MAT.white, false); }
  for (let i = 0; i < 6; i++) { sbox(-34 + i * 3.2 + 1.6, 0, 35.6, 1.8, .15, .25, MAT.precast, false); sbox(18 + i * 3.2 + 1.6, 0, 35.6, 1.8, .15, .25, MAT.precast, false); }
  streetCar(-32.4, 33.2, 0, MAT.paint[2], true); streetCar(-26, 33.2, Math.PI, MAT.paint[4], true); streetCar(-22.8, 33.2, 0, MAT.paint[1], true);
  streetCar(23, 33.2, Math.PI, MAT.paint[3], true); streetCar(29.4, 33.2, 0, MAT.paint[8], true);
  for (const x of [-12, 12]) { plant(x, 25.5); }
  // flag poles
  for (let i = 0; i < 3; i++) { sgeo(new THREE.CylinderGeometry(.05, .08, 10, 10), MAT.chrome, -20 + i * 2, 5, 35); sgeo(new THREE.SphereGeometry(.1, 8, 6), MAT.yellow, -20 + i * 2, 10.05, 35); sbox(-19.35 + i * 2, 8.4, 35, 1.3, .85, .03, [MAT.blue, MAT.red, MAT.white][i], false); }
  // back utility yard: diesel generators, transformer, chiller, dumpsters, fuel tank
  for (let i = 0; i < 2; i++) { const gx = -24 + i * 8; sbox(gx, 0, -35.4, 5, 2.2, 1.8, MAT.louver, true, 1.6); sbox(gx, 2.2, -35.4, 5.1, .1, 1.9, MAT.galv, false); sgeo(new THREE.CylinderGeometry(.18, .18, 1.6, 10), MAT.dark, gx + 1.8, 3, -35.4); }
  sbox(-8, 0, -35.5, 2.6, 2.1, 1.6, MAT.green, true); for (let i = 0; i < 6; i++) sbox(-9.1 + i * .44, .3, -34.66, .12, 1.6, .06, MAT.dark, false); sign('DANGER  HIGH VOLTAGE', -8, 1.5, -34.6, 0, 1.8, .3, '#c0302a', '#fff');
  sgeo(new THREE.CylinderGeometry(.9, .9, 4.4, 18), MAT.offwhite, 4, .9, -35.5, 0, 0, Math.PI / 2); for (const x of [2.5, 5.5]) sbox(x, 0, -35.5, .3, .6, 1.4, MAT.precast, false);
  sbox(14, 0, -35.4, 6, 2, 2, MAT.offwhite, true, 2); for (let i = 0; i < 3; i++) sgeo(new THREE.CylinderGeometry(.7, .7, .1, 16), MAT.dark, 12 + i * 2, 2.05, -35.4);
  // site lighting: poles with LED heads
  for (const [x, z] of [[-30, 36], [-15, 36], [15, 36], [30, 36], [-35, 0], [35, 0], [-35, -30], [35, -30]]) { sgeo(new THREE.CylinderGeometry(.08, .12, 9, 8), MAT.galv, x, 4.5, z); sbox(x, 8.9, z, .3, .12, .9, MAT.dark, false); sbox(x, 8.86, z, .26, .02, .8, MAT.lamp, false); }
  for (const [x, z, r] of [[-20, 24.35, 0], [20, 24.35, 0], [-32.35, 0, -Math.PI / 2], [32.35, -10, Math.PI / 2], [0, -34.35, Math.PI]]) { sgeo(new THREE.BoxGeometry(.4, .3, .25), MAT.dark, x + Math.sin(r) * .1, 3.1, z + Math.cos(r) * .1, 0, r); }
}

// ================= city =================
const ROADS = [-315, -225, -135, -45, 45, 135, 225, 315];
const BLOCKS = [-270, -180, -90, 0, 90, 180, 270];
const SAFEHOUSE = { x: -270, z: -270, door: { x: -270, z: -259.6 } };
let JAM_GROUP, ALLEY_TRUCK, POLICE_LINE;
const XNAMES = ['Ridge Rd', 'Bethel Valley Rd', 'Harbor Rd', 'Oak Ave', 'Kessler Ave', 'Tulane Ave', 'Laboratory Rd', 'Scarboro Rd'];
const ZNAMES = ['Pine St', 'Union Valley Rd', 'Fifth St', 'Main St', 'Illinois Ave', 'Jefferson Ave', 'Melton Hill Rd', 'Bear Creek Rd'];
const SNM = {};
function streetNameMat(n) { return SNM[n] || (SNM[n] = new THREE.MeshBasicMaterial({ map: ctex(256, 44, (x, w, h) => { x.fillStyle = '#0f6b3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#fff'; x.font = '600 28px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, w / 2, h / 2 + 1); }), toneMapped: false })); }
// the lab district's base unit: roads, crossings, the city-limit ring, street lights, poles and the scripted chase props.
// Its blocks are separate world units (buildBlock), each built from its own seed when it comes into render distance.
function labBase() {
  const W = 16; // road width
  // ground
  PLUMES.length = 0;
  // roads
  for (const r of ROADS) for (let i = 0; i < ROADS.length - 1; i++) {
    const a = ROADS[i] + W / 2, b = ROADS[i + 1] - W / 2, len = b - a, c = (a + b) / 2;
    const gx = new THREE.PlaneGeometry(len, W); const uv = gx.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 16);
    sgeo(gx, MAT.road, c, -.05, r, -Math.PI / 2, 0, 0); // along x at z=r
    if (Math.random() < .7) placeProp('manhole', c + rand(-len / 3, len / 3), -.062, r + rand(-3, 3), rand(0, TAU)); if (Math.random() < .5) placeProp('manhole', r + rand(-3, 3), -.062, c + rand(-len / 3, len / 3), rand(0, TAU));
    sgeo(gx, MAT.road, r, -.05, c, -Math.PI / 2, 0, Math.PI / 2); // along z at x=r
    MAPR.push([a, r - W / 2, b, r + W / 2, '#5d6166']); MAPR.push([r - W / 2, a, r + W / 2, b, '#5d6166']);
  }
  for (const x of ROADS) for (const z of ROADS) { sgeo(new THREE.PlaneGeometry(W, W), MAT.inter, x, -.05, z, -Math.PI / 2, 0, 0); MAPR.push([x - W / 2, z - W / 2, x + W / 2, z + W / 2, '#5d6166']);
    // traffic lights at inner intersections
    if (Math.abs(x) < 300 && Math.abs(z) < 300) {
      const ns = Math.random() < .5; // which direction currently has green
      for (const [sx, sz] of [[1, 1], [-1, -1]]) { const px = x + sx * 9.2, pz = z + sz * 9.2;
        sgeo(new THREE.CylinderGeometry(.13, .16, 6.4, 10), MAT.dark, px, 3.2, pz); sbox(px - sx * 3.2, 6.1, pz, 6.4, .14, .14, MAT.dark, false); sbox(px, 6.1, pz - sz * 3.2, .14, .14, 6.4, MAT.dark, false);
        for (const [hx, hz, ry, green] of [[px - sx * 4.4, pz, sz > 0 ? 0 : Math.PI, ns], [px - sx * 6.2, pz, sz > 0 ? 0 : Math.PI, ns], [px, pz - sz * 4.4, sx > 0 ? Math.PI / 2 : -Math.PI / 2, !ns]]) {
          sbox(hx, 5.0, hz, .36, 1.05, .36, MAT.yellow, false); const nx = Math.sin(ry) * .19, nz = Math.cos(ry) * .19;
          [[MAT.redglow, !green, 5.85], [MAT.amber, false, 5.52], [MAT.greenLed, green, 5.19]].forEach(([m, on, y]) => sgeo(new THREE.CylinderGeometry(.11, .11, .04, 12), on && !((VIDEO.crowd || 0) > 0) ? m : MAT.black, hx + nx, y, hz + nz, Math.PI / 2, ry, 0)); /* with crowds on, the crowd system lights these and cycles them */
        }
        sbox(px - sx * .3, 2.9, pz, .5, .05, .1, MAT.dark, false);
      }
      const nm = (r, xr) => (xr ? XNAMES : ZNAMES)[ROADS.indexOf(r)];
      const bladeX = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .22), streetNameMat(nm(z, true))), bladeZ = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .22), streetNameMat(nm(x, false)));
      bladeX.position.set(x + 9.2 - .65, 3.4, z + 9.25); scene.add(bladeX); bladeZ.position.set(x + 9.25, 3.65, z + 9.2 - .65); bladeZ.rotation.y = Math.PI / 2; scene.add(bladeZ);
      const bx2 = bladeX.clone(); bx2.rotation.y = Math.PI; bx2.position.z -= .01; scene.add(bx2); const bz2 = bladeZ.clone(); bz2.rotation.y = -Math.PI / 2; bz2.position.x -= .01; scene.add(bz2);
    }
  }
  // stubs + barricades at outer edge
  for (const r of ROADS) for (const s of [-1, 1]) {
    const len = s > 0 ? 69 : 50, c = s * (315 + W / 2 + len / 2); const gx = new THREE.PlaneGeometry(len, W); // east/north stubs run to the district border (x/z 392)
    sgeo(gx, MAT.road, c, -.05, r, -Math.PI / 2, 0, 0); sgeo(gx, MAT.road, r, -.05, c, -Math.PI / 2, 0, Math.PI / 2);
    if (s > 0) continue; // east and north edges open onto the Market and Civic districts
    for (const horiz of [true, false]) {
      const bx = horiz ? s * 332 : r, bz = horiz ? r : s * 332;
      for (let k = -3; k <= 3; k++) { const ox = horiz ? 0 : k * 2.3, oz = horiz ? k * 2.3 : 0;
        if (placeProp(k % 2 ? 'barrier2' : 'barrier', bx + ox, 0, bz + oz, horiz ? Math.PI / 2 : 0)) solid(bx + ox - (horiz ? .3 : 1.1), 0, bz + oz - (horiz ? 1.1 : .3), bx + ox + (horiz ? .3 : 1.1), .95, bz + oz + (horiz ? 1.1 : .3), { barricade: true });
        else sbox(bx + ox, 0, bz + oz, horiz ? .6 : 2.2, .95, horiz ? 2.2 : .6, MAT.jersey, { barricade: true }); }
      for (let k = -1; k <= 1; k++) { const ox = horiz ? -s * 3 : k * 4, oz = horiz ? k * 4 : -s * 3; sbox(bx + ox, .7, bz + oz, horiz ? .1 : 2.6, .3, horiz ? 2.6 : .1, MAT.hazard, false, 1); sbox(bx + ox, 0, bz + oz, .1, .7, .1, MAT.white, false); }
      streetCar(bx + (horiz ? s * 9 : 4), bz + (horiz ? 4 : s * 9), horiz ? Math.PI / 2 : 0, MAT.navy, true);
      sbox(bx + (horiz ? s * 9 : 4), 1.52, bz + (horiz ? 4 : s * 9), horiz ? .3 : 1.2, .15, horiz ? 1.2 : .3, Math.random() < .5 ? MAT.redglow : MAT.blueglow, false);
      MAPR.push([bx - (horiz ? 1 : 8), bz - (horiz ? 8 : 1), bx + (horiz ? 1 : 8), bz + (horiz ? 8 : 1), '#e0b22e']);
    }
  }
  // outer ring of buildings (city limit)
  const ring = (x0, z0, x1, z1) => { const h = rand(14, 40), fm = pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]); sbox((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.abs(x1 - x0), h, Math.abs(z1 - z0), fm, true, 8); if (typeof registerBuilding === 'function') registerBuilding(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h, fm, false); /* a door on its street side, or renovation hoarding */ MAPR.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), '#2c3036']); };
  for (const s of [-1, 1]) for (let i = 0; i < ROADS.length + 1; i++) {
    const a = i === 0 ? -380 : ROADS[i - 1] + W / 2 + 1, b = i === ROADS.length ? 380 : ROADS[i] - W / 2 - 1; if (b - a < 4) continue;
    ring(a, s * 327, b, s * 385); ring(s * 327, a, s * 385, b);
  }
  // sidewalk details along roads: street lights and trees
  for (const r of ROADS) for (let t = -300; t <= 300; t += 30) {
    if (ROADS.some(q => Math.abs(q - t) < 12)) continue;
    for (const s of [-1, 1]) {
      if (Math.abs(r) === 45 && Math.abs(t) < 37) continue; // lab frontage handled separately
      const px = t, pz = r + s * 10.2; // along x-road
      const qx = r + s * 10.2, qz = t; // along z-road
      if (((t / 30) | 0) % 2 === 0) { streetLight(px, pz, s); streetLight(qx, qz, s, true); }
      else { tree(px + 6, pz); tree(qx, qz + 6); }
    }
  }
  // wooden utility poles with sagging lines along every road (one side)
  for (const r of ROADS) for (const alongX of [true, false]) {
    let prev = null;
    for (let t = -305; t <= 305; t += 34) {
      if (ROADS.some(q => Math.abs(q - t) < 13)) { prev = null; continue; }
      const px = alongX ? t + 15 : r - 8.6, pz = alongX ? r - 8.6 : t + 15;
      if (Math.abs(px) < 40 && Math.abs(pz) < 40) { prev = null; continue; }
      utilityPole(px, pz, alongX);
      const tops = [-.9, 0, .9].map(o => [px + (alongX ? 0 : o), 9.55, pz + (alongX ? o : 0)]);
      if (prev) for (let k = 0; k < 3; k++) wireSpan(prev[k], tops[k], .55);
      prev = tops;
    }
  }
  // jam (hidden until chase): gridlocked cars on z=-225 from x=146..320
  flushBatches(scene);
  const jamSolids = [];
  for (let x = 153; x < 322; x += 6.2) for (const lane of [-6, -2, 2, 6]) {
    if (Math.random() < .08) continue; const jx = x + rand(-.6, .6), jz = -225 + lane + rand(-.3, .3), h = lane < 0 ? Math.PI / 2 : -Math.PI / 2;
    if ((lane === -2 || lane === -6) && jx > 160 && jx < 180) continue; if (lane === 6 && jx > 151 && jx < 167) continue; /* the bus and the box truck sit there */
    streetCar(jx, jz, h + rand(-.1, .1), pick(MAT.paint), false);
    jamSolids.push(solid(jx - 2.4, 0, jz - 1.1, jx + 2.4, 1.5, jz + 1.1, { off: true, car: true, cover: true }));
  }
  // a bus and a box truck in the jam
  sbox(170, .35, -229, 12, 2.85, 2.6, MAT.yellow, false); sbox(170, 1.55, -229, 11.4, .9, 2.64, MAT.dark, false); for (const wx of [165.6, 174.4]) for (const wz of [-230.1, -227.9]) sgeo(new THREE.CylinderGeometry(.5, .5, .3, 14), MAT.rubber, wx, .5, wz, Math.PI / 2); jamSolids.push(solid(164, 0, -230.3, 176, 3.2, -227.7, { off: true }));
  sbox(160, 0, -219, 8, 3.4, 2.5, MAT.white, false); jamSolids.push(solid(156, 0, -220.3, 164, 3.4, -217.7, { off: true }));
  // intersection + the sidewalk blocked on north side
  const pile = []; for (let i = 0, tries = 0; i < 8 && tries < 200; tries++) { const jx = 225 + rand(-8, 8), jz = -225 + rand(-8, 8); if (pile.some(([px, pz]) => Math.hypot(px - jx, pz - jz) < 5)) continue; /* no two wrecks inside each other */ pile.push([jx, jz]); i++; streetCar(jx, jz, rand(0, TAU), pick(MAT.paint), false); jamSolids.push(solid(jx - 2, 0, jz - 2, jx + 2, 1.5, jz + 2, { off: true })); }
  for (let x = 147; x < 222; x += 5) { sbox(x, 0, -215.4, .3, 1, .3, MAT.yellow, false); jamSolids.push(solid(x - .3, 0, -216, x + .3, 1, -214.8, { off: true })); }
  JAM_GROUP = new THREE.Group(); scene.add(JAM_GROUP);
  for (const e of BATCH.values()) JAM_GROUP.add(batchMesh(e));
  BATCH.clear(); JAM_GROUP.visible = false; JAM_GROUP.userData.solids = jamSolids;
  // the box truck that seals the alley/sidewalk once the SUVs pass
  ALLEY_TRUCK = new THREE.Group();
  const tb = new THREE.Mesh(rbox(2.6, 3.1, 8.6, .06), MAT.white); tb.position.set(0, 2.15, -.4); ALLEY_TRUCK.add(tb);
  const tc = new THREE.Mesh(rbox(2.45, 2.2, 2.3, .15), MAT.red); tc.position.set(0, 1.6, 5.1); ALLEY_TRUCK.add(tc);
  const tw = new THREE.Mesh(rbox(2.3, .8, .05, .02), KM.tint); tw.position.set(0, 2.1, 6.27); ALLEY_TRUCK.add(tw);
  const tf = new THREE.Mesh(new THREE.BoxGeometry(2.4, .4, 9.6), MAT.dark); tf.position.set(0, .7, .2); ALLEY_TRUCK.add(tf);
  for (const wz of [-3, -1.9, 4.8]) for (const wx of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .35, 16), MAT.rubber); w.rotation.z = Math.PI / 2; w.position.set(wx, .5, wz); ALLEY_TRUCK.add(w); }
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(4, .7), new THREE.MeshStandardMaterial({ map: signTex('METRO MOVING CO.', '#ffffff', '#c0302a', 512, 90), roughness: .6 })); tl.position.set(-1.31, 2.4, -.4); tl.rotation.y = -Math.PI / 2; ALLEY_TRUCK.add(tl);
  ALLEY_TRUCK.position.set(171, 0, -236); ALLEY_TRUCK.rotation.y = Math.PI / 2; ALLEY_TRUCK.visible = false; scene.add(ALLEY_TRUCK);
  ALLEY_TRUCK.userData.solid = solid(165, 0, -238, 177.5, 3.4, -233.8, { off: true });
  ALLEY_TRUCK.userData.solid2 = solid(176.5, 0, -246, 184, 3.4, -238, { off: true });
}
function streetLight(x, z, s, alongZ) {
  if (placeProp('lamp', x, 0, z, alongZ ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : (s > 0 ? Math.PI : 0))) { breakable('lamp', x, z, .16, 5); return; }
  sbox(x, 0, z, .16, 7, .16, MAT.dark, false);
  if (alongZ) sbox(x - s * 1.2, 6.9, z, 2.4, .12, .12, MAT.dark, false); else sbox(x, 6.9, z - s * 1.2, .12, .12, 2.4, MAT.dark, false);
  sbox(alongZ ? x - s * 2.2 : x, 6.75, alongZ ? z : z - s * 2.2, .5, .15, .5, MAT.lamp, false);
}
function tree(x, z) {
  if (placeProp('treeM', x, 0, z, rand(0, TAU), rand(1.05, 1.45))) { solid(x - .25, 0, z - .25, x + .25, 3, z + .25); return; } /* the photo-real tree everywhere; far ones are drawn as impostors (districts.js) */
  const s = rand(.85, 1.2); sgeo(new THREE.CylinderGeometry(.1 * s, .2 * s, 3 * s, 7), MAT.trunk, x, 1.5 * s, z);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + rand(0, 1), r = i ? .8 * s : 0; sgeo(new THREE.IcosahedronGeometry((i ? 1.1 : 1.45) * s, 1), (i + Math.round(x)) % 2 ? MAT.leaf : MAT.leaf2, x + Math.cos(a) * r, (3.6 + (i ? rand(-.4, .5) : .4)) * s, z + Math.sin(a) * r, rand(0, 3), rand(0, 3), 0, 1, rand(.8, 1), 1); }
}

const SHOPS = ['PHARMACY', 'DELI & GROCERY', 'LAUNDROMAT', 'HARDWARE', 'DINER', 'FIRST CITY BANK', 'USED BOOKS', 'PIZZA', 'COFFEE', 'DRY CLEANERS', 'LIQUOR', 'BARBER', 'PAWN', 'THRIFT STORE', 'TAQUERIA', 'INSURANCE'];
let SHOPMATS = null;
function shopMats() { return SHOPMATS || (SHOPMATS = SHOPS.map((n, i) => new THREE.MeshStandardMaterial({ map: signTex(n, ['#1d2b3a', '#7a1f24', '#f2efe6', '#2e5d3b', '#13202b', '#c9a227'][i % 6], i % 6 === 2 || i % 6 === 5 ? '#16202a' : '#f6f1e4', 512, 96), roughness: .5 }))); }
function building(x0, z0, x1, z1, h, mat) {
  const w = x1 - x0, d = z1 - z0; if (w < 3 || d < 3) return;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, glass = mat === MAT.f5 || mat === MAT.f3 || !!(mat.userData && mat.userData.glass), tall = h > 42;
  if (typeof libBuilding === 'function' && libBuilding(x0, z0, x1, z1, h, mat, glass)) return; // real building models (js/citylib.js)
  const store = !glass && h < 70 && Math.random() < .8;
  solid(x0, 0, z0, x1, h, z1);
  let b0 = 0;
  if (store) { sbox(cx, 0, cz, w, 4.2, d, pick(MAT.store), false, 4.2); sbox(cx, 4.2, cz, w + .35, .35, d + .35, MAT.precast, false, 2); b0 = 4.55; }
  else if (glass) { sbox(cx, 0, cz, w + .2, 5, d + .2, MAT.granite, false, 3); b0 = 5; }
  let tw = w, td = d;
  if (tall) {
    const hs = Math.round(h * .6); sbox(cx, b0, cz, w, hs - b0, d, mat, false, 8); sbox(cx, hs, cz, w + .5, .6, d + .5, MAT.precast, false, 2);
    tw = Math.max(5, w - 7); td = Math.max(5, d - 7); sbox(cx, hs + .6, cz, tw, h - hs - .6, td, mat, false, 8);
    sbox(cx, hs + .6, cz, tw + .1, 1, td + .1, MAT.roof, false, 4);
  } else sbox(cx, b0, cz, w, h - b0, d, mat, false, 8);
  // cornice, parapet coping, roof deck
  sbox(cx, h - .2, cz, tw + .5, .55, td + .5, glass ? MAT.galv : MAT.precast, false, 2);
  sbox(cx, h + .3, cz, tw - .3, .12, td - .3, Math.random() < .5 ? MAT.roof : MAT.roof2, false, 6);
  for (const [sx, sz, ww, dd] of [[0, td / 2, tw, .25], [0, -td / 2, tw, .25], [tw / 2, 0, .25, td], [-tw / 2, 0, .25, td]]) sbox(cx + sx, h + .3, cz + sz, ww, .8, dd, MAT.precast, false, 2);
  // rooftop: elevator overrun, condensers, water tank, antenna
  const rx = () => cx + rand(-tw / 3, tw / 3), rz = () => cz + rand(-td / 3, td / 3), top = h + .42;
  if (h > 18) sbox(rx(), top, rz(), rand(3, 5), rand(2.5, 3.5), rand(3, 4.5), MAT.precast, false, 2);
  for (let i = 0; i < 1 + (Math.random() * 3 | 0); i++) { const ux = rx(), uz = rz(); if (placeProp('aircon', ux, top, uz, rand(0, TAU), 1.2)) continue; sbox(ux, top, uz, 2.2, 1.3, 1.6, MAT.offwhite, false, 2); sgeo(new THREE.CylinderGeometry(.55, .55, .08, 14), MAT.dark, ux, top + 1.34, uz); }
  if (!glass && h < 45 && Math.random() < .4) { const tx = rx(), tz = rz(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sgeo(new THREE.CylinderGeometry(.08, .08, 3, 6), MAT.dark, tx + a * 1.1, top + 1.5, tz + b * 1.1); sgeo(new THREE.CylinderGeometry(1.6, 1.6, 3, 14), MAT.wood, tx, top + 4.5, tz); sgeo(new THREE.ConeGeometry(1.75, 1.2, 14), MAT.dark, tx, top + 6.6, tz); }
  if (tall && Math.random() < .6) { const ax = cx, az = cz; sgeo(new THREE.CylinderGeometry(.12, .25, 12, 6), MAT.galv, ax, top + 6, az); sgeo(new THREE.SphereGeometry(.25, 8, 6), MAT.redglow, ax, top + 12.1, az); }
  // storefront signs & awnings on the street faces
  if (store) {
    const faces = [[cx, z1, 0, w], [cx, z0, Math.PI, w], [x1, cz, Math.PI / 2, d], [x0, cz, -Math.PI / 2, d]];
    for (const [fx, fz, r, len] of faces) {
      if (Math.random() < .35) continue; const n = Math.max(1, Math.floor(len / 14));
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * (len / n), ox = Math.cos(r) * off, oz = -Math.sin(r) * off, nx = Math.sin(r), nz = Math.cos(r);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(7, len / n - 1), .9), pick(shopMats())); m.position.set(fx + ox + nx * .05, 3.65, fz + oz + nz * .05); m.rotation.y = r; scene.add(m);
        if (Math.random() < .6) { const aw = Math.min(6, len / n - 2); sgeo(new THREE.BoxGeometry(aw, .06, 1.3), pick([MAT.red, MAT.green, MAT.navy, MAT.blue]), fx + ox + nx * .65, 3.0, fz + oz + nz * .65, -.32, r, 0); }
      }
    }
  }
  // fire escape on older brick walk-ups
  if (mat === MAT.f2 && h < 36 && h > 12 && w > 10) {
    const fx = cx + rand(-w / 4, w / 4);
    for (let y = 7.5; y < h - 2; y += 3.4) { sbox(fx, y, z1 + .65, 4, .08, 1.3, MAT.dark, false); sbox(fx, y + .9, z1 + 1.28, 4, .05, .05, MAT.dark, false); for (const e of [-2, 2]) sbox(fx + e, y, z1 + 1.28, .05, .95, .05, MAT.dark, false); sgeo(new THREE.BoxGeometry(.7, .05, 3.6), MAT.dark, fx + .9, y + 1.7, z1 + .65, -.9, Math.PI / 2, 0); }
  }
  MAPR.push([x0, z0, x1, z1, '#2c3036']);
  if (typeof registerBuilding === 'function') registerBuilding(x0, z0, x1, z1, h, mat, glass);
}
// ---------- street furniture ----------
function hydrant(x, z) { if (placeProp('hydrant', x, 0, z, rand(0, TAU))) { breakable('hydrant', x, z, .2, .8); return; } sgeo(new THREE.CylinderGeometry(.13, .15, .6, 10), MAT.yellow, x, .3, z); sgeo(new THREE.SphereGeometry(.14, 10, 6, 0, TAU, 0, Math.PI / 2), MAT.yellow, x, .6, z); sgeo(new THREE.CylinderGeometry(.05, .05, .36, 6), MAT.yellow, x, .42, z, 0, 0, Math.PI / 2); }
function trashCan(x, z) { if (placeProp('trash', x, 0, z, rand(0, TAU))) { breakable('trash', x, z, .32, 1); return; } sgeo(new THREE.CylinderGeometry(.3, .27, .95, 12), MAT.dark, x, .475, z); sgeo(new THREE.CylinderGeometry(.33, .33, .08, 12), MAT.black, x, .98, z); }
function streetBench(x, z, r) { if (placeProp('bench', x, 0, z, r + Math.PI)) { breakable('bench', x, z, .55, .9); return; } sgeo(new THREE.BoxGeometry(1.8, .06, .45), MAT.wood, x, .45, z, 0, r); sgeo(new THREE.BoxGeometry(1.8, .4, .05), MAT.wood, x - Math.sin(r) * .22, .72, z - Math.cos(r) * .22, -.15, r); for (const e of [-.75, .75]) sgeo(new THREE.BoxGeometry(.06, .45, .45), MAT.dark, x + Math.cos(r) * e, .225, z - Math.sin(r) * e, 0, r); }
function busShelter(x, z, r) {
  const c = Math.cos(r), sn = Math.sin(r), at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  for (const lx of [-1.8, 1.8]) for (const lz of [-.7]) { const [px, pz] = at(lx, lz); sgeo(new THREE.CylinderGeometry(.04, .04, 2.5, 6), MAT.galv, px, 1.25, pz); solid(px - .06, 0, pz - .06, px + .06, 2.5, pz + .06); }
  { const [gx, gz] = at(0, -.75), ax = Math.abs(c) > .5; solid(gx - (ax ? 1.8 : .05), 0, gz - (ax ? .05 : 1.8), gx + (ax ? 1.8 : .05), 2.3, gz + (ax ? .05 : 1.8), { glass: true }); } /* the back glass panel */
  const [bx, bz] = at(0, -.75); sgeo(new THREE.BoxGeometry(3.6, 2.2, .04), MAT.glass, bx, 1.2, bz, 0, r); const [rx, rz] = at(0, -.1); sgeo(new THREE.BoxGeometry(3.9, .08, 1.5), MAT.galv, rx, 2.5, rz, 0, r);
  const [sx, sz] = at(0, -.45); streetBench(sx, sz, r); const [ax, az] = at(2.1, -.75); sgeo(new THREE.BoxGeometry(1.1, 1.9, .1), MAT.blue, ax, 1.25, az, 0, r);
}
function utilityPole(x, z, alongX) {
  sgeo(new THREE.CylinderGeometry(.13, .17, 10, 8), MAT.trunk, x, 5, z); solid(x - .17, 0, z - .17, x + .17, 10, z + .17);
  sgeo(new THREE.BoxGeometry(alongX ? .12 : 2.2, .12, alongX ? 2.2 : .12), MAT.trunk, x, 9.3, z);
  for (const o of [-.9, 0, .9]) sgeo(new THREE.CylinderGeometry(.05, .05, .2, 6), MAT.white, x + (alongX ? 0 : o), 9.45, z + (alongX ? o : 0));
  if (Math.random() < .35) sgeo(new THREE.CylinderGeometry(.3, .3, .9, 10), MAT.offwhite, x + (alongX ? 0 : .3), 8.2, z + (alongX ? .3 : 0));
}
function streetFurniture(bx, bz) {
  const e = 37, sides = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [sx, sz] of sides) {
    const along = (t, off) => sx ? [bx + sx * (e - off), bz + t] : [bx + t, bz + sz * (e - off)], r = sx ? (sx > 0 ? Math.PI / 2 : -Math.PI / 2) : (sz > 0 ? 0 : Math.PI);
    if (Math.random() < .6) hydrant(...along(rand(-20, 20), .9));
    trashCan(...along(rand(-28, 28), .8));
    if (Math.random() < .5) { const [x, z] = along(rand(-26, 26), 1.0); placeProp(Math.random() < .5 ? 'ubox1' : 'ubox2', x, 0, z, r + Math.PI); solid(x - .45, 0, z - .45, x + .45, 1.3, z + .45, { cover: true }); }
    if (Math.random() < .45) { const [x, z] = along(rand(-20, 20), 2.6); streetBench(x, z, r); }
    { const hr = (q => q - Math.floor(q))(Math.sin(bx * 12.9898 + bz * 78.233 + sx * 3.1 + sz * 7.7) * 43758.5453); if (hr < .35) { const [x, z] = along(-24 + hr * 137 % 48, 1.3); const k = hr < .175 ? 'scooter' : 'bicycle'; if (placeProp(k, x, 0, z, r + Math.PI / 2 + (hr - .17))) breakable(k, x, z, .4, 1.1); } } /* parked two-wheelers (own hash: doesn't disturb the block's random sequence) */
    if (Math.random() < .3) { const [x, z] = along(rand(-15, 15), 2.4); busShelter(x, z, r); }
    if (Math.random() < .4) for (let i = 0; i < 4; i++) { const [x, z] = along(-12 + i * 7, .7); sgeo(new THREE.CylinderGeometry(.04, .04, 1.2, 6), MAT.dsteel, x, .6, z); solid(x - .08, 0, z - .08, x + .08, 1.3, z + .08); sgeo(new THREE.BoxGeometry(.18, .28, .12), MAT.dark, x, 1.3, z, 0, r); }
  }
}
function buildBlock(bx, bz) {
  const i0x = bx - 37, i1x = bx + 37, i0z = bz - 37, i1z = bz + 37;
  if (bx === 0 && bz === 0) return; // lab compound
  sbox(bx, -.12, bz, 74, .14, 74, MAT.sidewalk, false, 4);
  MAPR.push([i0x, i0z, i1x, i1z, '#7d7a72']);
  for (const [a0, b0, a1, b1] of [[i0x, i0z, i1x, i0z + .3], [i0x, i1z - .3, i1x, i1z], [i0x, i0z, i0x + .3, i1z], [i1x - .3, i0z, i1x, i1z]]) sbox((a0 + a1) / 2, -.12, (b0 + b1) / 2, a1 - a0, .16, b1 - b0, MAT.curb, false, 2);
  if (!(bx === SAFEHOUSE.x && bz === SAFEHOUSE.z)) streetFurniture(bx, bz);
  if (bx === 90 && bz === 0) { powerPlant(bx, bz); return; }
  if (bx === 90 && bz === -90) { reactorBlock(bx, bz); return; }
  if (bx === -90 && bz === 0) { substationBlock(bx, bz); return; }
  const down = Math.exp(-((bx - 180) ** 2 + (bz - 90) ** 2) / (2 * 140 * 140));
  const hgt = () => rand(10, 26) + down * rand(30, 85);
  const fac = () => down > .5 && Math.random() < .6 ? pick([MAT.f3, MAT.f5]) : pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6, MAT.f3]);
  const m = 4; // sidewalk inset
  const x0 = i0x + m, x1 = i1x - m, z0 = i0z + m, z1 = i1z - m;
  if (bx === SAFEHOUSE.x && bz === SAFEHOUSE.z) { buildSafehouse(); return; }
  if (bx === 180 && bz === -270) { // alley block: gap at x 176..184
    building(x0, z0, 176, z1, hgt(), fac()); building(184, z0, x1, z1, hgt(), fac());
    sbox(180, -.11, bz, 8, .02, 74, MAT.asphalt, false, 4); MAPR.push([176, i0z, 184, i1z, '#5d6166']);
    for (let z = -300; z < -245; z += 9) sbox(176.8, 0, z, 1.2, 1.2, 1.6, MAT.green, false); // dumpsters (decor)
    return;
  }
  if (bx === -90 && bz === 90 || bx === 90 && bz === -180) { // parks
    sbox(bx, -.1, bz, 66, .14, 66, MAT.grass, false, 6);
    for (let i = 0; i < 22; i++) tree(bx + rand(-30, 30), bz + rand(-30, 30));
    sgeo(new THREE.CylinderGeometry(4, 4.4, .7, 20), MAT.concrete, bx, .35, bz); sgeo(new THREE.CylinderGeometry(3.6, 3.6, .1, 20), MAT.blue, bx, .72, bz); solid(bx - 4, 0, bz - 4, bx + 4, .7, bz + 4);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; sbox(bx + Math.cos(a) * 9, 0, bz + Math.sin(a) * 9, 2, .45, .6, MAT.wood, false, 0, -a); }
    return;
  }
  const t = Math.random();
  if (t < .3) { building(x0, z0, x1, z1, hgt(), fac()); }
  else if (t < .6) { const s = rand(.4, .6); const xm = x0 + (x1 - x0) * s; building(x0, z0, xm - 2, z1, hgt(), fac()); building(xm + 2, z0, x1, z1, hgt(), fac()); }
  else if (t < .85) { const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; building(x0, z0, xm - 1.5, zm - 1.5, hgt(), fac()); building(xm + 1.5, z0, x1, zm - 1.5, hgt(), fac()); building(x0, zm + 1.5, xm - 1.5, z1, hgt(), fac()); building(xm + 1.5, zm + 1.5, x1, z1, hgt(), fac()); }
  else { // surface parking lot + a low building
    sbox(bx, -.1, bz + 14, 66, .14, 38, MAT.lot, false, 6); building(x0, z0, x1, z0 + 26, rand(8, 14), fac());
    for (let i = 0; i < 9; i++) if (Math.random() < .65) streetCar(x0 + 4 + i * 6.5, bz + 10, 0, pick(MAT.paint), true);
  }
  // occasional parked cars at the curb
  for (let i = 0; i < 3; i++) if (Math.random() < .5) { const along = rand(-28, 28); streetCar(bx + along, i0z - 1.4, Math.PI / 2, pick(MAT.paint), true); }
}

// ================= industrial campus around the institute =================
const PLUMES = [];
function hyperboloid(R0, Rw, Rt, Ht, yw) { const c = yw / Math.sqrt((R0 / Rw) ** 2 - 1); const pts = []; for (let i = 0; i <= 24; i++) { const y = i / 24 * Ht; pts.push([Rw * Math.sqrt(1 + ((y - yw) / c) ** 2), y]); } return pts; }
/* a steel door that is locked for good: you can try it — it rattles in its frame and won't budge */
const LOCKED_LINES = ["It's locked.", "Locked tight. It won't budge.", "Bolted from the inside.", "It rattles in the frame, but it's not opening.", "Not a chance. It's solid steel."];
function lockedDoor(x, z, ry, w, h) {
  w = w || 2.2; h = h || 2.6; const c = Math.cos(ry), s_ = Math.sin(ry), W = (lx, lz) => [x + lx * c + lz * s_, z - lx * s_ + lz * c];
  sgeo(new THREE.BoxGeometry(w + .5, h + .3, .3), MAT.precast, x, (h + .3) / 2, z, 0, ry, 0); /* frame */
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const steel = MAT.dsteel || MAT.dark; for (const e of [-1, 1]) { const leaf = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - .03, h, .07), steel); leaf.position.set(e * w / 4, h / 2, .16); g.add(leaf);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - .3, .07, .07), MAT.steel || steel); bar.position.set(e * w / 4, 1.05, .23); g.add(bar); }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .32), new THREE.MeshBasicMaterial({ map: signTexCached('RESTRICTED', '#c0302a', '#ffffff') })); plate.position.set(0, h - .45, .205); g.add(plate);
  const D = { g, t: 0, n: 0 }; const [ix, iz] = W(0, 1);
  addInteract(ix, 1.3, iz, '', () => { D.t = .55; D.n++; AU.tone(140, .07, 'square', .12); AU.tone(95, .1, 'square', .1, .09); AU.tone(160, .06, 'square', .08, .2); if (typeof sfx === 'function') sfx('metal_hit', x, z, .7, 25); if (typeof handAct === 'function') handAct('push'); toast(LOCKED_LINES[(D.n - 1) % LOCKED_LINES.length], 2); LOCKED.push(D); }, { r: 2.2, dyn: () => 'Try the door' });
}
const LOCKED = [];
function lockedTick(dt) { for (let i = LOCKED.length - 1; i >= 0; i--) { const D = LOCKED[i]; D.t -= dt; const k = Math.max(0, D.t); D.g.children.forEach((o, j) => { if (o.geometry && o.geometry.type === 'BoxGeometry') o.position.z = (j < 2 ? .16 : .23) + Math.sin(D.t * 70 + j) * .012 * k / .55; }); D.g.position.y = Math.sin(D.t * 55) * .004 * k; if (D.t <= 0) LOCKED.splice(i, 1); } }
function signTexCached(t, bg, fg) { signTexCached.c = signTexCached.c || {}; return signTexCached.c[t] || (signTexCached.c[t] = signTex(t, bg, fg, 256, 92)); }
function powerPlant(bx, bz) {
  sbox(bx, -.1, bz, 70, .14, 70, MAT.concrete, false, 6);
  const tx = bx + 8, tz = bz + 6, prof = hyperboloid(21, 12.5, 13.8, 58, 42);
  MAT.tower = MAT.tower || lam(0xb3aea2, { side: THREE.DoubleSide, roughness: .95 }); sgeo(lathe(prof, 48), MAT.tower, tx, 0, tz);
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; sgeo(new THREE.BoxGeometry(.6, 5, .6), MAT.precast, tx + Math.cos(a) * 20.6, 2.5, tz + Math.sin(a) * 20.6, 0, -a, .12); }
  solid(tx - 18, 0, tz - 18, tx + 18, 58, tz + 18);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: 0xf2f2f0, transparent: true, opacity: .55, depthWrite: false, roughness: 1 })); m.userData = { x: tx, z: tz, ph: i / 5 }; scene.add(m); PLUMES.push(m); }
  // stacks with red/white bands
  for (const [sx, sz, sh] of [[bx - 24, bz - 22, 75], [bx - 16, bz - 26, 62]]) {
    sgeo(new THREE.CylinderGeometry(1.6, 2.6, sh, 20), MAT.precast, sx, sh / 2, sz);
    for (let k = 0; k < 4; k++) sgeo(new THREE.CylinderGeometry(1.66, 1.7, 3, 20), k % 2 ? MAT.white : MAT.redwhite, sx, sh - 1.5 - k * 3, sz);
    sgeo(new THREE.SphereGeometry(.3, 8, 6), MAT.redglow, sx, sh + .3, sz); solid(sx - 2.6, 0, sz - 2.6, sx + 2.6, sh, sz + 2.6);
  }
  // turbine/boiler hall + pipe rack
  sbox(bx - 25, 0, bz + 18, 16, 22, 28, MAT.louver, true, 4); sbox(bx - 25, 22, bz + 18, 16.6, .8, 28.6, MAT.galv, false); sign('UNIT 2', bx - 16.9, 18, bz + 18, Math.PI / 2, 6, 1.4, '#3a3b3d', '#e9e6dd'); lockedDoor(bx - 16.85, bz + 10, Math.PI / 2); lockedDoor(bx - 16.85, bz + 26, Math.PI / 2, 4, 4.2); /* the turbine hall: personnel door and a roller-door-sized double door, both locked */
  for (let z = bz - 30; z < bz + 32; z += 5) { for (const o of [-1.5, 1.5]) sbox(bx + 30 + o, 0, z, .3, 6, .3, MAT.galv, false); sbox(bx + 30, 6, z, 3.4, .3, .3, MAT.galv, false); }
  for (const [o, r, m] of [[-.9, .45, MAT.galv], [0, .35, MAT.yellow], [.9, .55, MAT.offwhite]]) sgeo(new THREE.CylinderGeometry(r, r, 62, 10), m, bx + 30 + o, 6.5 + r, bz + 1, Math.PI / 2);
  for (const [x, z] of [[bx + 12, bz - 26], [bx + 21, bz - 26]]) { sgeo(new THREE.CylinderGeometry(4, 4, 9, 22), MAT.offwhite, x, 4.5, z); sgeo(new THREE.SphereGeometry(4, 22, 8, 0, TAU, 0, Math.PI / 2), MAT.offwhite, x, 9, z, 0, 0, 0, 1, .3, 1); solid(x - 4, 0, z - 4, x + 4, 9, z + 4); }
  fenceRing(bx, bz);
  MAPR.push([bx - 35, bz - 35, bx + 35, bz + 35, '#4a4f55']);
}
function reactorBlock(bx, bz) {
  sbox(bx, -.1, bz, 70, .14, 70, MAT.concrete, false, 6);
  const dx = bx - 8, dz = bz;
  sgeo(new THREE.CylinderGeometry(15, 15, 26, 48), MAT.precast, dx, 13, dz); sgeo(new THREE.SphereGeometry(15, 48, 16, 0, TAU, 0, Math.PI / 2), MAT.precast, dx, 26, dz, 0, 0, 0, 1, .55, 1);
  for (let k = 0; k < 6; k++) sgeo(new THREE.TorusGeometry(15.05, .12, 4, 48), MAT.offwhite, dx, 4 + k * 4, dz, Math.PI / 2);
  solid(dx - 14, 0, dz - 14, dx + 14, 34, dz + 14);
  building(bx + 12, bz - 30, bx + 32, bz + 4, 24, MAT.f4); building(bx + 12, bz + 10, bx + 32, bz + 30, 12, MAT.f1);
  sbox(bx + 8, 0, bz + 20, 3, 10, 3, MAT.precast, true, 2); sign('AUTHORIZED PERSONNEL ONLY', dx, 3.4, dz + 15.2, 0, 6, .6, '#c0302a', '#fff'); lockedDoor(dx, dz + 14.95, 0, 2.4, 2.8); /* the containment building's airlock door: locked */
  fenceRing(bx, bz);
  MAPR.push([bx - 35, bz - 35, bx + 35, bz + 35, '#4a4f55']);
}
function lattice(x, z, h, alongX) {
  const w = 2.2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sgeo(new THREE.CylinderGeometry(.07, .1, h, 4), MAT.galv, x + a * w * .35, h / 2, z + b * w * .35, b * .06 * (alongX ? 0 : 1), 0, -a * .06 * (alongX ? 1 : 0));
  for (let y = 3; y < h; y += 3) sgeo(new THREE.BoxGeometry(w * .75, .08, w * .75), MAT.galv, x, y, z);
  sgeo(new THREE.BoxGeometry(alongX ? .2 : 7, .25, alongX ? 7 : .2), MAT.galv, x, h, z); sgeo(new THREE.BoxGeometry(alongX ? .2 : 4.5, .2, alongX ? 4.5 : .2), MAT.galv, x, h - 3, z);
  return [[-3.3, h], [0, h + .1], [3.3, h], [-2.2, h - 3], [2.2, h - 3]];
}
function substationBlock(bx, bz) {
  sbox(bx, -.1, bz, 70, .14, 70, MAT.lot, false, 6);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x = bx - 18 + i * 9, z = bz - 8 + k * 12; sbox(x, 0, z, 3.4, 3, 2.6, MAT.green, true); for (let f = 0; f < 5; f++) sbox(x - 1.4 + f * .7, .4, z + 1.32, .12, 2.2, .1, MAT.dark, false); for (const o of [-.9, 0, .9]) sgeo(new THREE.CylinderGeometry(.12, .2, 1.4, 8), MAT.white, x + o, 3.7, z); }
  const ends = [];
  for (const x of [bx - 26, bx - 4, bx + 18]) { const arms = lattice(x, bz + 22, 16, false); ends.push(arms.map(([o, y]) => [x + o, y, bz + 22])); }
  for (let i = 0; i < ends.length - 1; i++) for (let k = 0; k < 5; k++) wireSpan(ends[i][k], ends[i + 1][k], 1.2);
  // water tower
  const wx = bx + 22, wz = bz - 18;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sgeo(new THREE.CylinderGeometry(.25, .35, 28, 6), MAT.offwhite, wx + Math.cos(a) * 5, 14, wz + Math.sin(a) * 5, Math.sin(a) * .1, 0, -Math.cos(a) * .1); }
  sgeo(new THREE.CylinderGeometry(.8, .8, 28, 10), MAT.offwhite, wx, 14, wz); sgeo(new THREE.SphereGeometry(8, 28, 18), MAT.offwhite, wx, 33, wz, 0, 0, 0, 1, .8, 1);
  const wt = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.2), new THREE.MeshStandardMaterial({ map: signTex('CITY UTILITIES', 'rgba(0,0,0,0)', '#2a4f8f', 512, 120), transparent: true, roughness: .6 })); wt.position.set(wx, 33, wz + 8.05); scene.add(wt);
  solid(wx - 6, 0, wz - 6, wx + 6, 3, wz + 6);
  sbox(bx - 18, 0, bz - 26, 20, 8, 12, MAT.ware, true, 4); sbox(bx - 18, 8, bz - 26, 20.4, .4, 12.4, MAT.roof, false, 4);
  fenceRing(bx, bz);
  MAPR.push([bx - 35, bz - 35, bx + 35, bz + 35, '#4a4f55']);
}
function fenceRing(bx, bz) {
  const e = 33.5; for (const [x0, z0, x1, z1] of [[-e, -e, e, -e], [-e, e, e, e], [-e, -e, -e, e], [e, -e, e, e]]) {
    const hz = z0 === z1, len = 2 * e; sbox(bx + (x0 + x1) / 2, 0, bz + (z0 + z1) / 2, hz ? len : .05, 2.6, hz ? .05 : len, MAT.fence, { noRay: true }, 2.4);
    for (let t = 0; t <= len; t += 4) sgeo(new THREE.CylinderGeometry(.04, .04, 2.7, 6), MAT.galv, bx + (hz ? x0 + t : x0), 1.35, bz + (hz ? z0 : z0 + t));
    for (let k = 0; k < 2; k++) wireSpan([bx + x0, 2.75 + k * .25, bz + z0], [bx + x1, 2.75 + k * .25, bz + z1], 0);
  }
}
function animatePlumes(t) {
  for (const m of PLUMES) { const u = (t * .04 + m.userData.ph) % 1; const r = 9 + u * 22; m.scale.set(r, r * .8, r); m.position.set(m.userData.x + u * 30, 56 + u * 55, m.userData.z + u * 8); m.material.opacity = .6 * (1 - u) * Math.min(1, u * 6); }
}

function buildSafehouse() {
  const S = SAFEHOUSE; const x0 = -292, x1 = -248, z0 = -300, z1 = -260, h = 7;
  sbox(-270, -.11, -270, 66, .14, 66, MAT.concrete, false, 6);
  const wm = MAT.ware;
  wallSeg(x0, z0, x1, z0, wm, 0, h); wallSeg(x0, z0, x0, z1, wm, 0, h); wallSeg(x1, z0, x1, z1, wm, 0, h);
  wallSeg(x0, z1, -271, z1, wm, 0, h); wallSeg(-269, z1, x1, z1, wm, 0, h); wallSeg(-271, z1, -269, z1, wm, 2.5, h);
  sbox(-270, h, -280, 45, .4, 41, MAT.roof, false, 6); sbox(-270, .031, -280, 43, .01, 39, MAT.epoxy, false, 4);
  SAFEHOUSE.doorObj = makeDoor('x', -270, -260, 2, { level: 9, locked: true, name: 'Side door', noReader: true, noSign: true, color: 0x4a3b2c });
  sbox(-256, .3, -259.8, 7, 4.5, .1, MAT.dsteel, false); // roll-up door (closed)
  sign('HARLAN YARD AUTO & SALVAGE', -280, 5.4, -259.78, 0, 12, 1.1, '#3a2b1b', '#efd9b0');
  for (let x = x0; x < x1; x += 4) sbox(x + 2, h - .3, -280, .6, .1, 1.2, MAT.lamp, false);
  // yard fence (open gate)
  const f = (a, b, c, d2) => sbox((a + c) / 2, 0, (b + d2) / 2, Math.abs(c - a) || .05, 2.2, Math.abs(d2 - b) || .05, MAT.fence, { noRay: true }, 2.2);
  f(-303, -237, -280, -237); f(-262, -237, -237, -237); f(-303, -303, -303, -237); f(-237, -303, -237, -237);
  // interior cover
  const crates = [[-282, -270], [-277, -268], [-262, -272], [-258, -268], [-270, -278], [-284, -284], [-256, -286], [-266, -290], [-276, -292], [-288, -294], [-252, -294], [-270, -286]];
  for (const [cx, cz] of crates) { const s = rand(1.1, 1.6); sbox(cx, 0, cz, s, s * rand(.7, 1.2), s, MAT.crate, { cover: true }, 1.2); if (Math.random() < .5) sbox(cx + .2, s, cz, s * .7, s * .7, s * .7, MAT.crate, false, 1.2); }
  streetCar(-283, -276, .3, MAT.paint[4], true); sbox(-286, 0, -297, 6, 1, 1.2, MAT.wood, { cover: true });
  sbox(-270, 0, -296, 3, .9, 1.4, MAT.dsteel, { cover: true }); sbox(-270, .9, -296, .6, .35, .4, MAT.steel, false); sbox(-270, 1.08, -296, .2, .15, .2, MAT.glow, false);
  for (let i = 0; i < 3; i++) sbox(-290, 0, -265 - i * 2.5, 1.9, .3, .9, MAT.offwhite, false);
  MAPR.push([x0, z0, x1, z1, '#4a3a2a']);
}

// ================= navigation graph (lab) =================
const NAV = {
  front: [0, 30], lot_w: [-14, 30], lot_e: [14, 30], gate: [0, 40], door_front: [0, 25.4], lobby_in: [0, 22], lobby: [0, 17.5], lobby_w: [-6, 17.5], lobby_e: [3, 19], post: [5, 17.4],
  lobby_door: [0, 12], corr_c: [0, 10], corr_s: [-7.5, 10], corr_w1: [-15, 10], corr_a: [-22, 10], corr_w2: [-26, 10], corr_w3: [-30, 10], exit_w: [-33.6, 10], out_w: [-34.6, 14], out_wf: [-34.6, 29],
  corr_v: [7.5, 10], corr_e1: [15, 10], corr_b: [22, 10], corr_e2: [26, 10],
  armory_door: [-26, 12], armory: [-26, 15], break_door: [-15, 12], break: [-15, 17.5], mgr_door: [15, 12], mgr: [15, 18], sec_door: [26, 12], sec: [26, 18],
  labA_door: [-22, 8], labA_f: [-22, 5.3], labA: [-22, -4.5], labA_r: [-22, -11], labA_rdoor: [-22, -14],
  stor_door: [-7.5, 8], stor: [-7.5, 6], srv_door: [7.5, 8], srv: [7.5, 2],
  cc_n: [0, 8], cc_1: [0, 2], cc_2: [0, -6], cc_s: [0, -14],
  labB_door: [22, 8], labB_f: [22, 5.3], labB: [22, -4.5], labB_r: [22, -11], labB_rdoor: [22, -14],
  rc_c: [0, -16], rc_w: [-22, -16], rc_e: [22, -16], rc_ww: [-29, -16], rc_ee: [29, -16],
  cold_door: [-22, -18], cold: [-22, -21], dir_door: [22, -18], dir: [22, -23],
  air_door: [0, -18], air: [0, -20], air_in: [0, -22], cont: [0, -24.6], cont_w: [-7.5, -25], cont_e: [7.5, -25], cont_sw: [-7.5, -31.5], cont_se: [7.5, -31.5],
  vault_door: [0, -28], vault: [0, -30.2],
  st_bot: [-8.7, 23.0, 0], st_top: [-8.7, 13.9, FLOOR2], up_c: [0, 13.3, FLOOR2], up_w: [-20, 13.3, FLOOR2], up_e: [15, 13.3, FLOOR2],
  up_ready: [2, 17.5, FLOOR2], up_ready2: [-3, 21, FLOOR2], up_arm: [15, 18, FLOOR2], up_cmd: [26, 18.5, FLOOR2], up_train: [-26, 18, FLOOR2], up_lock: [-15, 18, FLOOR2],
};
const NAV_E = `front-lot_w front-lot_e front-gate front-door_front door_front-lobby_in lobby_in-lobby lobby-lobby_w lobby-lobby_e lobby_e-post lobby-lobby_door lobby_door-corr_c
corr_c-corr_s corr_s-corr_w1 corr_w1-corr_a corr_a-corr_w2 corr_w2-corr_w3 corr_w3-exit_w exit_w-out_w out_w-out_wf out_wf-lot_w corr_c-corr_v corr_v-corr_e1 corr_e1-corr_b corr_b-corr_e2
corr_w2-armory_door armory_door-armory corr_w1-break_door break_door-break corr_e1-mgr_door mgr_door-mgr corr_e2-sec_door sec_door-sec
corr_a-labA_door labA_door-labA_f labA_f-labA labA-labA_r labA_r-labA_rdoor labA_rdoor-rc_w corr_s-stor_door stor_door-stor corr_v-srv_door srv_door-srv
corr_c-cc_n cc_n-cc_1 cc_1-cc_2 cc_2-cc_s cc_s-rc_c corr_b-labB_door labB_door-labB_f labB_f-labB labB-labB_r labB_r-labB_rdoor labB_rdoor-rc_e
rc_c-rc_w rc_w-rc_ww rc_c-rc_e rc_e-rc_ee rc_w-cold_door cold_door-cold rc_e-dir_door dir_door-dir rc_c-air_door air_door-air air-air_in air_in-cont
cont-cont_w cont_w-cont_sw cont-cont_e cont_e-cont_se cont-vault_door vault_door-vault
lobby_in-st_bot lobby_w-st_bot st_bot-st_top st_top-up_c up_c-up_w up_c-up_e up_c-up_ready up_ready-up_ready2 up_w-up_train up_w-up_lock up_e-up_arm up_e-up_cmd`;
const NAVADJ = {};
for (const k in NAV) NAVADJ[k] = [];
for (const e of NAV_E.split(/\s+/)) { if (!e) continue; const [a, b] = e.split('-'); NAVADJ[a].push(b); NAVADJ[b].push(a); }
function navPath(from, to) {
  if (from === to) return [to];
  const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
  while (open.size) {
    let u = null, best = 1e9; for (const n of open) if (dist[n] < best) { best = dist[n]; u = n; }
    open.delete(u); if (u === to) break;
    for (const v of NAVADJ[u]) { const d = best + dist2(NAV[u][0], NAV[u][1], NAV[v][0], NAV[v][1]); if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; open.add(v); } }
  }
  if (dist[to] === undefined) return null; const p = [to]; let c = to; while (prev[c]) { c = prev[c]; p.unshift(c); } return p;
}
const navY = k => NAV[k][2] || 0;
function nearestNav(x, z, y) {
  y = y || 0; const band = v => v > 2.2 ? 1 : 0, b = band(y);
  const arr = Object.keys(NAV).filter(k => band(navY(k)) === b || NAV_LINK.has(k)).map(k => [k, dist2(x, z, NAV[k][0], NAV[k][1]) + Math.abs(navY(k) - y) * 3]).sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < Math.min(6, arr.length); i++) { const n = NAV[arr[i][0]]; if (losAll(x, y + 1, z, n[0], navY(arr[i][0]) + 1, n[1])) return arr[i][0]; }
  return arr[0][0];
}
const NAV_LINK = new Set(['st_top', 'st_bot']);
function inNavArea(x, z) { return x > -37 && x < 37 && z > -37 && z < 44; }

function buildCover() {
  for (const b of BOXES) if (b.cover && b.y1 > .6 && b.y1 < 1.7) {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    COVER.push([b.x0 - .55, cz], [b.x1 + .55, cz], [cx, b.z0 - .55], [cx, b.z1 + .55]);
  }
}

// ================= minimap base =================
let MAPCANVAS; const MAPSCALE = 1.4, MAPOFF = 390, MAPSPAN = 1340; // map covers x,z from -390 to 950
function buildMapCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = MAPSPAN * MAPSCALE; const x = c.getContext('2d');
  x.fillStyle = '#4a5a3a'; x.fillRect(0, 0, c.width, c.height);
  // the other districts' road grid is always drawn, even before they're built, so you can find your way there
  if (typeof DISTRICTS !== 'undefined') for (const D of Object.values(DISTRICTS)) if (D.xr) { x.fillStyle = '#5d6166'; for (const z of D.zr) x.fillRect((D.x0 + MAPOFF) * MAPSCALE, (z - 8 + MAPOFF) * MAPSCALE, (D.x1 - D.x0) * MAPSCALE, 16 * MAPSCALE); for (const xx of D.xr) x.fillRect((xx - 8 + MAPOFF) * MAPSCALE, (D.z0 + MAPOFF) * MAPSCALE, 16 * MAPSCALE, (D.z1 - D.z0) * MAPSCALE); }
  for (const [a, b, cc, d, col] of MAPR) { x.fillStyle = col; x.fillRect((a + MAPOFF) * MAPSCALE, (b + MAPOFF) * MAPSCALE, (cc - a) * MAPSCALE, (d - b) * MAPSCALE); }
  MAPCANVAS = c;
}

let SUN, HEMI, LPOOL = [];
function skyTexture() {
  return ctex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h / 2); g.addColorStop(0, '#3f6fa8'); g.addColorStop(.55, '#86aed4'); g.addColorStop(1, '#dfe6ea');
    x.fillStyle = g; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#c9cdca'; x.fillRect(0, h / 2, w, h / 2);
    const sx = w * .37, sy = h * .23; const sg = x.createRadialGradient(sx, sy, 2, sx, sy, 160); sg.addColorStop(0, 'rgba(255,250,235,1)'); sg.addColorStop(.06, 'rgba(255,246,220,.9)'); sg.addColorStop(.3, 'rgba(255,235,200,.22)'); sg.addColorStop(1, 'rgba(255,230,200,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h / 2);
    for (let i = 0; i < 70; i++) { const cx = Math.random() * w, cy = h * (.18 + Math.random() * .27), r = rand(14, 46); for (let k = 0; k < 7; k++) { const gx = cx + rand(-r * 1.6, r * 1.6), gy = cy + rand(-r * .3, r * .3), rr = r * rand(.5, 1); const cg = x.createRadialGradient(gx, gy, 1, gx, gy, rr); cg.addColorStop(0, 'rgba(255,255,255,.5)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = cg; x.fillRect(gx - rr, gy - rr, rr * 2, rr * 2); } }
  });
}
function setupLighting() {
  HEMI = new THREE.HemisphereLight(0xd6e6f5, 0x6b6052, .5); scene.add(HEMI);
  SUN = new THREE.DirectionalLight(0xfff0d8, 2.4); SUN.position.set(90, 160, 60); scene.add(SUN); scene.add(SUN.target);
  SUN.castShadow = true; SUN.shadow.mapSize.set(2048, 2048); const sc = SUN.shadow.camera; sc.left = sc.bottom = -48; sc.right = sc.top = 48; sc.near = 10; sc.far = 420; SUN.shadow.bias = -.0006; SUN.shadow.normalBias = .04;
  scene.add(new THREE.AmbientLight(0xffffff, .06));
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xfff3e2, 0, 10.5, 2); l.position.set(0, -50, 0); scene.add(l); LPOOL.push(l); }
  // image-based light from the sky
  try {
    const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: buildWorld.skyTex, side: THREE.BackSide })));
    const env = pm.fromScene(es, .03).texture; scene.environment = env; buildWorld.env = env; pm.dispose();
  } catch (e) { console.warn('env map failed', e); }
}
const _lp = [];
function updateLighting(cx, cy, cz) {
  if (buildWorld.sky) buildWorld.sky.position.set(cx, 0, cz);
  if (typeof lampGlowTick === 'function') lampGlowTick();
  if (typeof billboardTick === 'function') billboardTick();
  animatePlumes(performance.now() / 1000);
  const sx = Math.round(cx / 2) * 2, sz = Math.round(cz / 2) * 2;
  SUN.position.set(sx + 90, 160, sz + 60); SUN.target.position.set(sx, 0, sz); SUN.target.updateMatrixWorld();
  if (typeof SHADOWCACHE !== 'undefined' && SHADOWCACHE.on) { /* static casters only: redraw the shadow map when its box moves, the city streams in or out, or every half second (doors, wrecks) */
    const now = performance.now(), key = sx + ',' + sz + ',' + (typeof DIST !== 'undefined' ? Object.keys(DIST.built).length : 0) + ',' + (typeof INTERIOR !== 'undefined' && INTERIOR.on ? 1 : 0);
    if (key !== SHADOWCACHE.key || now - SHADOWCACHE.t > 500) { SHADOWCACHE.key = key; SHADOWCACHE.t = now; renderer.shadowMap.needsUpdate = true; } }
  const inside = (cx > -33 && cx < 33 && cz > -35 && cz < 25.5 && cy < CEIL2) || (typeof INTERIOR !== 'undefined' && INTERIOR.on);
  if (typeof skyTick !== 'function') HEMI.intensity = inside ? .34 : .5;
  if (!inside) { if (!(typeof nightLamps === 'function' && nightLamps(cx, cz))) for (const l of LPOOL) l.intensity = 0; return; }
  for (const l of LPOOL) { l.distance = 10.5; l.color.setRGB(1, .95, .89); }
  _lp.length = 0; for (const p of LIGHTPTS) { const d = (p[0] - cx) ** 2 + (p[1] - cz) ** 2 + (((p[2] || H) - cy) * 4) ** 2; if (d < 400) _lp.push([d, p]); }
  _lp.sort((a, b) => a[0] - b[0]);
  LPOOL.forEach((l, i) => { const e = _lp[i]; if (e) { l.position.set(e[1][0], (e[1][2] || H) - .35, e[1][1]); l.intensity = .95; } else l.intensity = 0; });
}
// push any flat sign/label whose face ended up inside a solid wall out in front of it (stops signs vanishing into walls or flickering)
function unburySigns() {
  scene.updateMatrixWorld(true); const n = new THREE.Vector3(), p = new THREE.Vector3();
  const insideSolid = (x, y, z) => { const a = GRID.get(gkey(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false; for (const b of a) if (!b.off && !b.glass && !b.noRay && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return true; return false; };
  for (const o of scene.children) {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'PlaneGeometry' || !o.material || !o.material.map || o.geometry.parameters.width > 30) continue;
    n.set(0, 0, 1).applyQuaternion(o.quaternion); if (Math.abs(n.y) > .3) continue;
    if (!o.material.polygonOffset) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -1; o.material.polygonOffsetUnits = -2; }
    for (let k = 0; k < 30; k++) { p.copy(o.position).addScaledVector(n, .004); if (!insideSolid(p.x, p.y, p.z)) break; o.position.addScaledVector(n, .02); }
  }
}
function buildWorld() {
  initKitMats();
  scene = new THREE.Scene();
  scene.background = lin(0xc4d2dc); scene.fog = new THREE.Fog(lin(0xc9d4dc), 70, 460);
  buildWorld.skyTex = skyTexture();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 16), new THREE.MeshBasicMaterial({ map: buildWorld.skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.rotation.y = -.6; sky.renderOrder = -1; scene.add(sky); buildWorld.sky = sky;
  setupLighting();
  makeTextures(); makeMaterials();
  sbox(275, -.5, 275, 2700, .3, 2700, MAT.grass, false, 20); // ground under the whole map
  buildLab(); brandCampus(); buildCompound(); initInteract(); // the city around the lab is built when you first step outside (districts.js)
  unburySigns();
  flushBatches(scene); buildCover(); buildMapCanvas();
  if (WIRES.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(WIRES, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a1a1a })); l.frustumCulled = false; scene.add(l); }
  scene.traverse(o => { if (o.material && o.material.isMeshStandardMaterial && !o.material.vertexColors) o.material.envMapIntensity = .45; });
  buildWorld.fixed = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.frustumCulled) buildWorld.fixed.push(o); }); /* render.js detailCull */
}
