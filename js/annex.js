'use strict';
// ======================================================================
//  Helix Café (in the main building, off the main corridor) and the
//  campus brand system.
// ======================================================================
const INTERACTS = []; // world interactables {x,y,z,label,act,r,cond}
function addInteract(x, y, z, label, act, o) { const it = Object.assign({ x, y, z, label, act, r: 2.2 }, o || {}); INTERACTS.push(it); return it; }

function makeCafeTextures() {
  TEX.menu = ctex(512, 320, (x, w, h) => {
    x.fillStyle = '#1d2b2a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c230'; x.font = '700 40px "Barlow Condensed", Arial'; x.fillText('HELIX CAFÉ', 24, 52);
    x.font = '500 22px Barlow, Arial'; x.fillStyle = '#e8efe9';
    [['Fresh coffee', '$2'], ['Fizz cola (can)', '$4'], ['Belgian waffles', '$5'], ['Bacon & eggs plate', '$6'], ['Filtered water', 'free']].forEach(([a, b], i) => { x.fillText(a, 28, 104 + i * 40); x.textAlign = 'right'; x.fillText(b, w - 28, 104 + i * 40); x.textAlign = 'left'; });
    x.fillStyle = '#9fb3ad'; x.font = '500 16px Barlow, Arial'; x.fillText('Paid from your monthly allowance · Have a safe shift', 28, h - 20);
  });
  TEX.soda = ctex(128, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d0262b'); g.addColorStop(1, '#7c1014'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '800 34px "Barlow Condensed", Arial'; x.save(); x.translate(w / 2 + 12, h / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('FIZZ', 0, 0); x.restore(); x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) x.fillRect(12, 18 + i * 36, 22, 26); x.fillStyle = '#111'; x.fillRect(w - 34, h - 70, 22, 40); });
}

// ---------- Helix Café: the old break room off the main corridor (x -20..-10, z 12..24) ----------
const CAFE_TABLES = [[-15.25, 19.5], [-11.9, 19.5], [-17.6, 15.6], [-12.6, 15.6]];
function buildCafe() {
  makeCafeTextures();
  ceilingLights(-20, 12, -10, 24, 4);
  sbox(-15, -.09, 18, 9.7, .1, 11.65, MAT.wood, false, 2); // warm oak floor
  // servery counter along the front wall, staff stand behind it
  sbox(-15, 0, 22.5, 7.6, .92, .8, MAT.wood, { cover: true }); sbox(-15, .92, 22.5, 7.8, .05, .95, MAT.black, false);
  sbox(-15.8, 1.3, 22.2, 5.6, .02, .4, MAT.glass, false); for (let x = -18.5; x <= -13.1; x += 1.8) sbox(x, .97, 22.05, .03, .35, .03, MAT.chrome, false);
  const tray = (x, col, n) => { sbox(x, .97, 22.6, 1.1, .06, .5, MAT.steel, false); for (let i = 0; i < n; i++) sgeo(new THREE.SphereGeometry(.06, 8, 6), col, x - .42 + i * .14, 1.03, 22.6 + rand(-.13, .13), 0, 0, 0, 1, .45, 1); };
  tray(-16.6, lam(0xf3d34a), 7); tray(-14.2, lam(0x6d9a3a), 7);
  for (const x of [-18.2, -17.6]) { sgeo(new THREE.CylinderGeometry(.2, .2, .11, 16), MAT.black, x, 1.02, 22.7); sgeo(new THREE.CylinderGeometry(.19, .19, .03, 16), lam(0xc9933f), x, 1.09, 22.7); } // waffle irons
  sbox(-15.4, .97, 22.7, 1.1, .05, .5, MAT.dark, false); for (let i = 0; i < 3; i++) { sgeo(new THREE.CylinderGeometry(.07, .07, .012, 12), MAT.white, -15.75 + i * .35, 1.03, 22.7); sgeo(new THREE.SphereGeometry(.033, 8, 6), lam(0xf2c230), -15.75 + i * .35, 1.04, 22.7); } // griddle with eggs
  for (let i = 0; i < 4; i++) sbox(-15.6 + i * .12, 1.025, 22.5, .1, .01, .035, lam(0x8b2a1c), false); // bacon
  sbox(-12.2, .97, 22.7, .5, .6, .45, MAT.dsteel, false); sbox(-12.2, 1.4, 22.47, .36, .1, .02, MAT.glow, false); // espresso machine
  for (let i = 0; i < 6; i++) sgeo(new THREE.CylinderGeometry(.04, .032, .09, 10), MAT.white, -11.75 + (i % 3) * .12, 1.01, 22.4 + Math.floor(i / 3) * .13);
  // menu boards either side of the front window, café sign above it
  for (const x of [-18.6, -11.4]) plane(TEX.menu, x, 2.2, 23.76, Math.PI, 2.0, 1.25, true);
  sign('HELIX CAFÉ', -15, 3.08, 23.76, Math.PI, 3.2, .38, '#1d2b2a', '#f2c230');
  // soda machines on the west wall, water cooler on the east wall
  for (const z of [18.8, 17.7]) { sbox(-19.4, 0, z, .9, 1.95, 1.0, MAT.red, true); plane(TEX.soda, -18.94, 1.0, z, Math.PI / 2, .85, 1.75, true); }
  sgeo(new THREE.CylinderGeometry(.14, .14, .4, 12), MAT.glass, -10.45, 1.3, 13.2); sbox(-10.45, 0, 13.2, .35, 1.1, .35, MAT.white, true);
  sgeo(new THREE.BoxGeometry(1.6, .9, .05), MAT.black, -10.2, 1.9, 18, 0, -Math.PI / 2); // TV
  // round tables, chairs and pendant lamps
  for (const [tx, tz] of CAFE_TABLES) {
    if (!placeProp('cafetable', tx, 0, tz, rand(0, TAU))) { sgeo(new THREE.CylinderGeometry(.6, .6, .04, 20), MAT.desk, tx, .74, tz); sgeo(new THREE.CylinderGeometry(.05, .05, .72, 8), MAT.chrome, tx, .37, tz); sgeo(new THREE.CylinderGeometry(.3, .3, .02, 12), MAT.black, tx, .01, tz); }
    solid(tx - .45, 0, tz - .45, tx + .45, .75, tz + .45, { cover: true });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, cx = tx + Math.sin(a) * .95, cz = tz + Math.cos(a) * .95; if (!placeProp('cafechair', cx, 0, cz, a + Math.PI)) chairAt(cx, 0, cz, a + Math.PI); }
    sgeo(new THREE.CylinderGeometry(.005, .005, .9, 4), MAT.black, tx, H - .45, tz); sgeo(new THREE.CylinderGeometry(.08, .26, .24, 18, 1, true), MAT.dark, tx, H - 1.0, tz); sgeo(new THREE.CircleGeometry(.22, 16), MAT.lamp, tx, H - 1.12, tz, Math.PI / 2);
  }
  sgeo(new THREE.CylinderGeometry(.12, .12, .02, 14), MAT.white, -12.6, .77, 15.6); sgeo(new THREE.CylinderGeometry(.035, .03, .12, 10), MAT.red, -17.4, .82, 15.7);
  placeProp('register', -13.7, .97, 22.65, Math.PI); placeProp('microwave', -18.95, .97, 22.75, Math.PI); placeProp('wetsign', -14.2, 0, 13.6, .6);
  // things to buy
  addInteract(-18.9, 1.1, 18.25, 'Buy a Fizz cola — $4', () => buyFood('soda'), { r: 2 });
  addInteract(-12.2, 1.2, 22.3, 'Buy a coffee — $2', () => buyFood('coffee'), { r: 2 });
  addInteract(-17.9, 1.1, 22.3, 'Buy waffles — $5', () => buyFood('waffles'), { r: 2 });
  addInteract(-15.4, 1.1, 22.3, 'Buy a bacon & eggs plate — $6', () => buyFood('bacon'), { r: 2 });
}

// ---------- Helix brand system across the campus ----------
function helixLogoTex(bg, fg, sub) {
  return ctex(512, 256, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.lineWidth = 9; x.lineCap = 'round';
    for (let i = 0; i < 2; i++) { x.strokeStyle = i ? '#f2c230' : fg; x.beginPath(); for (let t = 0; t <= 60; t++) { const yy = 34 + t * 3.1, xx = 92 + Math.sin(t / 60 * TAU * 1.5 + i * Math.PI) * 40; t ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
    x.strokeStyle = fg; x.lineWidth = 3; for (let t = 4; t < 60; t += 6) { const yy = 34 + t * 3.1, a = Math.sin(t / 60 * TAU * 1.5) * 40; x.beginPath(); x.moveTo(92 + a, yy); x.lineTo(92 - a, yy); x.stroke(); }
    x.fillStyle = fg; x.font = '800 92px "Barlow Condensed", Arial'; x.fillText('HELIX', 168, 140); x.font = '500 24px Barlow, Arial'; x.globalAlpha = .8; x.fillText(sub || 'Science that protects people.', 172, 184); x.globalAlpha = 1;
  });
}
function posterTex(title, body, col) {
  return ctex(256, 384, (x, w, h) => {
    x.fillStyle = '#f4f2ea'; x.fillRect(0, 0, w, h); x.fillStyle = col; x.fillRect(0, 0, w, 120); x.fillStyle = '#fff'; x.font = '800 34px "Barlow Condensed", Arial';
    title.split('\n').forEach((l, i) => x.fillText(l, 18, 50 + i * 36)); x.fillStyle = '#26303a'; x.font = '500 19px Barlow, Arial';
    let y = 160; for (const para of body) { const words = para.split(' '); let line = ''; for (const wd of words) { if (x.measureText(line + wd).width > w - 36) { x.fillText(line, 18, y); y += 25; line = ''; } line += wd + ' '; } x.fillText(line, 18, y); y += 36; }
    x.fillStyle = '#13202b'; x.fillRect(0, h - 44, w, 44); x.fillStyle = '#f2c230'; x.font = '700 20px "Barlow Condensed", Arial'; x.fillText('HELIX · Biocontainment Institute', 18, h - 16);
  });
}
const FLAGS = [];
function brandCampus() {
  // backlit logo panel + tagline in the lobby
  const logo = helixLogoTex('#13202b', '#f1efe6');
  sbox(-6, 2.4, 12.3, 2.3, 1.14, .06, MAT.glow, false); plane(logo, -6, 2.97, 12.36, 0, 2.1, 1.05, true); // above the left window (glass tops out at 2.3 m)
  // etched logo band over the entrance (inside and out)
  const etch = helixLogoTex('rgba(230,236,240,.0)', '#e6ecf0', 'Biocontainment Institute');
  { const m = plane(etch, 0, 2.78, 24.42, 0, 1.8, .9, true); m.material.transparent = true; } // outside only: the inside wall above the doors carries the EXIT sign
  // mission / safety posters along the main corridor
  const posters = [['OUR\nMISSION', ['Find the next pandemic before it finds us.', 'Every vial in the vault is a vaccine that does not exist yet.'], '#1e5f8a'],
    ['BADGE IN.\nBADGE OUT.', ['No tailgating. No exceptions.', 'If someone follows you through a door, stop and call Security: ext. 2200.'], '#b9312b'],
    ['SEE SOMETHING?\nSAY SOMETHING.', ['Unfamiliar vehicle idling outside? Someone photographing the gate?', 'Tell Security at the front desk or call ext. 2200.'], '#3f6a4a'],
    ['HUNGRY?', ['Helix Café is right off the main corridor, next to the Armory.', 'Waffles $5. Coffee $2. Fizz $4.'], '#c98a1a']];
  const spots = [[-9, 1.75, 11.83, Math.PI], [3.1, 1.75, 11.83, Math.PI], [-11, 1.75, 8.17, 0], [11, 1.75, 8.17, 0]]; // clear wall between doors and windows
  posters.forEach(([t, b, c], i) => { const [x, y, z, r] = spots[i]; sbox(x, y - .62, z + (r ? -.01 : .01), .74, 1.06, .02, MAT.frame, false); plane(posterTex(t, b, c), x, y - .1, z + (r ? -.025 : .025), r, .68, 1.0); });
  campusProps();
  // three flagpoles by the monument
  const flagT = [helixLogoTex('#13202b', '#f1efe6', ' '), helixLogoTex('#f1efe6', '#13202b', ' '), ctex(256, 128, (x, w, h) => { x.fillStyle = '#1e5f8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c230'; x.fillRect(0, h * .42, w, h * .16); x.fillStyle = '#fff'; x.beginPath(); x.arc(56, 64, 26, 0, TAU); x.fill(); })];
  [-22.5, -20, -17.5].forEach((x, i) => {
    sgeo(new THREE.CylinderGeometry(.05, .07, 9, 10), MAT.chrome, x, 4.5, 41.4); sgeo(new THREE.SphereGeometry(.09, 10, 8), MAT.chrome, x, 9.05, 41.4); sgeo(new THREE.CylinderGeometry(.3, .35, .3, 12), MAT.granite, x, .15, 41.4);
    const geo = new THREE.PlaneGeometry(2.1, 1.1, 12, 4); geo.translate(1.05, 0, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagT[i], side: THREE.DoubleSide, roughness: .8 })); m.position.set(x + .06, 8.35, 41.4); scene.add(m); FLAGS.push({ m, base: geo.attributes.position.array.slice(), ph: i * 1.3 });
  });
}
// ---------- real-world models around the institute grounds ----------
function campusProps() {
  // covered cars parked in the front lot
  for (const [x, r] of [[-19.6, 0], [26.2, Math.PI]]) if (placeProp('carcover', x, 0, 33.2, r)) solid(x - .9, 0, 31, x + .9, 1.4, 35.4, { cover: true, car: true });
  // CCTV on every corner of the building and over the entrance
  for (const [x, z, r] of [[32.3, 24.3, Math.PI / 4], [-32.3, 24.3, -Math.PI / 4], [32.3, -34.3, 3 * Math.PI / 4], [-32.3, -34.3, -3 * Math.PI / 4], [3.2, 24.5, .5], [-3.2, 24.5, -.5]]) placeProp('cam', x, 3.35, z, r);
  // security floodlights on the facades
  for (const x of [-27.5, -21, 21, 27.5]) placeProp('seclight', x, 2.75, 24.57, 0);
  for (const x of [-20, 0, 20]) placeProp('seclight', x, 2.75, -34.57, Math.PI);
  // rooftop condensers
  for (const [x, z] of [[-24, -26], [-12, -26], [12, -26], [24, -26], [-20, -12], [20, -12]]) placeProp('aircon', x, 8.95, z, 0, 1.3);
  // loading dock with roll-up doors at the back, utility cabinets in the back yard
  if (placeProp('shutter', 4, 0, -34.52, Math.PI)) sbox(4, -.08, -35.6, 4, .1, 2, MAT.concrete, false, 2);
  for (const [x, k] of [[25.6, 'ubox2'], [27.2, 'ubox1'], [28.3, 'ubox1']]) if (placeProp(k, x, 0, -35.9, Math.PI)) solid(x - .5, 0, -36.2, x + .5, 1.12, -35.6);
  // hedges along the inside of the front fence
  for (const x of [-31, -27, -23, -19, -15, -11, 11, 15, 19, 23, 27, 31]) placeProp('hedge', x, 0, 36.3, Math.random() < .5 ? 0 : Math.PI, [.6, .55, .5]);
  // wet-floor sign in the main corridor
  placeProp('wetsign', -3.3, 0, 10.5, 2.4);
}
function updateFlags(t) {
  for (const f of FLAGS) { const p = f.m.geometry.attributes.position, b = f.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 4 + f.ph) * .14 * (x / 2.1); } p.needsUpdate = true; }
}
