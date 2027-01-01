'use strict';
// ================= utilities =================
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
function angWrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ================= difficulty =================
const DIFFS = {
  easy: { label: 'Easy', money: 12000, rank: 'Security Lieutenant', clear: 4, police: 0.5, robSpeed: 0.5, robDmg: 1, stamina: 1.3,
    blurb: '$12,000 allowance · Level 4 clearance (vault access) · police 50% faster · robbers 50% slower · +30% stamina' },
  normal: { label: 'Normal', money: 6000, rank: 'Senior Security Officer', clear: 3, police: 1, robSpeed: 1, robDmg: 1, stamina: 1,
    blurb: '$6,000 allowance · Level 3 clearance (containment lab) · realistic police and robber speeds' },
  hard: { label: 'Hard', money: 3000, rank: 'Security Officer II', clear: 2, police: 1.5, robSpeed: 1.5, robDmg: 1.2, stamina: 0.9,
    blurb: '$3,000 allowance · Level 2 clearance (labs only) · police 50% slower · robbers 50% faster, +20% damage · −10% stamina' },
};

// ================= weapons (15 real firearms, realistic agency prices) =================
// dmg per bullet, rpm, acc 0..1, mag, reload s, wt kg (unloaded), rw = kg per round
const WEAPONS = [
  { id: 'g17', name: 'Glock 17', type: 'Pistol', cal: '9×19mm', price: 550, dmg: 24, rpm: 380, auto: false, acc: .86, mag: 17, reload: 1.5, wt: .71, rw: .0124, slot: 'side', col: 0x222222 },
  { id: 'p320', name: 'SIG Sauer P320', type: 'Pistol', cal: '9×19mm', price: 600, dmg: 24, rpm: 380, auto: false, acc: .885, mag: 17, reload: 1.45, wt: .83, rw: .0124, slot: 'side', col: 0x2a2a2a },
  { id: 'm9', name: 'Beretta M9', type: 'Pistol', cal: '9×19mm', price: 650, dmg: 25, rpm: 360, auto: false, acc: .87, mag: 15, reload: 1.6, wt: .95, rw: .0124, slot: 'side', col: 0x1d1d1d },
  { id: 'fn57', name: 'FN Five-seveN', type: 'Pistol', cal: '5.7×28mm', price: 1400, dmg: 23, rpm: 420, auto: false, acc: .9, mag: 20, reload: 1.5, wt: .61, rw: .006, slot: 'side', col: 0x3a3a30 },
  { id: 'deagle', name: 'Desert Eagle Mark XIX', type: 'Pistol', cal: '.50 AE', price: 1900, dmg: 62, rpm: 150, auto: false, acc: .84, mag: 7, reload: 2.0, wt: 2.0, rw: .033, slot: 'side', col: 0x777777 },
  { id: 'r870', name: 'Remington 870 Police', type: 'Shotgun', cal: '12 gauge 00 buck', price: 520, dmg: 13, pellets: 8, rpm: 70, auto: false, acc: .55, mag: 6, reload: 3.4, wt: 3.6, rw: .040, slot: 'prim', col: 0x3b2a1a },
  { id: 'bm4', name: 'Benelli M4', type: 'Shotgun', cal: '12 gauge 00 buck', price: 2000, dmg: 13, pellets: 8, rpm: 240, auto: false, acc: .58, mag: 7, reload: 3.2, wt: 3.8, rw: .040, slot: 'prim', col: 0x1f1f1f },
  { id: 'mp5', name: 'H&K MP5A3', type: 'SMG', cal: '9×19mm', price: 2900, dmg: 23, rpm: 800, auto: true, acc: .85, mag: 30, reload: 2.2, wt: 2.9, rw: .0124, slot: 'prim', col: 0x1a1a1a },
  { id: 'vector', name: 'KRISS Vector', type: 'SMG', cal: '.45 ACP', price: 1850, dmg: 27, rpm: 1100, auto: true, acc: .82, mag: 25, reload: 2.1, wt: 3.2, rw: .021, slot: 'prim', col: 0x2b2b2b },
  { id: 'apc9', name: 'B&T APC9', type: 'SMG', cal: '9×19mm', price: 2300, dmg: 23, rpm: 1080, auto: true, acc: .83, mag: 30, reload: 2.0, wt: 2.6, rw: .0124, slot: 'prim', col: 0x202020 },
  { id: 'p90', name: 'FN P90', type: 'PDW', cal: '5.7×28mm', price: 2950, dmg: 22, rpm: 900, auto: true, acc: .86, mag: 50, reload: 2.6, wt: 2.6, rw: .006, slot: 'prim', col: 0x2e3326 },
  { id: 'm4', name: 'Colt M4 Carbine', type: 'Rifle', cal: '5.56×45mm', price: 1300, dmg: 31, rpm: 800, auto: true, acc: .89, mag: 30, reload: 2.4, wt: 3.0, rw: .0122, slot: 'prim', col: 0x232323 },
  { id: 'akm', name: 'AKM (AK-47)', type: 'Rifle', cal: '7.62×39mm', price: 1000, dmg: 37, rpm: 600, auto: true, acc: .8, mag: 30, reload: 2.6, wt: 3.3, rw: .0163, slot: 'prim', col: 0x5a3b20 },
  { id: 'hk416', name: 'H&K 416', type: 'Rifle', cal: '5.56×45mm', price: 3200, dmg: 32, rpm: 850, auto: true, acc: .92, mag: 30, reload: 2.3, wt: 3.5, rw: .0122, slot: 'prim', col: 0x3d3628 },
  { id: 'scarh', name: 'FN SCAR-H', type: 'Battle rifle', cal: '7.62×51mm', price: 3800, dmg: 47, rpm: 600, auto: true, acc: .91, mag: 20, reload: 2.6, wt: 3.6, rw: .0255, slot: 'prim', col: 0x6b5a3e },
];
const WMAP = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

const ARMORS = [
  { id: 'none', name: 'No vest', level: '—', price: 0, prot: 0, wt: 0, mob: 1, note: 'Fast, and you will feel every round.' },
  { id: 'kev2', name: 'Kevlar concealable vest', level: 'NIJ IIA', price: 380, prot: .24, wt: 1.4, mob: 1, note: 'Soft aramid. Stops most handgun rounds, not rifles.' },
  { id: 'kev3a', name: 'Kevlar tactical vest', level: 'NIJ IIIA', price: 690, prot: .34, wt: 2.3, mob: .98, note: 'Full soft armor panel with side coverage.' },
  { id: 'steel', name: 'AR500 steel plate carrier', level: 'NIJ III', price: 340, prot: .55, wt: 7.7, mob: .84, note: 'Cheap and tough, but brutally heavy. Kills your sprint.' },
  { id: 'dyn3', name: 'Dyneema (UHMWPE) plate carrier', level: 'NIJ III', price: 980, prot: .52, wt: 2.6, mob: .97, note: 'Featherweight polyethylene plates. Best mobility for rifle protection.' },
  { id: 'cer4', name: 'Ceramic + Kevlar plate carrier', level: 'NIJ IV', price: 1150, prot: .66, wt: 5.9, mob: .88, note: 'Alumina ceramic strike face. Stops armor-piercing rifle rounds.' },
  { id: 'hyb4', name: 'Dyneema + ceramic hybrid carrier', level: 'NIJ IV', price: 1750, prot: .68, wt: 3.9, mob: .93, note: 'Silicon carbide over UHMWPE. Top protection, reasonable weight.' },
];
const HELMETS = [
  { id: 'none', name: 'No helmet', level: '—', price: 0, prot: 0, wt: 0, mob: 1, note: 'Your issued cap.' },
  { id: 'pasgt', name: 'Kevlar PASGT helmet', level: 'NIJ IIIA', price: 290, prot: .4, wt: 1.6, mob: .99, note: 'Classic full-cut aramid helmet.' },
  { id: 'hicut', name: 'High-cut UHMWPE helmet', level: 'NIJ IIIA', price: 980, prot: .5, wt: 1.05, mob: 1, note: 'Light, modern, with rails and better coverage of the crown.' },
];
const AMAP = Object.fromEntries(ARMORS.map(a => [a.id, a]));
const HMAP = Object.fromEntries(HELMETS.map(a => [a.id, a]));
const IFAK_PRICE = 85;

// ================= audio (synthesized) =================
const AU = {
  ctx: null, master: null, noise: null, alarmNodes: null, engine: null, siren: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = .45; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
    } catch (e) { this.ctx = null; }
  },
  shot(vol = 1, heavy = 0) {
    if (!this.ctx || !(vol >= .02)) return; heavy = heavy || 0; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rand(.8, 1.1);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400 + 2200 * vol - heavy * 600;
    const g = c.createGain(); g.gain.setValueAtTime(vol * .9, t); g.gain.exponentialRampToValueAtTime(.001, t + .22 + heavy * .25);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, rand(0, .5)); s.stop(t + .6);
    const o = c.createOscillator(); o.frequency.setValueAtTime(160 - heavy * 50, t); o.frequency.exponentialRampToValueAtTime(38, t + .14);
    const g2 = c.createGain(); g2.gain.setValueAtTime(vol * .9, t); g2.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(g2); g2.connect(this.master); o.start(t); o.stop(t + .2);
  },
  tone(freq, dur, type = 'square', vol = .12, when = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq; const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .02);
  },
  ok() { this.tone(1250, .07); this.tone(1650, .09, 'square', .12, .08); },
  no() { this.tone(240, .3, 'sawtooth', .15); },
  click() { this.tone(2200, .03, 'square', .06); },
  radio() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500;
    const g = c.createGain(); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + .3); this.tone(1800, .06, 'sine', .1, .02);
  },
  hurt() { this.tone(90, .2, 'sine', .35); },
  alarm(on) {
    if (!this.ctx) return;
    if (on && !this.alarmNodes) {
      const c = this.ctx, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'square'; o.frequency.value = 700; l.frequency.value = 1.4; lg.gain.value = 260; l.connect(lg); lg.connect(o.frequency);
      g.gain.value = .035 * this.alarmFall(); o.connect(g); g.connect(this.master); o.start(); l.start(); this.alarmNodes = [o, l, g];
    } else if (!on && this.alarmNodes) { this.alarmNodes[0].stop(); this.alarmNodes[1].stop(); this.alarmNodes = null; }
  },
  // the lab's alarm is a real siren on the building: full volume inside, faint through the walls outside, silent past 45 m and in a car
  alarmFall() {
    if (typeof P === 'undefined' || !P) return 1; const x = P.inCar && typeof PCAR !== 'undefined' && PCAR ? PCAR.x : P.x, z = P.inCar && PCAR ? PCAR.z : P.z;
    if (typeof INTERIOR !== 'undefined' && INTERIOR.on) return 0;
    if (typeof inBuilding === 'function' && inBuilding(x, z, P.y || 0)) return 1;
    if (P.inCar) return 0; /* not over the car radio */
    const dx = Math.max(0, Math.abs(x) - 32), dz = Math.max(0, z < -34 ? -34 - z : z - 24), d = Math.hypot(dx, dz);
    return d > 45 ? 0 : .3 * (1 - d / 45) ** 2;
  },
  alarmTick() { if (this.alarmNodes) this.alarmNodes[2].gain.setTargetAtTime(.035 * this.alarmFall(), this.ctx.currentTime, .15); },
  engineSet(on, speed = 0) {
    if (!this.ctx) return; const c = this.ctx;
    if (on && !this.engine) {
      const o = c.createOscillator(); o.type = 'sawtooth'; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      const g = c.createGain(); g.gain.value = .05; o.connect(f); f.connect(g); g.connect(this.master); o.start(); this.engine = { o, g };
    }
    if (!on && this.engine) { this.engine.o.stop(); this.engine = null; return; }
    if (this.engine) { this.engine.o.frequency.setTargetAtTime(38 + Math.abs(speed) * 3.2, c.currentTime, .1); }
  },
  sirenSet(on, vol = .03) {
    if (!this.ctx) return; const c = this.ctx;
    if (on && !this.siren) {
      const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = 900; l.frequency.value = .35; lg.gain.value = 350; l.connect(lg); lg.connect(o.frequency);
      g.gain.value = vol; o.connect(g); g.connect(this.master); o.start(); l.start(); this.siren = { o, l, g };
    } else if (!on && this.siren) { this.siren.o.stop(); this.siren.l.stop(); this.siren = null; }
    if (this.siren) this.siren.g.gain.value = vol;
  },
  stopAll() { this.alarm(false); this.engineSet(false); this.sirenSet(false); },
};

// ================= input =================
const KEYS = {};
const INPUT = { dx: 0, dy: 0, down: false, rdown: false, clicked: false, locked: false, mash: 0 };

// ================= collision world =================
const CELL = 8;
const GRID = new Map();
const BOXES = [];
let STAMP = 0;
const gkey = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);
function addCollider(b) {
  b.stamp = 0; BOXES.push(b);
  for (let ix = Math.floor(b.x0 / CELL); ix <= Math.floor(b.x1 / CELL); ix++)
    for (let iz = Math.floor(b.z0 / CELL); iz <= Math.floor(b.z1 / CELL); iz++) {
      const k = gkey(ix, iz); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push(b);
    }
  return b;
}
function solid(x0, y0, z0, x1, y1, z1, extra) {
  return addCollider(Object.assign({ x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1) }, extra || {}));
}
const blocking = b => !b.off && !(b.door && b.door.open > .8);

// push a vertical cylinder (x,z,r, height range y0..y1) out of boxes; returns info
function collideCircle(p, r, y0, y1, soft) {
  let hit = false, nx = 0, nz = 0, pen = 0, hitBox = null;
  for (let it = 0; it < 3; it++) {
    let any = false;
    const ix0 = Math.floor((p.x - r) / CELL), ix1 = Math.floor((p.x + r) / CELL), iz0 = Math.floor((p.z - r) / CELL), iz1 = Math.floor((p.z + r) / CELL);
    STAMP++;
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const a = GRID.get(gkey(ix, iz)); if (!a) continue;
      for (const b of a) {
        if (b.stamp === STAMP) continue; b.stamp = STAMP;
        if (!blocking(b) || b.y1 <= y0 + .35 || b.y0 >= y1 || b.ghost) continue;
        if (soft && b.door && b.door.target && b.door.open > .3) continue;
        const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1);
        let dx = p.x - cx, dz = p.z - cz, d = Math.sqrt(dx * dx + dz * dz);
        if (d >= r) continue;
        if (b.brk && collideCircle.car && Math.abs(collideCircle.car.v) > 2.5 && typeof knockProp === 'function') { knockProp(b, collideCircle.car); continue; } /* a car going faster than a walk takes street furniture it actually touches */
        if (d < 1e-6) { // center inside box: push along min axis
          const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bb = b.z1 - p.z, m = Math.min(l, rr, t, bb);
          if (m === l) { dx = -1; dz = 0; d = 0; p.x = b.x0 - r; } else if (m === rr) { dx = 1; dz = 0; p.x = b.x1 + r; }
          else if (m === t) { dx = 0; dz = -1; p.z = b.z0 - r; } else { dx = 0; dz = 1; p.z = b.z1 + r; }
          nx += dx; nz += dz; pen = Math.max(pen, r);
        } else {
          const push = r - d; p.x += dx / d * push; p.z += dz / d * push; nx += dx / d; nz += dz / d; pen = Math.max(pen, push);
        }
        any = hit = true; hitBox = b;
      }
    }
    if (!any) break;
  }
  const nl = Math.hypot(nx, nz) || 1;
  return { hit, nx: nx / nl, nz: nz / nl, pen, box: hitBox };
}

function rayBox(ox, oy, oz, dx, dy, dz, b) {
  let tmin = 0, tmax = 1e9;
  const ax = [[ox, dx, b.x0, b.x1], [oy, dy, b.y0, b.y1], [oz, dz, b.z0, b.z1]];
  for (let i = 0; i < 3; i++) {
    const [o, d, lo, hi] = ax[i];
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; }
    else { let t1 = (lo - o) / d, t2 = (hi - o) / d; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1; }
  }
  return tmin;
}
// DDA through grid; d must be normalized
function raycast(ox, oy, oz, dx, dy, dz, maxT, opts) {
  STAMP++; let best = maxT, bestBox = null;
  let ix = Math.floor(ox / CELL), iz = Math.floor(oz / CELL);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = Math.abs(dx) > 1e-9 ? Math.abs(CELL / dx) : 1e9, tdz = Math.abs(dz) > 1e-9 ? Math.abs(CELL / dz) : 1e9;
  let tmx = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (ix + 1) * CELL : ix * CELL) - ox) / dx : 1e9;
  let tmz = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (iz + 1) * CELL : iz * CELL) - oz) / dz : 1e9;
  for (let n = 0; n < 500; n++) {
    const a = GRID.get(gkey(ix, iz));
    if (a) for (const b of a) {
      if (b.stamp === STAMP) continue; b.stamp = STAMP;
      if (!blocking(b) || (b.noRay && !(opts && opts.all))) continue;
      const t = rayBox(ox, oy, oz, dx, dy, dz, b);
      if (t >= 0 && t < best) { best = t; bestBox = b; }
    }
    const tn = Math.min(tmx, tmz); if (best <= tn || tn > maxT) break;
    if (tmx < tmz) { ix += sx; tmx += tdx; } else { iz += sz; tmz += tdz; }
  }
  return { t: best, box: bestBox };
}
function los(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  return raycast(ax, ay, az, dx / L, dy / L, dz / L, L - .05).box === null;
}
function losAll(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  return raycast(ax, ay, az, dx / L, dy / L, dz / L, L - .05, { all: true }).box === null;
}
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const lx = cx - ox, ly = cy - oy, lz = cz - oz; const tca = lx * dx + ly * dy + lz * dz; if (tca < 0) return -1;
  const d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 > r * r) return -1; return tca - Math.sqrt(r * r - d2);
}

// ================= static geometry batching =================
// ---------- video settings (Esc → Video Settings), Minecraft-style; saved in this browser ----------
const VIDEO = Object.assign({ speech: true, music: .5, musicFoot: false, playlist: '', render: 8, sim: 6, entity: 100, carDetail: 120, crowd: 1, infected: 20, libBuildings: true, aa: true, reflect: true, dj: true, hitstop: true, spatial: true, scanPeople: true, fps: 0, graphics: null, smooth: true, shadows: true, fov: 75, bright: 50, bob: true, particles: 2, gui: 0, builder: 'threaded', lod: true, fog: true, aniso: 4, f3: false },
  (() => { try { return JSON.parse(localStorage.getItem('cp_video') || '{}'); } catch (e) { return {}; } })());
VIDEO.f3 = false;
function saveVideo() { try { const o = Object.assign({}, VIDEO); delete o.f3; localStorage.setItem('cp_video', JSON.stringify(o)); } catch (e) {} }
const CHUNK = 64; // metres: the world is drawn, hidden and simulated in 64 m × 64 m chunks
const chunkOf = v => Math.floor(v / CHUNK);
const BATCH = new Map();
// BATCH_TAG: while set, every piece of geometry batched is recorded on it (tag.ranges) so it can be hidden later — used to swap a static parked car for a real drivable one
let BATCH_TAG = null;
let BATCH_CHUNK = 0; // when set, batches use this chunk size under their own keys (the far-district skyline merges into one mesh per material)
function hideTagged(t) { for (const [g, s, n] of t.ranges) { const a = g.attributes.position.array; a.fill(0, s * 3, (s + n) * 3); g.attributes.position.needsUpdate = true; } t.ranges.length = 0; }
const PANES = []; // individually breakable glass panes {mesh, box, broken}
const BCHUNK = 64;
/* a mirroring transform (negative scale) reverses triangle winding: the lit side then faces away and double-sided
   materials shade it black. Swap two corners of every triangle to put the winding back (non-indexed geometry). */
function fixWinding(g, m) {
  if (m.determinant() >= 0) return g;
  for (const k in g.attributes) { const a = g.attributes[k], A = a.array, s = a.itemSize, n = a.count;
    for (let t = 0; t + 2 < n; t += 3) for (let j = 0; j < s; j++) { const i1 = (t + 1) * s + j, i2 = (t + 2) * s + j, v = A[i1]; A[i1] = A[i2]; A[i2] = v; }
    a.needsUpdate = true; }
  return g;
}
function batchGeo(geo, mat, matrix) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(matrix); fixWinding(g, matrix);
  const C = BATCH_CHUNK || BCHUNK, key = (BATCH_CHUNK ? 'L|' : '') + mat.uuid + '|' + Math.floor(matrix.elements[12] / C) + '|' + Math.floor(matrix.elements[14] / C);
  let e = BATCH.get(key); if (!e) BATCH.set(key, e = { mat, p: [], n: [], u: [], c: mat.vertexColors ? [] : null, cx: Math.floor(matrix.elements[12] / C), cz: Math.floor(matrix.elements[14] / C), C, lod: !!BATCH_CHUNK });
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv ? g.attributes.uv.array : null;
  if (BATCH_TAG) (e.tags || (e.tags = [])).push([BATCH_TAG, e.p.length / 3, P.length / 3]);
  for (let i = 0; i < P.length; i++) { e.p.push(P[i]); e.n.push(N[i]); }
  const vc = P.length / 3; if (U) for (let i = 0; i < U.length; i++) e.u.push(U[i]); else for (let i = 0; i < vc * 2; i++) e.u.push(0);
  if (e.c) { const C = g.attributes.color ? g.attributes.color.array : null; for (let i = 0; i < vc * 3; i++) e.c.push(C ? C[i] : 1); }
  g.dispose();
}
function batchMesh(e) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(e.u, 2));
  if (e.c) g.setAttribute('color', new THREE.Float32BufferAttribute(e.c, 3));
  if (e.mat.vertexTangents) { e.mat.vertexTangents = false; e.mat.needsUpdate = true; } /* merged geometry has no tangents: a model's normal map would read zeros and shade black */
  g.computeBoundingSphere(); const m = new THREE.Mesh(g, e.mat); m.matrixAutoUpdate = false;
  m.userData.ck = { x: e.cx, z: e.cz, C: e.C, lod: e.lod };
  if (e.tags) for (const [t, s, n] of e.tags) t.ranges.push([g, s, n]);
  const basic = e.mat.isMeshBasicMaterial; m.castShadow = !basic && !e.mat.transparent; m.receiveShadow = !basic;
  return m;
}
function flushBatches(scene) { for (const e of BATCH.values()) scene.add(batchMesh(e)); BATCH.clear(); }
// box with uvs scaled in meters (uvs = meters per texture repeat)
function boxGeo(w, h, d, uvs) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (uvs) {
    const uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / uvs, uv.getY(i) * dims[f][1] / uvs); }
  }
  return g;
}
const _M4 = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _V = new THREE.Vector3(), _S = new THREE.Vector3(1, 1, 1);
// static box: center x/z, bottom y
// LOD_REC: when set (only by the offline LOD generator), every big box is recorded so far-away districts can be drawn as a cheap low-detail skyline
let LOD_REC = null;
function lodMatKey(m) { if (!lodMatKey.map) { lodMatKey.map = new Map(); for (const k in MAT) { const v = MAT[k]; if (Array.isArray(v)) v.forEach((x, i) => lodMatKey.map.set(x, k + '.' + i)); else if (v && v.isMaterial) lodMatKey.map.set(v, k); } } return lodMatKey.map.get(m) || 'concrete'; }
function sbox(cx, y0, cz, w, h, d, mat, isSolid, uvs, ry) {
  if (LOD_REC && h > 2.5 && (w * d > 12 || Math.max(w, d) > 6)) LOD_REC.push([+cx.toFixed(1), +y0.toFixed(1), +cz.toFixed(1), +w.toFixed(1), +h.toFixed(1), +d.toFixed(1), lodMatKey(mat), uvs || 0, +(ry || 0).toFixed(3)]);
  const g = boxGeo(w, h, d, uvs || 0);
  _E.set(0, ry || 0, 0); _Q.setFromEuler(_E); _V.set(cx, y0 + h / 2, cz); _M4.compose(_V, _Q, _S);
  const pane = isSolid && mat.userData && mat.userData.pane;
  let mesh = null;
  if (pane) { mesh = new THREE.Mesh(g, mat); mesh.applyMatrix4(_M4); mesh.renderOrder = 2; scene.add(mesh); } else { batchGeo(g, mat, _M4); g.dispose(); }
  if (pane) { const r = sboxSolid(cx, y0, cz, w, h, d, isSolid, ry); PANES.push({ mesh, box: r, broken: false }); return r; }
  return isSolid ? sboxSolid(cx, y0, cz, w, h, d, isSolid, ry) : null;
}
function sboxSolid(cx, y0, cz, w, h, d, isSolid, ry) {
  {
    if (ry && Math.abs(Math.sin(ry * 2)) > .01) { // rotated: approximate by bounding square
      const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
      return solid(cx - hw, y0, cz - hd, cx + hw, y0 + h, cz + hd, typeof isSolid === 'object' ? isSolid : null);
    }
    const swap = ry && Math.abs(Math.sin(ry)) > .5; const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
    return solid(cx - hw, y0, cz - hd, cx + hw, y0 + h, cz + hd, typeof isSolid === 'object' ? isSolid : null);
  }
  return null;
}
function sgeo(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) {
  _E.set(rx || 0, ry || 0, rz || 0); _Q.setFromEuler(_E); _V.set(x, y, z); const sc = new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1);
  _M4.compose(_V, _Q, sc); batchGeo(geo, mat, _M4);
}

// ================= canvas textures =================
function ctex(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t;
}
function noiseFill(x, w, h, base, amt, n = 4000) {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = Math.random() * amt * 2 - amt; x.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}
function signTex(text, bg, fg, w = 512, h = 128, sub) {
  return ctex(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `700 ${Math.floor(h * (sub ? .42 : .55))}px "Barlow Condensed", Arial Narrow, sans-serif`;
    x.fillText(text, w / 2, sub ? h * .38 : h / 2, w * .92);
    if (sub) { x.font = `500 ${Math.floor(h * .22)}px "Barlow", Arial, sans-serif`; x.fillText(sub, w / 2, h * .76, w * .92); }
  });
}

// ================= smooth polyline path =================
class Path {
  constructor(pts, round = 14, closed = false) {
    pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6); /* repeated points made 0/0 corners (NaN positions) */
    if (closed && pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6) pts = pts.slice(0, -1);
    const P = closed ? [...pts, pts[0], pts[1]] : pts; const out = [];
    if (!closed) out.push(P[0]);
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1];
      const l1 = dist2(a[0], a[1], b[0], b[1]), l2 = dist2(b[0], b[1], c[0], c[1]); if (l1 < 1e-6 || l2 < 1e-6) { out.push(b.slice()); continue; } const r = Math.min(round, l1 / 2.2, l2 / 2.2);
      const p0 = [b[0] + (a[0] - b[0]) / l1 * r, b[1] + (a[1] - b[1]) / l1 * r], p2 = [b[0] + (c[0] - b[0]) / l2 * r, b[1] + (c[1] - b[1]) / l2 * r];
      for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p2[1]]); }
    }
    if (!closed) out.push(P[P.length - 1]); else out.push(out[0].slice());
    this.p = out; this.cum = [0];
    for (let i = 1; i < out.length; i++) this.cum.push(this.cum[i - 1] + dist2(out[i - 1][0], out[i - 1][1], out[i][0], out[i][1]));
    this.len = this.cum[this.cum.length - 1]; this.closed = closed;
  }
  at(s) {
    if (this.closed) { s %= this.len; if (s < 0) s += this.len; } else s = clamp(s, 0, this.len - .001);
    let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi], L = (this.cum[hi] - this.cum[lo]) || 1e-6, t = (s - this.cum[lo]) / L;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz, h: Math.atan2(dx, dz) };
  }
  atTo(s, o) { /* at(), written into o (x, z, h): no new object per call */
    if (this.closed) { s %= this.len; if (s < 0) s += this.len; } else s = clamp(s, 0, this.len - .001);
    let lo = 0, hi = this.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi], L = (this.cum[hi] - this.cum[lo]) || 1e-6, t = (s - this.cum[lo]) / L; o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.h = Math.atan2((b[0] - a[0]) / L, (b[1] - a[1]) / L); return o; }
  curv(s) { const a = this.at(s - 7), b = this.at(s + 7); return Math.abs(angWrap(b.h - a.h)); }
}
