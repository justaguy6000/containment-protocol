'use strict';
// ======================================================================
//  CONTAINMENT PROTOCOL — game logic
// ======================================================================
let G = null, D = DIFFS.normal;
const P = { x: 5, z: 17.4, y: 0, vy: 0, yaw: Math.PI, pitch: 0, crouch: 0, hp: 100, stam: 100, alive: true, moving: false, sprinting: false,
  inCar: null, team: 'player', isPlayer: true, lookOff: 0, fireCd: 0, reloadT: 0, bloom: 0, lastHurt: -9, stamCd: 0, kick: 0, healT: 0, ads: 0, bob: 0, swapT: 0 };
const CLOCK = new THREE.Clock();
let vmScene, vmCam, VM, VMmuzzle;
const NPC = {};
let PCAR = null; const SUVS = [], CONVOY = [], TRAFFIC = [], BACKUP_CARS = [], CRUMBS = [];
let JAM_S = 0; const PURSUERS = []; let HELI = null;

// ---------------------------------------------------------------- crew
const CREW_DEF = [
  { key: 'haynes', name: 'Sgt. Ray Haynes', title: 'Armorer', look: 'armorer', x: -26, z: 19.4, h: Math.PI, kind: 'armorer', weapon: 'pistol', pose: 'cross', app: { avatar: 'Military_Male_04',  fem: false, skin: 0xe0ac86, hair: 0x4a3322, style: 'buzz', beard: true, glasses: false } },
  { key: 'ramirez', name: 'Officer Luis Ramirez', title: 'Security officer', look: 'guard', x: -6, z: 10, h: Math.PI / 2, kind: 'guard', weapon: 'pistol', patrol: [[-29, 10], [29, 10]], app: { avatar: 'Security_Male_01',  fem: false, skin: 0xc68a62, hair: 0x1c140e, style: 'short', beard: false, glasses: false } },
  { key: 'okafor', name: 'Officer Grace Okafor', title: 'Security officer', look: 'guard', x: -16.2, z: 19.5, h: Math.PI / 2, kind: 'guard', weapon: 'pistol', sit: true, app: { avatar: 'Security_Female_01',  fem: true, skin: 0x5a3825, hair: 0x111111, style: 'bun', glasses: false } },
  { key: 'bishop', name: 'Officer Dale Bishop', title: 'CCTV operator', look: 'guard', x: 24, z: 21.3, h: 0, kind: 'guard', weapon: 'pistol', sit: true, pose: 'type', app: { avatar: 'Security_Male_01',  fem: false, skin: 0xf1c9a5, hair: 0x9a8a78, style: 'side', beard: false, glasses: true } },
  { key: 'whitfield', name: 'Dana Whitfield', title: 'Operations manager', look: 'manager', x: 11.45, z: 16.8, h: Math.PI / 2, kind: 'manager', sit: true, pose: 'type', app: { avatar: 'Business_Female_01',  fem: true, skin: 0xe0ac86, hair: 0x6b4a2b, style: 'bob', glasses: false } },
  { key: 'voss', name: 'Dr. Elias Voss', title: 'Institute director', look: 'director', x: 16.5, z: 21.75, h: Math.PI, kind: 'boss', sit: true, pose: 'type', app: { avatar: 'Business_Male_04',  fem: false, skin: 0xf1c9a5, hair: 0xc9c3b8, style: 'side', beard: true, glasses: true } },
  { key: 'nair', name: 'Priya Nair', title: 'Visitor reception', look: 'reception', x: -3, z: 20.5, h: 0, kind: 'sci', pose: 'cross', app: { avatar: 'Business_Female_02',  fem: true, skin: 0x9c6644, hair: 0x111111, style: 'long', glasses: false } },
  { key: 'chen', name: 'Dr. Mei Chen', title: 'Senior virologist', look: 'sci', x: -26, z: -.75, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Female_02',  fem: true, skin: 0xe0ac86, hair: 0x111111, style: 'pony', glasses: true } },
  { key: 'reyes', name: 'Dr. Tomás Reyes', title: 'Virologist', look: 'sci', x: -18, z: -3.35, h: 0, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Male_03',  fem: false, skin: 0xc68a62, hair: 0x2e2118, style: 'short', beard: true, glasses: false } },
  { key: 'okonkwo', name: 'Dr. Amara Okonkwo', title: 'Diagnostics lead', look: 'sci', x: 26, z: -.75, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Female_01',  fem: true, skin: 0x7a4c31, hair: 0x111111, style: 'bun', glasses: false } },
  { key: 'pike', name: 'Jonah Pike', title: 'Lab technician', look: 'sci', x: 18, z: -3.35, h: 0, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Male_01',  fem: false, skin: 0xf1c9a5, hair: 0xb08a55, style: 'side', beard: false, glasses: false } },
  { key: 'sorensen', name: 'Dr. Lena Sorensen', title: 'BSL-4 researcher', look: 'suit', x: -9, z: -29.1, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Female_03',  fem: true, skin: 0xf1c9a5, hair: 0xb08a55, style: 'bun' } },
  { key: 'patel', name: 'Ravi Patel', title: 'Biorepository technician', look: 'sci', x: -20, z: -22.9, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Medical_Male_03',  fem: false, skin: 0x9c6644, hair: 0x1c140e, style: 'short', beard: false, glasses: true } },
  { key: 'ortega', name: 'Lt. Marco Ortega', title: 'SWAT team leader', look: 'swat', x: 1.5, z: 17.3, y: FLOOR2, h: 0, kind: 'swat', weapon: 'rifle', pose: 'cross', app: { avatar: 'Military_Male_02', fem: false } },
  { key: 'swat2', name: 'Ofc. Dana Kim', title: 'SWAT operator', look: 'swat', x: -.6, z: 21.0, y: FLOOR2, h: Math.PI, kind: 'swat', weapon: 'rifle', sit: true, app: { avatar: 'Police_Female_01', fem: true } },
  { key: 'swat3', name: 'Ofc. Ben Walsh', title: 'SWAT operator', look: 'swat', x: 2.2, z: 21.0, y: FLOOR2, h: Math.PI, kind: 'swat', weapon: 'rifle', sit: true, app: { avatar: 'Military_Male_02', fem: false } },
  { key: 'doyle', name: 'Sam Doyle', title: 'Research intern', look: 'sci', x: -12.9, z: 21.6, h: Math.PI / 2, kind: 'sci', app: { avatar: 'Male_Adult_08',  fem: false, skin: 0xf1c9a5, hair: 0x6b4a2b, style: 'short', beard: false, glasses: false } },
];
const GREET = {
  sci: ['Morning, Officer.', 'Hey. Quiet day, I hope.', 'Hi there.', 'Oh — hello.', 'Officer.'],
  guard: ['Hey, {N}.', '{N}. All good?', 'Yo.', 'Stay sharp, {N}.'],
  manager: ['{N}. Desk. Now.', 'Is the front covered, {N}?'],
  boss: ['Good morning, Officer.', 'Ah, {N}. Keep up the good work.'],
  armorer: ['{N}.', 'Need anything from the cage?'],
};
const AIMED = { sci: ['Whoa — whoa! Point that somewhere else!', 'Hey! What are you doing?!', 'Please — put that down!', 'Are you crazy?! Lower it!'],
  guard: ['{N}. Lower your weapon. Now.', 'Hey! Muzzle discipline, {N}!', 'Point that at me again and we have a problem.'] };
const SCARED = ['Jesus! Was that a gunshot?!', 'What was that?!', 'Get down! Somebody\'s shooting!', 'Oh my God!', 'Who\'s firing?!'];
const TALK = {
  nair: { hi: 'Morning! Badge visitors in, badge visitors out. That\'s my whole life.', t: [
    ['Any visitors today?', ['Two contractors for the HVAC this afternoon. Nobody else on the list.', 'A courier tried to deliver flowers to "the virus." I sent him away.']],
    ['Seen anything odd out front?', ['There was a black SUV idling across the street yesterday. Probably nothing.', 'Somebody kept photographing the gate on Tuesday. Bishop has it on tape.']]] },
  chen: { hi: 'Officer. Don\'t touch the incubator, and we\'ll get along fine.', t: [
    ['How is the research going?', ['We finally have a stable pseudovirus for the K-7 spike. Antibody screens start next week.', 'Slowly. Science is ninety percent failed controls.']],
    ['Seen anything suspicious?', ['A "fire inspector" asked me which freezer holds the master stock. No badge. I told Whitfield.', 'Only Pike\'s lunch. It has been in the fridge since March.']],
    ['What exactly is in the vault?', ['The only live culture of K-7 in the country. Airborne, about 60 percent fatal untreated. Hence you.', 'Enough to end a city, if somebody aerosolized it. So please stay awake out there.']]] },
  reyes: { hi: 'Ah, the muscle. Hola. Coffee is in the break room, not here.', t: [
    ['How is the research going?', ['Sequencing run finished overnight. No new mutations, thank God.', 'I\'m writing a grant. It\'s the scariest thing in this building.']],
    ['Seen anything suspicious?', ['My badge got cloned last month. IT says it\'s fixed. IT always says it\'s fixed.', 'There was a van parked by the generators at 3 a.m. Night shift said it was a contractor.']],
    ['Is the vault really safe?', ['Level 4 keycard, a steel door, and you people. It should be.', 'Safe from accidents, yes. From people with guns? That\'s your department.']]] },
  okonkwo: { hi: 'Hello, Officer. Are you here to escort a sample, or to chat?', t: [
    ['How is the research going?', ['The rapid test works. Twelve minutes, ninety-eight percent sensitivity. I want a medal.', 'Validating our PCR panel against the K-7 reference. Boring. Vital.']],
    ['Seen anything suspicious?', ['Someone asked our shipping department when the next vault transfer is. Odd question.', 'Nothing in here. Out front, ask Bishop. He watches everything.']],
    ['Any advice for a guard?', ['If the alarm goes, don\'t be a hero alone. Wait for backup.', 'Know where the cover is. Our lab benches are steel-cored.']]] },
  pike: { hi: 'Oh, hey. Am I in trouble? I swear the fridge thing wasn\'t me.', t: [
    ['What are you working on?', ['Aliquoting. Four hundred tubes. Kill me now. Figuratively.', 'Calibrating pipettes. The glamour of science.']],
    ['Seen anything suspicious?', ['A guy at the bar asked me where I worked and how much the "bug" was worth. I left.', 'The back fence has a cut near the generators. I reported it, I think.']],
    ['How do I get into the vault?', ['Level 4 clearance. Even I can\'t go in. You\'d need to be a lieutenant or something.', 'You don\'t. Nobody does. That\'s the point.']]] },
  sorensen: { hi: '(muffled through the suit) Can\'t shake hands, sorry. Positive pressure.', t: [
    ['What is it like in here?', ['Hot, loud, and slow. Every move is deliberate. You get used to it.', 'Like scuba diving in a hospital.']],
    ['How dangerous is K-7?', ['R-naught near 4, airborne, survives on surfaces for days. Released downtown, it would be catastrophic.', 'Dangerous enough that if it leaves this building, we start counting bodies.']],
    ['Anything I should watch for?', ['Anyone who walks toward this room without a suit is either lost or a threat.', 'Vault extraction takes time. If someone breaks in, that\'s your window.']]] },
  patel: { hi: 'Hi. Mind the frost, the floor gets slippery.', t: [
    ['What do you keep in here?', ['Minus-eighty freezers, liquid nitrogen dewars, ten years of samples.', 'Backups of everything, except the K-7 master stock. That\'s in the vault.']],
    ['Seen anything suspicious?', ['Inventory showed one K-7 inactivated aliquot unaccounted for. Turned out to be a typo. Probably.', 'Nope. It\'s minus eighty in here. Even criminals have limits.']]] },
  doyle: { hi: 'Oh! Hi! Want some coffee? It\'s terrible, but it\'s free.', t: [
    ['How\'s the internship?', ['I mostly wash glassware. But I got to see the BSL-4 suits up close!', 'Dr. Chen yelled at me once. It was educational.']],
    ['Seen anything suspicious?', ['A guy on the bus asked if this was "the plague lab." I said no. Was that right?', 'Ramirez keeps eating my donuts. Does that count?']]] },
  ortega: { hi: null, t: [] }, swat2: { hi: 'Kim. We\'re on standby up here.', t: [['What\'s SWAT doing on site?', ['Federal requirement for a BSL-4. We\'re the on-site tactical response.', 'Waiting. It\'s ninety-nine percent waiting.']]] }, swat3: { hi: 'Walsh. Don\'t touch the rifles.', t: [['Quiet day?', ['So far. Keep it that way, Officer.']]] }, swat4: { hi: 'Grant. I open doors for a living.', t: [['Any advice?', ['If it goes loud, get to cover and call it in. We\'ll be down in under a minute.']]] }, swat5: { hi: 'Ruiz. I cover the stairwell.', t: [['Can you see the entrance from here?', ['Through the curtain wall, yes. Clean angle on the lot.']]] }, swat6: { hi: 'Becker. Checking the gear.', t: [['What\'s in the armory up here?', ['Carbines, shields, breaching tools. Not for security, sorry.']]] },
  whitfield: { hi: null, t: [] }, voss: { hi: null, t: [] }, haynes: { hi: null, t: [] }, ramirez: { hi: null, t: [] }, okafor: { hi: null, t: [] }, bishop: { hi: null, t: [] },
};

function spawnCrew() {
  for (const c of CREW_DEF) {
    const armed = c.kind === 'guard' || c.kind === 'armorer' || c.kind === 'swat';
    const a = spawnActor(Object.assign({}, c, { team: c.kind === 'swat' ? 'police' : armed ? 'guard' : 'civ', role: armed ? 'staff' : 'civ', hp: armed ? 100 : 60, maxHp: 100, speed: 3.6, sit: !!c.sit, greetCd: rand(0, 10), aimT: 0, scaredT: 0 }));
    a.home = [c.x, c.z, c.h]; a.goalY = c.y || 0; a.y = c.y || 0; NPC[c.key] = a; a.patrolI = 0; a.waitT = rand(1, 6);
  }
}

// ---------------------------------------------------------------- state
function newState(name, dk) {
  D = DIFFS[dk];
  TIMERS.length = 0; depotReset(); if (typeof INV !== 'undefined') INV.slots = [null, null, null, null, null, null]; P.outfit = 'uniform'; P.mask = false; for (const p of (typeof PICKUPS !== 'undefined' ? PICKUPS : [])) scene.remove(p.mesh); if (typeof PICKUPS !== 'undefined') PICKUPS.length = 0;
  Object.assign(WANTED, { stars: 0, hot: false, cold: false, lastSeen: 0, crime: '', seenT: 0, seen: false, lastPos: null });
  G = {
    raidAt: 90, phase: 'shift', name, dk, time: 0, money: D.money, owned: new Set(['g17']), ownedArmor: new Set(['none']), ownedHelm: new Set(['none']),
    prim: null, side: 'g17', cur: 'none', mags: { g17: 3 }, ammo: {}, armor: 'none', helmet: 'none', ifak: 0,
    awayT: 0, entranceT: 0, warned: false, cover: null, coverT: 0, coverCd: 0, patrol: false, ui: null, paused: false,
    kills: 0, shots: 0, hits: 0, spent: 0, reported: false, backupETA: null, backup2ETA: null, backupArrived: false, friendlyDeaths: 0,
    aT: 0, winAt: 300 * D.police, waves: [60, 140, 220], waveI: 0, suvT: 0, executing: 0, breached: false,
    carrier: null, caseDropped: false, casePos: null, escT: 0, chaseT: 0, inCarSince: null, beenOutside: false, slowT: 0,
    pit: 0, jamT: 0, shT: 0, sBackup: false, pickT: 0, ended: false, pendingEnd: null, subsQ: [], toastT: 0, firedRadio: false,
  };
  refill('g17');
}
function refill(id) { const w = WMAP[id]; if (!w) return; if (G.mags[id] == null) G.mags[id] = 3; G.ammo[id] = { mag: w.mag, res: G.mags[id] * w.mag }; }
const curId = () => G.cur === 'none' ? null : G.cur === 'prim' && G.prim ? G.prim : G.side;
const curW = () => WMAP[curId()] || null;
function gearWeight() { let w = AMAP[G.armor].wt + HMAP[G.helmet].wt + G.ifak * .45 + (typeof INV !== 'undefined' ? INV.weight() : 0); for (const id of [G.prim, G.side]) if (id) { const W = WMAP[id]; w += W.wt + ((G.mags[id] || 0) + 1) * W.mag * W.rw; } return w; }
function mobility() { return (P.spdMul || 1) * AMAP[G.armor].mob * HMAP[G.helmet].mob * clamp(1 - Math.max(0, gearWeight() - 5) * .012, .62, 1); }
const stamMax = () => 100 * D.stamina * (P.stamMul || 1);
const stamDrain = () => (11 + gearWeight() * 1.7) / 1.5; /* you can sprint 50% longer… */
const SPRINT = 1.62 * 1.5 - 1; /* …and 50% faster than before (2.43 times a walk) */

// ---------------------------------------------------------------- messages
function say(who, text, radio, dur) {
  const el = document.createElement('div'); el.className = 'sub' + (radio ? ' radio' : '');
  el.innerHTML = (who ? '<b>' + esc(who) + (radio ? ' · radio' : '') + '</b> ' : '') + esc(text);
  $('subs').appendChild(el); if (radio) AU.radio();
  later(((dur || 5.5) * 1000) / 1000, () => { el.classList.add('fade'); setTimeout(() => el.remove(), 800); });
  while ($('subs').children.length > 5) $('subs').firstChild.remove();
}
function toast(t, dur) { const el = $('toast'); el.textContent = t; el.classList.add('on'); G.toastT = Math.max(dur || 3.5, 1 + t.length * .045); } /* long messages stay up long enough to read */
function setObj(t) { $('obj').textContent = t; }

// ---------------------------------------------------------------- view model
let CARDH = null, VMINFO = null;
const VMS = .6;
function buildViewModel() {
  vmScene = new THREE.Scene(); vmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .01, 10);
  vmScene.add(new THREE.HemisphereLight(0xdfe8f0, 0x3a3530, .7)); const dl = new THREE.DirectionalLight(0xfff2e0, 1.4); dl.position.set(-1, 2, 1.5); vmScene.add(dl);
  const rim = new THREE.DirectionalLight(0xbfd6ff, .5); rim.position.set(2, .5, -1); vmScene.add(rim);
  if (buildWorld.env) vmScene.environment = buildWorld.env;
  VM = new THREE.Group(); VM.scale.setScalar(VMS); vmScene.add(VM);
}
function makeCardHand() {
  if (CARDH) vmScene.remove(CARDH);
  CARDH = buildCardHand(cardTexture(G.name, D.clear)); CARDH.scale.setScalar(VMS); CARDH.visible = false; vmScene.add(CARDH);
}
function setViewWeapon(id) {
  while (VM.children.length) VM.remove(VM.children[0]);
  VM.userData.light = VM.userData.light || new THREE.PointLight(0xffc070, 0, 3, 2);
  if (!id) { VMINFO = null; VMmuzzle = new THREE.Group(); VMmuzzle.visible = false; VMmuzzle.userData.t = 0; return; }
  const info = gunModel(id); VMINFO = info; VM.add(info.group);
  { const A = buildFPArms(info, OUTFITS[P.outfit || 'uniform'].sleeve), L = new THREE.Group(); A.build(VM); A.left.build(L); VM.add(L); VM.userData.left = L; }
  const fm = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .95, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  VMmuzzle = new THREE.Group(); const star = new THREE.Shape(); for (let i = 0; i < 12; i++) { const r = i % 2 ? .018 : .06, a = i / 12 * TAU; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(r, 0); }
  const sg = new THREE.ShapeGeometry(star); VMmuzzle.add(new THREE.Mesh(sg, fm)); for (const ry of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.05, .14), fm); p.rotation.set(Math.PI / 2, 0, ry); p.position.z = -.05; VMmuzzle.add(p); }
  VMmuzzle.position.fromArray(info.muzzle); VMmuzzle.position.z -= .01; VMmuzzle.visible = false; VMmuzzle.userData.t = 0; VM.add(VMmuzzle);
  VM.userData.light = VM.userData.light || new THREE.PointLight(0xffc070, 0, 3, 2); vmScene.add(VM.userData.light);
}
function startCard(d) {
  if (P.card || P.reloadT > 0) return;
  if (d.level <= 0 || G.breached) { tryDoor(d); return; }
  P.card = { d, t: 0, done: false }; AU.tone(1800, .03, 'sine', .03);
}

// ---------------------------------------------------------------- player
function playerTeamAlive() { return P.alive; }
function updatePlayer(dt) {
  const inUI = !!G.ui; const k = KEYS;
  let fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let mx = 0, mz = 0;
  if (P.stunT > 0) { P.crouch = Math.min(1, P.crouch + dt * 4); P.pitch = lerp(P.pitch, -.4, dt * 2); P.yaw += Math.sin(G.time * 40) * .004; }
  if (!inUI && !(P.stunT > 0) && !G.doorPick) { if (k.KeyW) { mx += fx; mz += fz; } if (k.KeyS) { mx -= fx; mz -= fz; } if (k.KeyD) { mx += rx; mz += rz; } if (k.KeyA) { mx -= rx; mz -= rz; } }
  const ml = Math.hypot(mx, mz); P.moving = ml > 0;
  const wantCrouch = !!(k.KeyC || k.ControlLeft || P.forceCrouch); P.crouch = clamp(P.crouch + (wantCrouch ? 5 : -5) * dt, 0, 1);
  const sm = stamMax(); P.sprinting = false;
  let spd = 4.3 * mobility() * (P.legInjured ? .58 : 1) * (G.hostage ? .45 : 1);
  if (k.ShiftLeft && P.legInjured && P.moving && !P.limpWarn) { P.limpWarn = true; toast('You can\'t sprint on that leg.', 2); }
  if (k.ShiftLeft && !P.legInjured && P.moving && k.KeyW && P.crouch < .3 && P.stam > 1 && P.reloadT <= 0) { spd *= 1 + SPRINT * (P.sprintMul || 1); P.sprinting = true; P.stam -= stamDrain() * dt; P.stamCd = .9; }
  else { P.stamCd -= dt; if (P.stamCd <= 0) P.stam += 16 * dt; }
  P.stam = clamp(P.stam, 0, sm);
  if (P.crouch > .5) spd *= .5; if (P.ads > .5) spd *= .7; spd *= P.slow == null ? 1 : P.slow; /* tased, or in the middle of a swing */
  if (ml > 0) { /* in steps of at most 20 cm: at a sprint on a slow computer one frame could carry you through a thin wall */ const st = Math.max(1, Math.ceil(spd * dt / .2)); for (let i = 0; i < st; i++) { P.x += mx / ml * spd * dt / st; P.z += mz / ml * spd * dt / st; if (i < st - 1) collideCircle(P, .34, P.y, P.y + 1.75); } P.bob += dt * Math.min(spd, 7.5) * 2.2; }
  // jump & gravity
  const gy = floorY(P.x, P.z, P.y); P.onGround = P.y <= gy + .03;
  if (k.Space && P.onGround && !inUI && P.crouch < .3 && !P.legInjured) { P.vy = 4.2; }
  P.vy -= 13 * dt; P.y += P.vy * dt;
  if (P.y <= gy) { if (P.vy < -8.5 && !CHEAT.god) { const fd = (-P.vy - 8.5) * 9; P.hp -= fd; addWound(Math.random() < .5 ? 'legL' : 'legR'); toast('You fell — that hurt.', 2); if (P.hp <= 0) killPlayer('You fell from the second floor.'); } P.y = gy; P.vy = 0; }
  collideCircle(P, .34, P.y, P.y + 1.75);
  for (const a of ACTORS) if (a.alive && !a.gone && Math.abs((a.y || 0) - P.y) < 1.6) { /* not people on another floor */ const d = dist2(P.x, P.z, a.x, a.z); if (d < .62 && d > 1e-4) { P.x += (P.x - a.x) / d * (.62 - d); P.z += (P.z - a.z) / d * (.62 - d); } }
  for (const V of VEH) if (V.g.visible && P.y - (V.y || 0) < 2.4 && P.y - (V.y || 0) > -1.7) { /* same level only */ const c = Math.cos(V.h), s = Math.sin(V.h); const lx = (P.x - V.x) * c - (P.z - V.z) * s, lz = (P.x - V.x) * s + (P.z - V.z) * c; const hw = V.w / 2 + .35, hl = V.l / 2 + .35; if (Math.abs(lx) < hw && Math.abs(lz) < hl) { const px = hw - Math.abs(lx), pz = hl - Math.abs(lz); let nlx = lx, nlz = lz; if (px < pz) nlx = Math.sign(lx) * hw; else nlz = Math.sign(lz) * hl; P.x = V.x + nlx * c + nlz * s; P.z = V.z - nlx * s + nlz * c; } }
  // weapon
  P.fireCd -= dt; P.bloom = Math.max(0, P.bloom - dt * .25);
  P.ads = clamp(P.ads + (INPUT.rdown && !inUI ? 6 : -6) * dt, 0, 1);
  if (P.swapT > 0) P.swapT -= dt;
  if (P.reloadT > 0) { P.reloadT -= dt; if (P.reloadT <= 0) finishReload(); }
  const w = curW();
  if (!inUI && INPUT.down && w && (w.auto || INPUT.clicked) && P.swapT <= 0 && !P.card) { playerFire(); }
  else if (!inUI && INPUT.clicked && !w && !P.card && !P.carry && !P.eat) punch(); /* bare hands: a click is a punch */
  INPUT.clicked = false;
  if (P.healT > 0) { P.healT -= dt; P.hp = Math.min(100, P.hp + 15 * dt); }
  // camera
  const eye = lerp(1.65, 1.05, P.crouch) - (P.kneel || 0) + (P.moving && P.onGround && VIDEO.bob ? (P.legInjured ? -Math.max(0, Math.sin(P.bob * .5)) * .09 : Math.sin(P.bob) * .035) : 0);
  camera.position.set(P.x, P.y + eye, P.z);
  P.kick *= Math.pow(.001, dt);
  camera.rotation.set(P.pitch + P.kick * .5, P.yaw, 0);
  camera.fov = lerp(VIDEO.fov, VIDEO.fov * .69, P.ads); camera.updateProjectionMatrix();
  // view model placement
  const rl = P.reloadT > 0 && w ? reloadTip(Math.min(1, (w.reload - P.reloadT) / w.reload)) : 0;
  const sw = P.moving && VIDEO.bob ? Math.sin(P.bob) * .012 * (1 - P.ads * .8) : 0, br = Math.sin(G.time * 1.6) * .002 * (1 - P.ads);
  // keycard swipe
  let ck = 0;
  if (P.card) {
    P.card.t += dt / 1.05; const t = P.card.t;
    if (!P.card.done && t >= .5) { P.card.done = true; tryDoor(P.card.d); }
    if (t >= 1) P.card = null; else ck = Math.sin(Math.min(1, t * 1.25) * Math.PI * .5) * (t > .78 ? 1 - (t - .78) / .22 : 1);
  }
  if (CARDH) {
    CARDH.visible = ck > .01;
    if (CARDH.visible) { const tap = P.card && P.card.t > .42 && P.card.t < .6 ? Math.sin((P.card.t - .42) / .18 * Math.PI) * .03 : 0;
      CARDH.position.set(lerp(-.32, -.045, ck), lerp(-.34, -.05, ck) + br, lerp(-.15, -.33, ck) - tap); CARDH.rotation.set(lerp(-.2, 1.25, ck), lerp(.5, .1, ck), lerp(.4, -.1, ck)); }
  }
  const sight = VMINFO ? VMINFO.sight : .06, pist = VMINFO && VMINFO.kind === 'pistol';
  const hipX = pist ? .125 : .12, hipY = pist ? -.125 : -.112, hipZ = pist ? -.3 : -.24;
  VM.position.set(lerp(hipX, 0, P.ads) - rl * (pist ? .05 : .075) + sw + ck * .08, lerp(hipY, -sight * VMS, P.ads) + rl * (pist ? .05 : w && w.id === 'p90' ? -.01 : .085) * (1 - .5 * rlS(.58, .72, RL.u)) - Math.abs(sw) * .5 - (P.swapT > 0 ? P.swapT * .6 : 0) - (P.sprinting ? .04 : 0) - ck * .16 + br, lerp(hipZ, pist ? -.24 : -.17, P.ads) + P.kick * .35 * (1 - P.ads * .5));
  VM.rotation.set(rl * .3 + P.kick * (2 - P.ads) + (P.sprinting ? -.35 : 0) - ck * .5, (P.sprinting ? .55 : 0) + rl * .25 + ck * .3, rl * (pist ? .45 : .3) + (P.sprinting ? .25 : 0) + ck * .2);
  VM.visible = !(G.doorPick || G.searching);
  vmCam.fov = lerp(60, 48, P.ads);
  if (VMmuzzle.visible) { VMmuzzle.userData.t -= dt; if (VMmuzzle.userData.t <= 0) { VMmuzzle.visible = false; VM.userData.light.intensity = 0; } }
  updateAimAt(dt);
  if (HANDSUP) { P.handsT = Math.max(0, (P.handsT || 0) - dt); HANDSUP.visible = P.handsT > 0; if (HANDSUP.visible) { HANDSUP.position.set(0, lerp(-.4, 0, Math.min(1, (2.2 - P.handsT) / .4, P.handsT / .4)), 0); VM.visible = false; } }
  if (P.y <= 0 && !G.beenOutside && !inBuilding(P.x, P.z, P.y)) {}
}
function playerFire() {
  const w = curW(); if (!w) return; const A = G.ammo[w.id];
  if (P.reloadT > 0 || P.fireCd > 0 || P.sprinting || P.stunT > 0 || G.doorPick || G.searching) return;
  if (!A || A.mag <= 0) { AU.click(); P.fireCd = .25; if (A && A.res > 0) startReload(); return; }
  A.mag--; if (CHEAT.ammo) A.mag++; P.fireCd = 60 / w.rpm; G.shots++;
  const base = (1 - w.acc) * .085 * (1 - P.ads * .6) * (P.moving ? 1.6 : 1) * (P.crouch > .5 ? .75 : 1) * (!P.onGround ? 2.5 : 1);
  const spread = (base + P.bloom) * (1 + Math.min(1.2, (P.armWound || 0) * .25));
  P.bloom = Math.min(P.bloom + (1 - w.acc) * .03 + .004, .06);
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const mz = camera.localToWorld(new THREE.Vector3(.17 * (1 - P.ads), -.14, -.7));
  const n = w.pellets || 1;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (n > 1 ? .055 : spread);
    const d = dir.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    doShot(camera.position, d, w, mz);
  }
  P.kick += .02 + w.dmg * .0007 * (n > 1 ? 3 : 1); P.pitch = clamp(P.pitch + .006 + w.dmg * .00025 * (n > 1 ? 4 : 1), -1.5, 1.5); P.yaw += rand(-1, 1) * .003;
  AU.shot(.85, w.type === 'Shotgun' || id50(w) ? .6 : (w.type === 'Pistol' ? .2 : .1));
  VMmuzzle.visible = true; VMmuzzle.userData.t = .045; VMmuzzle.rotation.z = rand(0, 3); VMmuzzle.scale.setScalar(rand(.8, 1.25) * (w.type === 'Shotgun' || id50(w) ? 1.6 : w.type === 'Pistol' ? .8 : 1));
  VM.userData.light.position.set(VM.position.x, VM.position.y + .05, VM.position.z - .3); VM.userData.light.intensity = 3;
  FX.flashLight.position.copy(mz); FX.flashLight.intensity = 2.5; FX.flashT = .05;
  if (A.mag === 0 && A.res > 0) later(0.25, () => { if (P.reloadT <= 0 && G && !G.ended) startReload(); });
  if (w.type !== 'Shotgun') fxCasing(mz.x - .3 * dir.x, mz.y, mz.z - .3 * dir.z, P.yaw, !(CAL[w.cal] || {}).hg); else later(.35, () => fxCasing(P.x, camera.position.y - .2, P.z, P.yaw, 'shell')); emit('gun', mz.x, mz.y, mz.z, 3, dir.x * 1.5, .3, dir.z * 1.5, .3);
  G.lastShot = [P.x, P.z, G.time]; if (typeof firedNearCops === 'function') firedNearCops();
  if (G.phase === 'suv') beginAssault('shots');
  if (G.phase === 'shift' && !G.rogue) onDischarge();
}
const id50 = w => w.id === 'deagle' || w.id === 'scarh';
function doShot(o, d, w, mz) {
  const wr = raycast(o.x, o.y, o.z, d.x, d.y, d.z, 300);
  let best = wr.t, hitA = null, hitPart = null, hitTire = null, hitV = null;
  const vbt = vehicleBlockT(o.x, o.y, o.z, d.x, d.y, d.z, best, P.inCar ? PCAR : null), vbV = vehicleBlockT.V; if (vbt < best) best = vbt; // cars stop rounds
  for (const a of ACTORS) {
    if (!a.alive || a.gone) continue;
    const dd = dist2(o.x, o.z, a.x, a.z); if (dd > best + 1) continue;
    for (const [sx, sy, sz, r, prt] of hitSpheres(a)) { const t = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, sx, sy, sz, r); if (t > 0 && t < best) { best = t; hitA = a; hitPart = prt; } }
  }
  let hitInf = null; if (typeof infectedRayHit === 'function' && AFTER.inf.length) { const ih = infectedRayHit(o, d, best); if (ih) { best = ih.t; hitInf = ih; hitA = null; } }
  for (const V of typeof CART !== 'undefined' && CART.V && CART.V !== P.inCar ? SUVS.concat(CART.V) : SUVS) if (V.g.visible) for (const t of V.tires) {
    const p = tireWorld(V, t); const tt = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, p.x, p.y, p.z, t.r); if (tt > 0 && tt < best) { best = tt; hitTire = t; hitV = V; hitA = null; }
  }
  const hx = o.x + d.x * best, hy = o.y + d.y * best, hz = o.z + d.z * best;
  shatterAlong(o.x, o.y, o.z, d.x, d.y, d.z, best);
  tracer(mz.x, mz.y, mz.z, hx, hy, hz, 0xfff2c0);
  if (hitInf) { infectedShot(hitInf, w, d); bloodBurst(hx, hy, hz, d.x, d.y, d.z, hitInf.part === 'head' ? 2.2 : 1.2, hitInf.z_.y || 0); }
  else if (hitA) {
    const r = { dmg: 0 };
    if (CHEAT.oneshot) hitPart = 'head';
    if (hitA.team === 'robber') { Object.assign(r, CHEAT.oneshot ? (damageActor(hitA, 9999, 'player'), { dmg: 9999 }) : applyShot(hitA, hitPart, w.cal, 'player')); G.hits++; hitMarker(hitPart === 'head' && r.note !== 'helmet'); }
    else Object.assign(r, friendlyHit(hitA, hitPart, w.cal) || {});
    if (r.note === 'plate' || r.note === 'helmet' || r.note === 'vest') { puff(hx, hy, hz, 0x3a3a3a, 5, 1.8); AU.tone(1400, .05, 'square', .05); }
    else { bloodBurst(hx, hy, hz, d.x, d.y, d.z, (hitPart === 'head' ? 2.2 : 1) * ((CAL[w.cal] || {}).hg ? 1 : 1.7), hitA.y || 0); woundSpray(hx, hy, hz, d.x, d.y, d.z, hitA, w.cal); }
  } else if (hitTire) { puff(hx, hy, hz, 0x222222, 8, 2); if (hitV.golf) popTire(hitV, hitTire); else if (!hitV.slowed) { hitV.slowed = true; hitTire.m.scale.y = hitTire.m.scale.x * .72; toast('Tire hit — that SUV is crippled (60% slower)'); hitMarker(false); } }
  else if (best === vbt || carBehind(wr, best, hx, hz)) { const cv = best === vbt ? vbV : carBehind.V; if (cv) carShotRay(cv, o, d, hx, hy, hz); else { puff(hx, hy, hz, 0xffd27a, 6, 2.2); AU.tone(rand(1800, 2600), .04, 'square', .05); } }
  else if (best < 300) {
    puff(hx, hy, hz, 0xcfc8b8, 4, 1.4);
    if (wr.box && !wr.box.glass && !wr.box.car && best === wr.t) { const n = boxNormal(wr.box, hx, hy, hz); bulletHole(hx, hy, hz, n[0], n[1], n[2], !(CAL[w.cal] || {}).hg); }
  }
}
// blood thrown onto whatever is behind the victim, and drips at their feet
function woundSpray(hx, hy, hz, dx, dy, dz, a, cal) {
  const rifle = !(CAL[cal] || {}).hg, reach = rifle ? 2.8 : 1.6;
  const r = raycast(hx + dx * .35, hy + dy * .35, hz + dz * .35, dx, dy, dz, reach);
  if (r.box && !r.box.glass) { const t = r.t + .35, px = hx + dx * t, py = hy + dy * t, pz = hz + dz * t, n = boxNormal(r.box, px, py, pz); if (n[1] === 0) bloodSplat(px, py, pz, n[0], n[1], n[2], rand(.35, .6) * (rifle ? 1.3 : 1), 'spray', dx, dz); else bloodSplat(px, py, pz, 0, 1, 0, rand(.3, .5), 'drip'); }
  const fy = floorY(a.x, a.z, a.y || 0); for (let i = 0; i < (rifle ? 3 : 2); i++) bloodSplat(a.x + dx * rand(.2, 1) + rand(-.25, .25), fy + .004, a.z + dz * rand(.2, 1) + rand(-.25, .25), 0, 1, 0, rand(.12, .3), 'drip');
  a.bleeding = Math.max(a.bleeding || 0, rifle ? 1 : .6);
}
function shatter(pn, x, y, z) {
  if (pn.broken) return; pn.broken = true; pn.mesh.visible = false;
  const b = pn.box; if (b.y0 < .4 && b.y1 > 1.9) b.off = true; // a full-height pane leaves an opening you can step through
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  for (let i = 0; i < 26; i++) puff(lerp(b.x0, b.x1, Math.random()), lerp(b.y0, b.y1, Math.random()), lerp(b.z0, b.z1, Math.random()), 0xcfe6f0, 1, 2.2);
  puff(x, y, z, 0xffffff, 8, 3);
  const vol = clamp(1 - dist2(P.x, P.z, cx, cz) / 60, .03, .7);
  for (let i = 0; i < 7; i++) AU.tone(rand(2600, 7000), rand(.05, .14), i % 2 ? 'square' : 'triangle', vol * .12, i * .025 + Math.random() * .03);
  AU.tone(180, .2, 'sawtooth', vol * .08);
}
function shatterAlong(ox, oy, oz, dx, dy, dz, maxT) {
  for (const pn of PANES) { if (pn.broken || !pn.box) continue; const t = rayBox(ox, oy, oz, dx, dy, dz, pn.box); if (t >= 0 && t < maxT) shatter(pn, ox + dx * t, oy + dy * t, oz + dz * t); }
}
function hitMarker(head) { const h = $('hitm'); h.className = head ? 'on head' : 'on'; laterCancel(hitMarker.t); hitMarker.t = later(0.12, () => h.className = ''); }
function startReload() { const w = curW(); if (!w) return; const A = G.ammo[w.id]; if (!A || P.reloadT > 0 || A.res <= 0 || A.mag >= w.mag) return; P.reloadT = w.reload; }
function finishReload() { const w = curW(); if (!w) return; const A = G.ammo[w.id]; const need = w.mag - A.mag, take = Math.min(need, A.res); A.mag += take; A.res -= take; }
function switchWeapon(slot) {
  if (slot === 'prim' && !G.prim) { toast('No primary weapon — buy one at the armory'); return; }
  if (slot === 'none' && G.cur !== 'none') toast('Weapon holstered — hands empty', 1.6);
  if (G.cur === slot) return; G.cur = slot; P.reloadT = 0; P.swapT = .35; setViewWeapon(curId());
}
const WOUND_REG = { head: [60, 24, 13], torso: [60, 72, 22], armL: [96, 80, 9], armR: [24, 80, 9], legL: [74, 160, 11], legR: [46, 160, 11] };
function addWound(reg) {
  P.wounds = P.wounds || { head: [], torso: [], armL: [], armR: [], legL: [], legR: [] };
  const [cx, cy, r] = WOUND_REG[reg], h = reg.startsWith('leg') ? 42 : reg.startsWith('arm') ? 34 : reg === 'torso' ? 34 : 6;
  P.wounds[reg].push([cx + rand(-r * .6, r * .6), cy + rand(-h, h), rand(3, 6)]); P.woundFlash = 1; P.woundReg = reg;
  const legs = P.wounds.legL.length + P.wounds.legR.length, arms = P.wounds.armL.length + P.wounds.armR.length;
  if (legs >= 5 && !P.legInjured) {
    P.legInjured = true; toast('Your legs are shot up — you can\'t sprint!', 4);
    say(G.name, 'I\'m hit! I\'m hit in the leg — I can\'t run! I need help over here!', true, 6);
    try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance('I\'m hit! I need help! Officer down!'); u.rate = 1.15; u.pitch = .85; u.volume = .9; speechSynthesis.speak(u); } } catch (e) {}
    G.helpT = 25; later(1.5, () => G && !G.ended && say('Dispatch', `Copy, ${G.name}, officer down — units are moving to your position. Stay in cover!`, true));
  }
  P.armWound = arms;
}
function damagePlayer(dmg, src) {
  if (CHEAT.god) return;
  if (!P.alive || G.ended || G.arrest) return;
  const r = Math.random(); let d, reg;
  if (r < .12) { d = dmg * 2 * (1 - HMAP[G.helmet].prot); reg = 'head'; }
  else if (r < .62 || (P.inCar && r < .85)) { d = dmg * (1 - AMAP[G.armor].prot); reg = 'torso'; }
  else if (r < .8) { d = dmg * .6; reg = Math.random() < .5 ? 'armL' : 'armR'; }
  else { d = dmg * .7; reg = Math.random() < .5 ? 'legL' : 'legR'; }
  addWound(reg);
  if (P.inCar) d *= .55;
  if (P.armBonus) d *= 1 - P.armBonus; /* hazmat suit */
  P.hp -= d; P.lastHurt = G.time; AU.hurt();
  const v = $('vign'); v.style.opacity = clamp(.35 + d / 60, 0, .9); laterCancel(damagePlayer.t); damagePlayer.t = later(0.26, () => v.style.opacity = 0);
  if (P.hp <= 0) { P.hp = 0; P.alive = false; killPlayer(src && src.reason || 'You were shot and killed in the line of duty.'); }
}
function killPlayer(reason) { P.alive = false; G.deathReason = reason; endGame('lose', { mode: 'dead', reason }, 1.6); }
function useIFAK() { if (G.ifak <= 0 || (P.hp >= 100 && !P.legInjured) || P.healT > 0) return; G.ifak--; P.healT = 3; toast(P.legInjured ? 'Tourniquet and pressure dressing on the leg…' : 'Applying trauma kit…', 2.5); if (P.legInjured) later(3.0, () => { if (P.wounds) { P.wounds.legL.splice(0, 2); P.wounds.legR.splice(0, 2); } if (P.wounds && P.wounds.legL.length + P.wounds.legR.length < 5) { P.legInjured = false; toast('Bleeding controlled — you can move faster again.', 3); } }); }

// ---------------------------------------------------------------- doors
function updateDoors(dt) {
  for (const d of DOORS) {
    if (d.target) { d.hold -= dt; }
    let near = false;
    for (const a of ACTORS) { if (!a.alive || a.gone || Math.abs((a.y || 0)) > 1) continue; const ad = dist2(a.x, a.z, d.x, d.z);
      const ahead = a.moveSpd > .3 && ad < 3.2 && a.path && a.path[0] && dist2(a.path[0][0], a.path[0][1], d.x, d.z) < ad + .5;
      if (ad < 1.7 || ahead) { near = true; if (!d.locked) openDoor(d, a.x, a.z, 1.4); } }
    const pd = dist2(P.x, P.z, d.x, d.z);
    if (pd < 1.4 && d.open > .1) near = true;
    if (!d.locked && (d.auto || (G && G.breached && d.level < 9)) && pd < (d.auto ? 3.2 : 1.8)) { if (d.auto && d.open < .05 && inBuilding(P.x, P.z, P.y) && G && G.phase === 'shift') warnExit(); openDoor(d, P.x, P.z, 1); }
    if (d.target && d.hold <= 0 && !near) d.target = 0;
    const prev = d.open; if (d.swing) { doorSwing(d, dt); } else { const sp = d.burst ? 7 : d.slow ? .7 : d.heavy ? .55 : d.auto ? 2.4 : 1.7; d.open = clamp(d.open + (d.target ? sp : -sp * .8) * dt, 0, 1); if (d.open >= 1) { d.burst = false; d.slow = false; }
    if (prev !== d.open) updateDoorMesh(d); }
    for (const m of d.ledMats) m.color.setHex(d.open > .05 || d.level === 0 ? 0x30ff60 : d.denied > 0 ? 0xff9a20 : 0xff3030);
    if (d.denied > 0) d.denied -= dt;
  }
}
function tryDoor(d) {
  if (d.locked) { return false; }
  if (d.level <= D.clear + (G.clearBonus || 0) || G.breached) { openDoor(d, P.x, P.z, 4); AU.ok(); return true; }
  d.denied = .8; AU.no(); toast(`Access denied — ${d.name} requires clearance level ${d.level}. You are level ${D.clear + (G.clearBonus || 0)}.`); return false;
}

// ---------------------------------------------------------------- interaction
function findInteract() {
  if (G.ui || !P.alive || G.doorPick) return null;
  if (typeof FLY !== 'undefined' && FLY.on) return { label: 'Get out of the plane', act: flyExit };
  if (P.inCar) return { label: 'Exit vehicle', act: exitCar };
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  let best = null, bs = -1;
  const consider = (x, y, z, maxD, obj) => {
    const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z, L = Math.hypot(dx, dy, dz);
    if (L > maxD) return; const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / L; if (dot < .8) return;
    const score = dot - L * .02; if (score > bs) { bs = score; best = obj; }
  };
  for (const a of ACTORS) if (a.alive && !a.gone && (TALK[a.key] ? G.phase !== 'assault' && !G.rogue && !a.fleeing : canChat(a))) consider(a.x, (a.y || 0) + (a.downed ? .4 : 1.5), a.z, 3, { label: a.downed ? 'Help ' + (a.role === 'ped' ? 'the injured person' : a.name) : 'Talk to ' + (a.role === 'ped' ? 'passer-by' : a.name), act: () => openTalk(a) });
  for (const p of PICKUPS) consider(p.x, p.y + .2, p.z, 2.2, { label: `Pick up ${itemName(p.it)} (${itemWt(p.it).toFixed(1)} kg)`, act: () => takePickup(p) });
  if (PCAR && !G.arrest) consider(PCAR.x, 1, PCAR.z, 4.5, { label: PCAR.golf ? 'Drive the golf cart' : PCAR.stolen || PCAR.rented ? 'Get in your car' : 'Get in your patrol car', act: enterCar });
  if (G.droppedGun && !G.arrest) { const g = G.droppedGun.position; consider(g.x, .2, g.z, 3, { label: 'Pick up your weapon', act: pickupGun }); }
  if (G.phase === 'track') consider(26, 1.2, 22.2, 3.5, { label: 'Use CCTV console — trace the SUVs', act: openCCTV });
  else consider(26, 1.2, 22.2, 2.8, { label: 'CCTV console', act: () => toast('All cameras nominal. Bishop has the feeds.') });
  const sd = SAFEHOUSE.door;
  if (G.phase === 'safehouse') consider(sd.x, 1.2, sd.z, 2.8, { label: 'Hold E — pick the lock', hold: true });
  for (const it of INTERACTS) if (!it.cond || it.cond()) consider(it.x, it.y, it.z, it.r, it.dyn ? { label: it.dyn(), act: it.act } : it);
  for (const d of DOORS) {
    if (d.locked || d.auto) continue;
    // only the institute's doors have badge readers; everything else in the city is an ordinary door you push open (or pull shut)
    const badge = !d.noReader && !d.styled && (inBuilding(d.x, d.z, 0) || d.level > 0);
    if (d.open > .6) { if (!badge && !d.exit) consider(d.x, 1.3, d.z, 2.4, { label: 'Close the door', act: () => doorUse(d, true) }); continue; }
    consider(d.x, 1.3, d.z, 2.4, { label: d.exit ? 'Push bar — ' + d.name : badge ? `Badge in — ${d.name}${d.level ? ' (L' + d.level + ')' : ''}` : (d.name && d.name !== 'Door' && !/^\d+$/.test(d.name) ? 'Open — ' + d.name : 'Open the door'), act: () => d.exit ? (warnExit(), openDoor(d, P.x, P.z, 3)) : badge ? startCard(d) : doorUse(d) });
  }
  if (!P.inCar && !G.arrest) { const V = carNear(); if (V) consider(V.x, 1.2, V.z, 3.4, { label: carLabel(V), act: () => carMenu(V) }); }
  if (typeof lifeConsider === 'function') lifeConsider(consider);
  if (!best && P.carry) best = { label: 'Put down the extinguisher', act: dropExt };
  return best;
}

// ---------------------------------------------------------------- UI panels
function openUI(name) { G.ui = name; try { document.exitPointerLock(); } catch (e) {} }
function closeUI() { G && (G.shopMul = 1); for (const id of ['dlg', 'radio', 'armory', 'mapov', 'cctv', 'perfdlg']) $(id).hidden = true; if ($('cheats')) $('cheats').hidden = true; if ($('inv')) $('inv').hidden = true; G.ui = null; G.talkTo = null; lockPointer(); }
function lockPointer() { const c = $('c'); try { const r = c.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }

function dlg(name, text, opts) {
  openUI('dlg'); $('dlg').hidden = false; $('dname').textContent = name; $('dtext').textContent = text;
  $('dopts').innerHTML = opts.map((o, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${esc(o[0])}</button>`).join('');
  dlg.opts = opts;
}
function dlgPick(i) { const o = dlg.opts && dlg.opts[i]; if (!o) return; AU.click(); o[1](); }
function openTalk(a) {
  if (!TALK[a.key] || a.downed) { genericTalk(a); return; }
  const k = a.key, T = TALK[k], N = G.name; if (a.sitK < .5) a.h = Math.atan2(P.x - a.x, P.z - a.z); G.talkTo = a; a.moveSpd = 0; a.path.length = 0; a.talkHold = 3;
  const bye = ['Goodbye.', closeUI];
  const line = (q, pool) => [q, () => dlg(a.name + ' — ' + a.title, pick(pool), opts())];
  const opts = () => {
    if (a.kind === 'sci') return T.t.map(t => line(t[0], t[1])).concat([bye]);
    if (k === 'haynes') return [['Open requisitions (armory)', () => { closeUI(); openArmory(); }], line('How does the allowance work?', [`Your rank gets you ${money(D.money)} a month for gear. Ammo's on the house — but every magazine you carry is weight on your legs.`, 'Spend it here. Guns, plates, helmets, trauma kits. Real prices, I don\'t do discounts.']), line('Any recommendations?', ['Dyneema plates if you want to run. Steel if you want to stand. A rifle beats a pistol, every time.', 'A good helmet is cheaper than a funeral.', 'Shotguns are kings indoors. Lousy past twenty meters.']), bye];
    if (k === 'ramirez') return [line('How\'s it going?', ['Long shift. My feet hate these boots.', 'Quiet. I don\'t trust quiet.', 'Did you see the game last night? Don\'t answer, we lost.']), ['Can you cover my post for a bit?', () => askCover(a)], ['Want to switch shifts with me?', () => dlg(a.name, 'Switch? Not a chance. That desk chair wrecks my back. I\'ll cover you five minutes, max.', opts())], bye];
    if (k === 'okafor') return [line('How\'s your break?', ['Twelve minutes left and I intend to enjoy every one.', 'The coffee is bad. The company is fine.']), ['Can you cover my post for a bit?', () => dlg(a.name, 'I\'m on break. Ask Ramirez — or switch shifts with me properly and I\'ll take the desk.', opts())], ['Want to switch shifts with me?', () => askSwap(a)], bye];
    if (k === 'bishop') return [line('Anything on the cameras?', ['Gate cam keeps glitching. And somebody keeps circling the block in a black SUV. Probably nothing.', 'Lot of traffic on Kessler today. Otherwise quiet.']), ['Can you cover my post?', () => dlg(a.name, 'I\'m glued to these screens, ' + N + '. Ask Ramirez.', opts())], line('Could you track a car across the city?', ['If it passes a city traffic cam, I can follow it. We\'re tied into the municipal network.']), bye];
    if (k === 'whitfield') return [['Can I step away from my post?', () => dlg(a.name, 'No. Your post is the front desk. If you need a break, get one of the guards to cover you — on the record.', opts())], ['Can I go outside for a bit?', () => dlg(a.name, requestOutside(), opts())], line('What\'s my clearance?', [`You're a ${D.rank}. Level ${D.clear}. ${D.clear >= 4 ? 'You can open the vault itself. Don\'t make me regret it.' : D.clear === 3 ? 'Containment lab, yes. Vault, no.' : 'Labs and cold storage. Containment is above your pay grade.'}`]), line('Any news?', ['Director Voss wants extra eyes on the entrance. There\'s chatter about K-7.', 'Budget review Friday. Look busy.']), bye];
    if (k === 'ortega') return [line('What does your team do here?', ['On-site tactical response for the BSL-4. If someone comes for the vault, we deploy down that stairwell.', 'We sit up here, we train, we wait. If the alarm goes, we\'re in the lobby in under a minute.']), line('Any orders for me?', [`Hold the lobby, ${N}. If it goes loud, don\'t try to be a hero — buy us time to suit up.`, 'Report anything off out front on the radio. Early warning is everything.']), line('Ever had to deploy?', ['Twice. Both drills. Let\'s keep it that way.']), bye];
    if (a.kind === 'swat') return T.t.map(t => line(t[0], t[1])).concat([bye]);
    if (k === 'voss') return [line('What is K-7, exactly?', ['A recombinant respiratory virus. We hold it so we can build the vaccine before nature does.', 'The most dangerous thing I have ever worked with. And the most important.']), line('Any orders, Director?', ['Keep that entrance tight. If anyone tries for the vault, you hold until help arrives.', 'Our insurers want fewer incidents. I want zero.']), line('Are we a target?', ['Every lab like this is a target. Someone would pay a fortune to weaponize K-7.']), bye];
    return [bye];
  };
  const hi = { haynes: `Morning, ${N}. Requisitions are open. You've got ${money(G.money)} left on your allowance.`, ramirez: `Hey ${N}. What's up?`, ortega: `${N}. Lt. Ortega, SWAT. You lost? This floor's ours.`, okafor: `${N}! Pull up a chair. Or don't, you're on duty.`, bishop: `${N}. I'm watching all forty cameras, so make it quick.`, whitfield: `${N}. Shouldn't you be at the front desk?`, voss: `Ah, ${N}. Security is the backbone of this place.` }[k] || T.hi;
  dlg(a.name + ' — ' + a.title, hi, opts());
}
function askCover(a) {
  if (G.phase !== 'shift') { dlg(a.name, 'Not now!', [['Goodbye.', closeUI]]); return; }
  if (G.cover) { dlg(a.name, 'I\'m already covering you. Go!', [['Goodbye.', closeUI]]); return; }
  if (G.coverCd > 0) { dlg(a.name, 'Again? Give me a minute to breathe first.', [['Goodbye.', closeUI]]); return; }
  G.cover = a; G.coverT = 300; G.patrol = false; a.role = 'cover';
  dlg(a.name, 'Fine, but make it quick, I will only cover you for 5 minutes.', [['Thanks, I owe you.', closeUI]]);
  setObj('Ramirez is covering your post. Be back at the lobby before the timer runs out.');
}
function askSwap(a) {
  if (G.phase !== 'shift') { dlg(a.name, 'Not now!', [['Goodbye.', closeUI]]); return; }
  if (G.patrol) { dlg(a.name, 'We already switched. Go do your rounds — and don\'t leave the building.', [['Goodbye.', closeUI]]); return; }
  G.patrol = true; a.role = 'cover'; if (G.cover) { G.cover.role = 'staff'; G.cover = null; }
  dlg(a.name, 'Sure, I could use a desk shift. I\'ll take the front, you take interior patrol. Just don\'t leave the building — Whitfield watches the cameras.', [['Deal.', closeUI]]);
  setObj('Okafor has the front desk. You are on interior patrol — stay inside the building.');
}

// ---------------------------------------------------------------- radio
function openRadio() {
  if (G.ended || !P.alive) return;
  const o = [];
  if (G.phase === 'shift') o.push(['Request permission to leave my post', () => radioReply('Negative. Stay at your post. If you need a break, get a guard to cover you.')], ['Request permission to step outside', () => radioReply(requestOutside())]);
  if (['shift', 'suv', 'assault'].includes(G.phase)) o.push(['Report suspicious vehicle out front', () => reportSUV()]);
  if (G.phase === 'assault') o.push(['Request additional backup', () => moreBackup()]);
  if (G.phase === 'safehouse') o.push(['Request backup to follow me', () => safehouseBackup()]);
  if (['chase', 'jam'].includes(G.phase)) o.push(['Status of the pursuit?', () => radioReply('All units are on them. Stay on their bumper — box them in if you can.', 'Dispatch')]);
  if (G.rogue) o.push(['I surrender — I\'m putting my weapon down', () => { closeUI(); surrender(); }]);
  if (G.phase === 'track') o.push(['Where did they go?', () => radioReply('We lost them at Kessler. Get to the Security Office and pull the city traffic cams.', 'Dispatch')]);
  o.push(['Cancel', closeUI]);
  dlg('Radio — channel 2 (Operations)', 'Press to talk.', o);
}
function radioReply(t, who) { closeUI(); say(who || 'Whitfield', t, true); }
function reportSUV() {
  closeUI(); say(G.name, 'Control, there\'s a suspicious vehicle at the front entrance.', true, 4);
  if (G.phase === 'shift') { later(1.2, () => say('Whitfield', 'I\'m looking at the cameras. There\'s nothing out there. Quit cluttering the channel.', true)); return; }
  if (G.reported) { later(0.9, () => say('Dispatch', 'We copy, units are already rolling.', true)); return; }
  G.reported = true; const eta = 30 * D.police; G.backupETA = G.backupETA == null ? eta : Math.min(G.backupETA, eta);
  later(0.9, () => say('Whitfield', `Copy. Police notified — backup ETA ${Math.round(eta)} seconds. Get away from that glass!`, true));
}
function moreBackup() {
  closeUI(); say(G.name, 'Control, we need more units in here now!', true, 4);
  if (G.backup2ETA != null) { later(0.8, () => say('Dispatch', 'They\'re on the way. Hold on!', true)); return; }
  G.backup2ETA = 60 * D.police; later(0.8, () => say('Dispatch', `Copy, additional tactical units en route. ETA ${Math.round(G.backup2ETA)} seconds. Hold them off.`, true));
}
function safehouseBackup() {
  closeUI();
  if (G.sBackup) { say('Dispatch', 'Units are already following you.', true); return; }
  G.sBackup = true; say(G.name, 'Dispatch, I have the safehouse. Requesting units to follow me in.', true, 4);
  later(0.9, () => say('Dispatch', 'Copy. Three units forming up on your position. Lead the way.', true));
  CRUMBS.length = 0; CRUMBS.push([P.x, P.z]);
  for (let i = 0; i < 3; i++) {
    const V = makeVehicle(i === 1 ? 'swat' : 'police'); V.lightsOn = true; V.x = P.x - 10 - i * 9; V.z = P.z; V.ci = 0; V.idx = i; V.crew = []; VEH.push(V); BACKUP_CARS.push(V);
    // put them on a nearby road behind the player
    const rx = ROADS.reduce((b, r) => Math.abs(r - P.x) < Math.abs(b - P.x) ? r : b, 0), rz = ROADS.reduce((b, r) => Math.abs(r - P.z) < Math.abs(b - P.z) ? r : b, 0);
    if (Math.abs(rx - P.x) < Math.abs(rz - P.z)) { V.x = rx; V.z = P.z + (P.z > 0 ? 1 : -1) * (25 + i * 9); } else { V.z = rz; V.x = P.x + (P.x > 0 ? 1 : -1) * (25 + i * 9); }
    V.h = Math.atan2(P.x - V.x, P.z - V.z); placeVehicle(V);
  }
}

// ---------------------------------------------------------------- armory
let armTab = 'weapons';
function openArmory() { openUI('armory'); $('armory').hidden = false; renderArmory(); }
function statBar(v, max) { return `<span class="sb"><i style="width:${clamp(v / max * 100, 3, 100)}%"></i></span>`; }
const pr = v => Math.round(v * ((G && G.shopMul) || 1)); // Liberty Arms charges 20% more than the institute armory
function renderArmory() {
  const tabs = [['weapons', 'Firearms'], ['armor', 'Body armor'], ['helmets', 'Helmets'], ['ammo', 'Ammo & medical']];
  $('atabs').innerHTML = tabs.map(t => `<button data-tab="${t[0]}" class="${armTab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('');
  let h = '';
  if (armTab === 'weapons') h = WEAPONS.map(w => {
    const own = G.owned.has(w.id), eq = G.prim === w.id || G.side === w.id; const dps = w.dmg * (w.pellets || 1) * w.rpm / 60;
    return `<div class="item ${eq ? 'eq' : ''}"><div class="in"><b>${esc(w.name)}</b><small>${w.type} · ${w.cal} · ${w.mag}-round ${w.type === 'Shotgun' ? 'tube' : 'magazine'} · ${w.wt.toFixed(2)} kg</small>
      <div class="stats"><label>Damage ${statBar(w.dmg * (w.pellets || 1), 104)}</label><label>Fire rate ${statBar(w.rpm, 1100)}</label><label>Accuracy ${statBar(w.acc - .45, .5)}</label><label>Ammo weight ${statBar(w.rw, .04)}</label></div></div>
      <div class="act"><span class="price">${own ? 'Owned' : money(pr(w.price))}</span>${own ? (eq ? '<em>Equipped</em>' : `<button data-eq="${w.id}">Equip ${w.slot === 'prim' ? 'primary' : 'sidearm'}</button>`) : `<button data-buy="${w.id}" ${G.money < pr(w.price) ? 'disabled' : ''}>Buy</button>`}</div></div>`;
  }).join('');
  if (armTab === 'armor' || armTab === 'helmets') {
    const list = armTab === 'armor' ? ARMORS : HELMETS, owned = armTab === 'armor' ? G.ownedArmor : G.ownedHelm, cur = armTab === 'armor' ? G.armor : G.helmet;
    h = list.map(a => `<div class="item ${cur === a.id ? 'eq' : ''}"><div class="in"><b>${esc(a.name)}</b><small>${a.level} · ${a.wt.toFixed(1)} kg · ${esc(a.note)}</small>
      <div class="stats"><label>Protection ${statBar(a.prot, .7)}</label><label>Mobility ${statBar(a.mob - .8, .2)}</label><label>Weight ${statBar(a.wt, 8)}</label></div></div>
      <div class="act"><span class="price">${owned.has(a.id) ? 'Owned' : money(pr(a.price))}</span>${cur === a.id ? '<em>Wearing</em>' : owned.has(a.id) ? `<button data-wear="${a.id}">Wear</button>` : `<button data-buyarm="${a.id}" ${G.money < pr(a.price) ? 'disabled' : ''}>Buy</button>`}</div></div>`).join('');
  }
  if (armTab === 'ammo') {
    h = [G.prim, G.side].filter(Boolean).map(id => { const w = WMAP[id]; const kg = (G.mags[id] + 1) * w.mag * w.rw;
      return `<div class="item"><div class="in"><b>${esc(w.name)} — ${w.cal}</b><small>${G.mags[id]} spare ${w.type === 'Shotgun' ? 'reloads' : 'magazines'} · ${(G.mags[id] + 1) * w.mag} rounds · ${kg.toFixed(2)} kg of ammunition · free</small></div>
      <div class="act"><button data-mag="${id}" data-d="-1">−</button><span class="price">${G.mags[id]}</span><button data-mag="${id}" data-d="1">+</button></div></div>`; }).join('') +
      `<div class="item"><div class="in"><b>IFAK trauma kit</b><small>Tourniquet, chest seal, hemostatic gauze. Press H to heal 45 HP over 3 s. 0.45 kg. Carry up to 4.</small></div>
      <div class="act"><span class="price">${money(pr(IFAK_PRICE))} · have ${G.ifak}</span><button data-ifak="1" ${G.money < pr(IFAK_PRICE) || G.ifak >= 4 ? 'disabled' : ''}>Buy</button></div></div>`;
  }
  $('alist').innerHTML = h;
  const wgt = gearWeight(), sprint = stamMax() / stamDrain();
  $('asum').innerHTML = `<div><span>Allowance left</span><b>${money(G.money)}</b></div><div><span>Primary</span><b>${G.prim ? esc(WMAP[G.prim].name) : '—'}</b></div><div><span>Sidearm</span><b>${G.side ? esc(WMAP[G.side].name) : '—'}</b></div>
   <div><span>Armor</span><b>${esc(AMAP[G.armor].name)}</b></div><div><span>Helmet</span><b>${esc(HMAP[G.helmet].name)}</b></div>
   <div><span>Gear weight</span><b>${wgt.toFixed(1)} kg</b></div><div><span>Move speed</span><b>${Math.round(mobility() * 100)}%</b></div><div><span>Sprint time</span><b>${sprint.toFixed(1)} s</b></div>
   <div><span>Torso protection</span><b>${Math.round(AMAP[G.armor].prot * 100)}%</b></div>`;
}
function armoryClick(e) {
  const b = e.target.closest('button'); if (!b) return; const ds = b.dataset; AU.click();
  if (ds.tab) armTab = ds.tab;
  if (ds.buy) { const w = WMAP[ds.buy]; if (G.money >= pr(w.price)) { G.money -= pr(w.price); G.spent += pr(w.price); G.owned.add(w.id); G.mags[w.id] = 3; equip(w.id); AU.ok(); } }
  if (ds.eq) equip(ds.eq);
  if (ds.buyarm) { const list = armTab === 'armor' ? AMAP : HMAP; const a = list[ds.buyarm]; if (G.money >= pr(a.price)) { G.money -= pr(a.price); G.spent += pr(a.price); (armTab === 'armor' ? G.ownedArmor : G.ownedHelm).add(a.id); if (armTab === 'armor') G.armor = a.id; else G.helmet = a.id; AU.ok(); } }
  if (ds.wear) { if (armTab === 'armor') G.armor = ds.wear; else G.helmet = ds.wear; }
  if (ds.mag) { G.mags[ds.mag] = clamp(G.mags[ds.mag] + (+ds.d), 0, 10); refill(ds.mag); }
  if (ds.ifak && G.money >= pr(IFAK_PRICE) && G.ifak < 4) { G.money -= pr(IFAK_PRICE); G.spent += pr(IFAK_PRICE); G.ifak++; }
  renderArmory();
}
function equip(id) { const w = WMAP[id]; if (w.slot === 'prim') { G.prim = id; G.cur = 'prim'; } else { G.side = id; G.cur = 'side'; } refill(id); setViewWeapon(curId()); }

// ---------------------------------------------------------------- AI
function aiTargets(a) { if (a.team === 'owner') return P.alive ? [P] : []; if (a.team === 'robber') { const t = ACTORS.filter(b => b.alive && !b.gone && !b.downed && (b.team === 'police' || b.team === 'guard') && b.role !== 'staff'); if (P.alive && !P.ghost) t.push(P); return t; } const t = ACTORS.filter(b => b.alive && !b.gone && !b.downed && b.team === 'robber'); if (G.rogue && P.alive && (WANTED.seen || WANTED.stars >= 6)) t.push(P); return t; }
function eyeY(a) { return (a.y || 0) + 1.55 * ckf(a); }
function canSee(a, t) {
  const ey = eyeY(a); const ty = t === P ? (P.inCar ? 1.2 : P.y + lerp(1.4, .95, P.crouch)) : (t.y || 0) + 1.3 * ckf(t);
  if (losVeh(a.x, ey, a.z, t.x, ty, t.z)) return true; const hy = t === P ? P.y + lerp(1.62, 1.1, P.crouch) : (t.y || 0) + 1.72 * ckf(t);
  return losVeh(a.x, ey, a.z, t.x, hy, t.z);
}
function aiThink(a) {
  let best = null, bd = 1e9;
  for (const t of aiTargets(a)) {
    const d = dist2(a.x, a.z, t.x, t.z); if (d > a.wpn.range + 15 || d >= bd) continue;
    if (canSee(a, t)) { best = t; bd = d; }
  }
  if (best) { if (a.target !== best || !a.targetVis) a.fireCd = Math.max(a.fireCd, rand(.35, .8) / (a.team === 'robber' ? Math.max(.7, D.robSpeed) : 1)); a.target = best; a.targetVis = true; a.lastSeen = [best.x, best.z]; a.lastSeenT = G.time; if (a.team !== 'robber') G.intel = [best.x, best.z, G.time]; else G.robIntel = [best.x, best.z, G.time]; }
  else a.targetVis = false;
  if (best && a.coverT <= 0) { a.coverPt = chooseCover(a, best); a.coverT = 4; }
}
function chooseCover(a, t) {
  if ((a.y || 0) > 1) return null;
  let best = null, bd = 7 * 7; const ty = t === P ? 1.5 : 1.4;
  for (const c of COVER) {
    const dx = c[0] - a.x, dz = c[1] - a.z, d = dx * dx + dz * dz; if (d > bd) continue;
    if (dist2(c[0], c[1], t.x, t.z) < 4) continue;
    if (!los(c[0], 1.55, c[1], t.x, ty, t.z)) continue; if (los(t.x, ty, t.z, c[0], .75, c[1])) continue;
    best = c; bd = d;
  }
  return best;
}
function aiMove(a, tx, tz, spd, dt) {
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  if (d < .08) { a.moveSpd = 0; return true; }
  const st = Math.min(d, spd * (a.legHurt ? .6 : 1) * dt), ox = a.x, oz = a.z; a.x += dx / d * st; a.z += dz / d * st; const ay = a.y || 0; collideCircle(a, .3, ay, ay + 1.7, true); a.moveSpd = spd; a.y = floorY(a.x, a.z, ay);
  const moved = ((a.x - ox) * dx + (a.z - oz) * dz) / d;
  if (st > 1e-4 && moved < st * .3) { a.side = a.side || (a.id % 2 ? 1 : -1); a.x += -dz / d * st * a.side; a.z += dx / d * st * a.side; collideCircle(a, .3, a.y || 0, (a.y || 0) + 1.7, true); a.sideT = (a.sideT || 0) + dt; if (a.sideT > 1.5) { a.side = -a.side; a.sideT = 0; } }
  else a.sideT = 0;
  if (!a.aiming) a.h += angWrap(Math.atan2(dx, dz) - a.h) * Math.min(1, dt * 8);
  return d < .45;
}
function setGoal(a, x, z, gy) {
  const ay = a.y || 0; if (gy == null) gy = (a.goalY != null ? a.goalY : 0);
  if (a.goal && dist2(a.goal[0], a.goal[1], x, z) < 1.5 && a.repathT > 0 && a.path.length) return;
  a.goal = [x, z]; a.repathT = 3.5;
  if (inNavArea(a.x, a.z) && inNavArea(x, z) && !(dist2(a.x, a.z, x, z) < 6 && Math.abs(ay - gy) < 1 && losAll(a.x, ay + 1, a.z, x, gy + 1, z))) {
    const s = nearestNav(a.x, a.z, ay), e = nearestNav(x, z, gy); const np = navPath(s, e);
    a.path = np ? np.map(k => NAV[k].slice()) : []; a.path.push([x, z, gy]);
    // on a staircase: don't walk back up/down to the stair's end node if we're already heading past it
    while (a.path.length >= 2) { const p0 = a.path[0], p1 = a.path[1]; if (Math.abs((p0[2] || 0) - ay) > .8 && dist2(a.x, a.z, p1[0], p1[1]) < dist2(p0[0], p0[1], p1[0], p1[1])) a.path.shift(); else break; }
    pullPath(a);
  } else if (typeof INAV !== 'undefined' && INAV && a.x > 3000 && x > 3000) { a.path = interiorPath(a.x, a.z, x, z) || [[x, z]]; // indoors: walk around walls, through open doors
  } else if (Math.abs(x - SAFEHOUSE.x) < 30 && Math.abs(a.x - SAFEHOUSE.x) < 30 && (a.z > -260.2) !== (z > -260.2) && z < -230 && a.z < -230) {
    const d = SAFEHOUSE.door; a.path = a.z > -260.2 ? [[d.x, d.z + 2.2], [d.x, d.z - 3], [x, z]] : [[d.x, d.z - 3], [d.x, d.z + 2.2], [x, z]];
  } else a.path = [[x, z]];
}
// a corridor-width clear line between two points (three parallel rays, so paths don't clip corners)
function clearLine(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, px = -dz / L * .32, pz = dx / L * .32;
  return losAll(ax, ay + .9, az, bx, by + .9, bz) && losAll(ax + px, ay + .5, az + pz, bx + px, by + .5, bz + pz) && losAll(ax - px, ay + .5, az - pz, bx - px, by + .5, bz - pz);
}
// string-pull: skip waypoints we can already walk straight past (stops NPCs doubling back to a node behind them)
function pullPath(a) {
  const ay = a.y || 0;
  while (a.path.length > 1) { const n = a.path[1], ny = n[2] || 0; if (Math.abs(ny - ay) > .5 || Math.abs((a.path[0][2] || 0) - ay) > .5) break; if (!clearLine(a.x, ay, a.z, n[0], ny, n[1])) break; a.path.shift(); }
}
function followPath(a, spd, dt) {
  if (!a.path.length) { a.moveSpd = 0; return true; }
  a.pullT = (a.pullT || 0) - dt; if (a.pullT <= 0) { a.pullT = .4; pullPath(a); }
  const n = a.path[0]; if (aiMove(a, n[0], n[1], spd, dt)) a.path.shift(); return !a.path.length;
}

function aiShoot(a, t) {
  if (t === P && typeof hostageShield === 'function' && hostageShield(a)) return;
  if (t === P && (G.surrendered || G.graceT > 0)) return;
  if (copNonLethal(a, t)) return;
  const w = a.wpn; const d = dist2(a.x, a.z, t.x, t.z);
  let p = w.acc * (1 - clamp(d / w.range, 0, .8));
  if (t === P) { if (P.crouch > .5) p *= .7; if (P.moving) p *= .78; if (P.sprinting) p *= .8; if (P.inCar) p *= .6; p *= (a.team === 'robber' || G.rogue) ? 1 : 0; }
  else { if (t.crouch > .5) p *= .62; if (t.moveSpd > 1) p *= .8; }
  if (a.moveSpd > .5) p *= .65;
  const mv = actorMuzzle(a), mx = mv.x, my = mv.y, mz = mv.z; G.lastShot = [a.x, a.z, G.time];
  const ty = t === P ? camera.position.y - .3 : (t.y || 0) + 1.25 * ckf(t);
  p *= (a.accMul || 1) * (a.blindT > 0 ? .12 : 1);
  let hit = Math.random() < p;
  const ex = hit ? t.x : t.x + rand(-1.4, 1.4), ey = hit ? ty : ty + rand(-.6, 1), ez = hit ? t.z : t.z + rand(-1.4, 1.4);
  const dx = ex - mx, dy = ey - my, dz = ez - mz, L = Math.hypot(dx, dy, dz);
  const wall = raycast(mx, my, mz, dx / L, dy / L, dz / L, hit ? L - .25 : L + 20); // walls and floors stop the round (glass does not)
  if (hit && wall.box) hit = false;
  const vbt = vehicleBlockT(mx, my, mz, dx / L, dy / L, dz / L, hit ? L - .25 : L + 20, t === P && P.inCar ? PCAR : null); // cars and trucks stop rounds too
  if (hit && vbt < L - .25) hit = false;
  const end = hit ? L : Math.min(L + 20, wall.t, vbt); { const cv = t === P && P.inCar ? PCAR : !hit && vbt <= wall.t && vbt < L + 20 ? vehicleBlockT.V : null; if (cv && !(cv.shotT > G.time)) { cv.shotT = G.time + .09; const q = cv === PCAR ? L : vbt; carShotRay(cv, { x: mx, y: my, z: mz }, { x: dx / L, y: dy / L, z: dz / L }, mx + dx / L * q, my + dy / L * q, mz + dz / L * q); } } /* their rounds mark cars as well, yours included */
  shatterAlong(mx, my, mz, dx / L, dy / L, dz / L, end);
  if (!hit && wall.box && !wall.box.car && end < L + 19) { const hxw = mx + dx / L * end, hyw = my + dy / L * end, hzw = mz + dz / L * end, n = boxNormal(wall.box, hxw, hyw, hzw); bulletHole(hxw, hyw, hzw, n[0], n[1], n[2]); puff(hxw, hyw, hzw, 0xcfc8b8, 3, 1.2); }
  tracer(mx, my, mz, mx + dx / L * end, my + dy / L * end, mz + dz / L * end, a.team === 'robber' ? 0xffc07a : 0xbfe0ff); muzzle(mx, my, mz);
  const pd = dist2(P.x, P.z, a.x, a.z); AU.at(a.x, (a.y || 0) + 1.4, a.z, () => AU.shot(clamp(1 - pd / 110, .03, .8) * .8, w.heavy));
  if (!hit && t === P && d < 35 && Math.random() < .4) AU.tone(rand(2500, 4000), .05, 'sine', .05);
  if (hit) {
    const dmg = w.dmg * (a.team === 'robber' ? D.robDmg : 1);
    if (t === P && nonLethal() && (a.team === 'police' || a.team === 'guard')) limbHit(dmg * .6); // aiming for arms and legs
    else if (t === P) damagePlayer(dmg, { reason: a.team !== 'robber' ? 'You opened fire inside the institute. Facility security returned fire and put you down.' : G.executing ? (G.phase === 'raid' ? 'You picked the lock alone. Six gunmen were waiting on the other side of the door.' : 'You stood at the entrance as eight armed men walked up. They gunned you down and broke in.') : (['chase', 'jam', 'escape'].includes(G.phase) ? 'The getaway crew shot you during the escape.' : G.phase === 'raid' ? 'You were killed clearing the safehouse.' : 'You were shot and killed defending the lab.') });
    else { const r = Math.random(), zone = r < .1 ? 'head' : r < .55 ? 'chest' : r < .7 ? 'abdomen' : r < .88 ? 'leg' : 'arm'; const res = applyShot(t, zone, w.cal, a, a.team === 'robber' ? D.robDmg : 1); if (res && res.note) puff(t.x, ty, t.z, 0x3a3a3a, 3, 1.2); else if (res) { bloodBurst(t.x, ty, t.z, dx / L, dy / L, dz / L, (zone === 'head' ? 2.2 : 1) * ((CAL[w.cal] || {}).hg ? 1 : 1.7), t.y || 0); woundSpray(t.x, ty, t.z, dx / L, dy / L, dz / L, t, w.cal); } }
  }
}
// ---------- terminal ballistics ----------
// d = base wound damage, pen = chance to defeat a rifle plate, hp = handgun-class round
const CAL = { '9×19mm': { d: 34, pen: 0, hg: true }, '5.7×28mm': { d: 30, pen: .1, hg: true }, '.45 ACP': { d: 40, pen: 0, hg: true }, '.50 AE': { d: 72, pen: .05, hg: true },
  '12 gauge 00 buck': { d: 16, pen: 0, hg: true }, '5.56×45mm': { d: 55, pen: .12 }, '7.62×39mm': { d: 62, pen: .1 }, '7.62×51mm': { d: 78, pen: .3 } };
const ARMORED = { robber: 1, swat: 1, police: 1, guardRifle: 1 }, HELMETED = { robber: 1, swat: 1, guardRifle: 1 };
// NPC wounds. Critical zones (head, chest, stomach) can kill outright; shoulders/arms and anything below the waist cannot.
//   head: 95% death (80% with a helmet) · chest: 80% (40% with a vest) · stomach: 50% (25% with a vest)
//   surviving a critical hit usually drops them; non-critical hits slow, disarm and eventually collapse them
function shotDamage(a, zone, cal) {
  const armor = ARMORED[a.look], helmet = HELMETED[a.look];
  const crit = (p, armNote) => Math.random() < p ? { kill: true, note: zone === 'head' ? 'head' : 'vital' } : { crit: true, dmg: 35, note: armNote };
  if (zone === 'head') return crit(helmet ? .8 : .95, helmet ? 'helmet' : null);
  if (zone === 'chest') return crit(armor ? .4 : .8, armor ? 'plate' : null);
  if (zone === 'abdomen') return crit(armor ? .25 : .5, armor ? 'vest' : null);
  if (zone === 'leg') return { dmg: 12, leg: true };
  return { dmg: 10, arm: true };
}
function applyShot(a, zone, cal, src, mul) {
  if (!a.alive) return null;
  const r = shotDamage(a, zone, cal);
  if (r.kill) { damageActor(a, a.hp + 999, src); return r; }
  if (a.team !== 'robber' && a.role === 'staff') a.role = 'defend';
  a.hp = Math.max(1, a.hp - r.dmg * (mul || 1)); a.bleeding = Math.max(a.bleeding || 0, r.crit ? 1 : .6);
  if (r.crit && r.note) { a.hp += r.dmg * (mul || 1) - 8; a.crouch = 1; a.flinch = .5; } // the vest/helmet took it
  else if (r.crit) { if (!a.downed && Math.random() < .65) downActor(a, src); else { a.crouch = 1; a.flinch = .6; } }
  else {
    a.ncHits = (a.ncHits || 0) + 1;
    if (r.leg) { a.legHits = (a.legHits || 0) + 1; a.legHurt = true; if (a.legHits >= 2) downActor(a, src); }
    if (r.arm) { a.armHurt = (a.armHurt || 0) + 1; if (a.wpn) a.accMul = Math.max(.25, 1 - a.armHurt * .3); if (a.armHurt >= 2 && a.wpn && !a.downed) { a.disarmed = true; dropNpcGun(a); a.wpn = null; a.aiming = false; } }
    if (a.ncHits >= 4) downActor(a, src);
    if (!a.downed && Math.random() < .5) { a.crouch = 1; a.flinch = .4; }
  }
  if (!a.downed && Math.random() < .5) painCry(a);
  r.dmg = r.dmg || 0; r.note = r.note || null; return r;
}
// collapsed: alive, on the ground, out of the fight, screaming
function downActor(a, src) {
  if (a.downed || !a.alive) return; a.downed = true; a.downT = 0; a.moveSpd = 0; a.aiming = false; a.path.length = 0; a.sit = false; a.pose = null;
  a.fallDir = Math.random() < .5 ? -1 : 1; painCry(a, true);
  if (a.team === 'robber' && G.carrier === a) { G.carrier = null; G.caseDropped = true; G.casePos = [a.x, a.z]; toast('Carrier down — the virus case is on the floor!'); }
  if (a.extracting) a.extracting = 0;
}
function painCry(a, big) {
  if ((a.cryT || 0) > G.time) return; a.cryT = G.time + rand(2, 4);
  if (dist2(a.x, a.z, P.x, P.z) < 30) { AU.tone(rand(280, 420), big ? .5 : .25, 'sawtooth', big ? .05 : .03); if (big && Math.random() < .6) say(a.team === 'robber' ? 'Gunman' : shortName(a), pick(['AAAH! My leg!', 'I\'m hit! I\'m hit!', 'Aaagh — help me!', 'I can\'t move!', 'Medic! MEDIC!']), false, 2); }
}
function downedTick(a, dt) {
  a.downT += dt; a.moveSpd = 0; a.aiming = false; a.crouch = 1;
  if (a.bleeding && Math.random() < dt * .5) bloodSplat(a.x + rand(-.3, .3), floorY(a.x, a.z, a.y || 0) + .004, a.z + rand(-.3, .3), 0, 1, 0, rand(.1, .25), 'drip');
  if (Math.random() < dt * .25) painCry(a);
}
function damageActor(a, dmg, src) {
  if (!a.alive) return; if (a.team === 'robber' && src !== 'player' && G && G.phase === 'assault' && !raidHelped()) dmg = Math.min(dmg * .4, Math.max(0, a.hp - 6)); /* others can wound them, but not finish the raid for you */ a.hp -= dmg;
  if (a.team !== 'robber' && a.role === 'staff') { a.role = 'defend'; }
  if (a.hp <= 0) {
    a.alive = false; a.deadT = 0; a.moveSpd = 0; if (a.team !== 'civ') dropNpcGun(a); if (src === 'player' && (a.team === 'police' || a.team === 'guard')) G.copKilled = true;
    if (a.team === 'robber') { if (src === 'player') G.kills++; if (G.carrier === a) { G.carrier = null; G.caseDropped = true; G.casePos = [a.x, a.z]; toast('Carrier down — the virus case is on the floor!'); } if (a.extracting) a.extracting = 0; }
    else if (a.team === 'police' || a.team === 'guard') G.friendlyDeaths++;
  }
}

// keep people from walking through each other
function separateActors() {
  const L = ACTORS.filter(a => a.alive && !a.gone && !(a.sitK > .5) && a.role !== 'ped');
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (Math.abs((a.y || 0) - (b.y || 0)) > 1) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > .62 || d < 1e-4) continue;
    const push = (.62 - d) / 2, nx = dx / d, nz = dz / d, wa = a.moveSpd > .1 ? 1 : .35, wb = b.moveSpd > .1 ? 1 : .35, s = wa + wb;
    a.x -= nx * push * 2 * wa / s; a.z -= nz * push * 2 * wa / s; b.x += nx * push * 2 * wb / s; b.z += nz * push * 2 * wb / s;
    collideCircle(a, .3, a.y || 0, (a.y || 0) + 1.7, true); collideCircle(b, .3, b.y || 0, (b.y || 0) + 1.7, true);
  }
}
function updateActors(dt0) {
  separateActors();
  for (const a of ACTORS) {
    if (a.gone) continue;
    let dt = dt0;
    // far away and calm: think and animate a few times a second instead of every frame
    if ((a.role === 'ped' || (a.team === 'civ' && !a.fleeing && !a.drawn)) && Math.max(Math.abs(a.x - P.x), Math.abs(a.z - P.z)) > VIDEO.sim * CHUNK) continue; // beyond simulation distance: frozen
    if (!a.alive || a.role === 'ped' || ((a.team === 'civ' || a.role === 'staff' || a.role === 'idle') && !a.fleeing)) { const dd = Math.abs(a.x - P.x) + Math.abs(a.z - P.z); if (dd > 70) { a.thr = (a.thr || 0) + dt0; if (a.thr < (dd > 150 ? .5 : .25)) continue; dt = a.thr; a.thr = 0; } }
    if (!a.alive) { animateActor(a, dt); continue; }
    if (a.downed) { downedTick(a, dt); crawlTick(a, dt); animateActor(a, dt); continue; }
    if (a.blindT > 0) { blindedTick(a, dt); animateActor(a, dt); continue; }
    if (a.role === 'ped') { pedBehaviour(a, dt); animateActor(a, dt); continue; }
    if (a.role === 'leave') { leaveTick(a, dt); if (!a.gone) animateActor(a, dt); continue; }
    if (a.talkHold > 0 && (a.role === 'staff' || a.role === 'civ') && !a.fleeing) { a.talkHold -= dt; a.moveSpd = 0; a.lookAt = [P.x, P.z, camera.position.y]; animateActor(a, dt); continue; }
    if (G.arrest && a.team !== 'civ') { a.repathT -= dt; arrestActor(a, dt); animateActor(a, dt); continue; }
    a.repathT -= dt; a.coverT -= dt; a.thinkT -= dt;
    const combat = a.team !== 'civ' && a.role !== 'staff' && a.role !== 'cover' && a.role !== 'idle';
    if (combat) { a.sit = false; a.pose = null; a.lookAt = null; a.investigating = 0; if (!a.wpn) { a.weapon = a.weapon || 'pistol'; a.wpn = NPCW[a.weapon] || NPCW.pistol; a.mag = a.mag || a.wpn.mag; } } // anyone in a fight has a weapon
    if (combat && a.thinkT <= 0) { a.thinkT = .28 + Math.random() * .15; aiThink(a); }
    if (a.team === 'civ') civBehaviour(a, dt);
    else if (!combat) staffBehaviour(a, dt);
    else combatBehaviour(a, dt);
    if (a.bleeding && a.moveSpd > .3) { a.dripD = (a.dripD || 0) + a.moveSpd * dt; if (a.dripD > .7) { a.dripD = 0; bloodSplat(a.x + rand(-.15, .15), floorY(a.x, a.z, a.y || 0) + .004, a.z + rand(-.15, .15), 0, 1, 0, rand(.08, .18), 'drip'); } }
    // stuck detection
    if (a.moveSpd > .5) { a.stuckT += dt; if (a.stuckT > 1.2) { if (dist2(a.x, a.z, a.lastX, a.lastZ) < .35) { a.repathT = 0; a.path.length = 0; a.side = -(a.side || 1); } a.stuckT = 0; a.lastX = a.x; a.lastZ = a.z; } }
    animateActor(a, dt);
  }
}
// ---------- reactive NPC layer ----------
const shortName = a => (a.name || '').replace(/^(Dr\.|Officer|Sgt\.)\s+/, '').split(' ')[0];
function npcLine(a, pool) { return pick(pool).replace(/\{N\}/g, G.name); }
function reactToPlayer(a, dt) {
  a.greetCd -= dt; a.scaredT = Math.max(0, a.scaredT - dt);
  const d = dist2(a.x, a.z, P.x, P.z);
  a.seeT = (a.seeT || 0) - dt; if (a.seeT <= 0) { a.seeT = .35; a.seeP = d < 14 && P.alive && !P.inCar && los(a.x, 1.6, a.z, P.x, 1.5, P.z); }
  const talking = G.talkTo === a && G.ui === 'dlg';
  a.lookAt = (talking || (a.seeP && d < 5.5) || a.aimT > .2) ? [P.x, P.z, camera.position.y] : null;
  if (talking) { a.pose = 'talk'; return; }
  // being aimed at
  if (G.aimAt === a) a.aimT += dt; else a.aimT = Math.max(0, a.aimT - dt * 1.5);
  if (a.aimT > .7 && !a.aimReacted && a.seeP) {
    a.aimReacted = true; const armed = a.team === 'guard';
    say(shortName(a), npcLine(a, armed ? AIMED.guard : AIMED.sci), false, 3);
    if (!armed) { a.scaredT = 4.5; a.scaredPose = 'handsup'; a.sit = false; }
  }
  if (a.aimT <= 0 && a.aimReacted && !a.scaredT) a.aimReacted = false;
  if (a.team === 'guard' && a.aimT > 3.2) { a.aiming = true; a.h += angWrap(Math.atan2(P.x - a.x, P.z - a.z) - a.h) * Math.min(1, dt * 6); if (!a.warned2) { a.warned2 = true; say(shortName(a), `Last warning, ${G.name}. Drop it!`, false, 3); } }
  else if (a.aimT <= 0) a.warned2 = false;
  // greetings
  if (d < 2.6 && a.seeP && a.greetCd <= 0 && (G.greetCd || 0) <= 0 && G.phase === 'shift' && !a.scaredT) {
    a.greetCd = rand(70, 120); G.greetCd = 6; const pool = GREET[a.kind] || GREET.sci; say(shortName(a), npcLine(a, pool), false, 3);
  }
  // bumped into
  if (d < .7 && P.moving && (G.bumpCd || 0) <= 0 && !a.scaredT) { G.bumpCd = 4; say(shortName(a), pick(['Excuse me!', 'Watch it.', 'Hey — careful.', 'Personal space, Officer.']), false, 2.2); }
}
function npcPose(a, atHome) {
  if (a.scaredT > 0) { a.pose = a.scaredPose || 'cower'; a.crouch = a.pose === 'cower' ? Math.min(1, a.crouch + .1) : 0; a.sit = false; return; }
  a.crouch = Math.max(0, a.crouch - .05);
  if (a.pose === 'talk' && G.talkTo === a) return;
  a.sit = atHome && !!(a.def && a.def.sit);
  a.pose = atHome ? (a.def && a.def.pose) || null : null;
  if (a.pose === 'type' && !a.sit) a.pose = null;
}
// Whitfield only knows about shots she could actually hear or see on her cameras: inside the institute or on its grounds.
// Anywhere else in the city it's down to whoever is nearby to hear it and call it in.
function nearInstitute(x, z) { return x > -60 && x < 60 && z > -70 && z < 60; }
function onDischarge() {
  let screamed = false;
  if (!nearInstitute(P.x, P.z) || (typeof INTERIOR !== 'undefined' && INTERIOR.on)) {
    panicAround(P.x, P.z, typeof INTERIOR !== 'undefined' && INTERIOR.on ? 400 : 130); // gunfire carries: the whole floor indoors, blocks around outdoors
    if (!WANTED.stars && G.time - (G.pubShotT || -99) > 20) { G.pubShotT = G.time; if (typeof witnessCrime === 'function') witnessCrime(1, 'firing a gun in public', 45); }
    return;
  }
  G.discharges = (G.discharges || 0) + 1;
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.team === 'robber' || a.role === 'hunt') continue;
    const d = dist2(a.x, a.z, P.x, P.z); if (d > 30) continue;
    if (a.team === 'civ' && (d < 12 || los(a.x, 1.6, a.z, P.x, 1.5, P.z))) { a.scaredT = rand(4, 7); a.scaredPose = 'cower'; if (!screamed && d < 20) { screamed = true; say(shortName(a), pick(SCARED), false, 2.5); } }
    if (a.team === 'guard' && d < 25 && !a.investigating) { a.investigating = G.time + .01; a.invPt = [P.x, P.z]; a.path.length = 0; if (d < 18 && !screamed) { screamed = true; say(shortName(a), `Shots fired?! ${G.name}, what the hell is going on?`, false, 3); } }
  }
  const n = G.discharges;
  if (n === 1) later(0.9, () => G && !G.ended && say('Whitfield', `Who is discharging a firearm in my building? ${G.name}, was that you? Holster that weapon.`, true));
  else if (n === 2) later(0.9, () => G && !G.ended && say('Whitfield', `That's twice, ${G.name}. One more round goes off and you're done here.`, true));
  else if (n >= 3 && !WANTED.stars) { crime(2, 'reckless discharge of a firearm'); return; }
  else if (false) { const r = ''; later(0.7, () => say('Whitfield', r, true, 7)); endGame('lose', { mode: 'fired', reason: r }, 6); }
}
function friendlyHit(a, zone, cal) {
  const combat = ['assault', 'escape', 'raid', 'suv'].includes(G.phase) && ACTORS.some(b => b.team === 'robber' && b.alive && !b.gone && !b.downed);
  const res = typeof zone === 'number' ? (damageActor(a, zone, 'player'), { dmg: zone }) : applyShot(a, zone, cal, 'player');
  if (!a.alive) a.killedByPlayer = true;
  if (combat && !G.rogue) {
    G.ffHits = (G.ffHits || 0) + 1;
    if (a.alive) say(shortName(a), pick(['Check your fire! Friendly!', 'Hey! I\'m on your side!', 'Watch your fire!']), false, 2.5);
    if (!a.alive || G.ffHits >= 3) crime(a.alive ? 5 : 6, a.alive ? 'shooting ' + victimWord(a) : 'murder');
    return res;
  }
  if (a.alive && a.team === 'civ') { a.scaredT = 0; a.fleeing = true; a.path.length = 0; say(shortName(a), pick(['Aaah! He shot me!', 'Help! Somebody help!', 'Why?!']), false, 2.5); }
  crime(a.alive ? 5 : 6, a.alive ? 'shooting ' + victimWord(a) : 'murder');
  return res;
}
const victimWord = a => a.team === 'police' ? 'a police officer' : a.team === 'guard' ? 'a security officer' : a.role === 'ped' ? 'a pedestrian' : 'a staff member';
function goRogue(why, victim) {
  if (WANTED.stars >= 6) { if (!G.rogueKill) G.rogueKillT = G.rogueT || 0; G.rogueKill = true; }
  if (G.rogue) return;
  G.rogue = true; G.rogueT = 0; G.rogueWave = 0; G.cover = null; G.patrol = false;
  if (!['rogue', 'manhunt'].includes(G.phase)) G.prePhase = G.phase;
  if (['shift', 'track', 'free'].includes(G.phase)) G.phase = inNavArea(P.x, P.z) ? 'rogue' : G.phase;
  if (!inNavArea(P.x, P.z) && G.phase !== 'manhunt' && G.phase !== 'chase' && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) { startManhunt(); }
  AU.alarm(inNavArea(P.x, P.z)); P.card = null;
  setObj(`You're wanted for ${WANTED.crime || 'a crime'}. Get out of sight — if nobody sees you for 3 minutes they will give up the search.`);
  if (inNavArea(P.x, P.z)) later(.7, () => G && !G.ended && say('Whitfield', `${G.name} is wanted for ${WANTED.crime || 'a crime'}! All security — detain them!`, true, 6));
  const lp = WANTED.lastPos || [P.x, P.z], nearLab = Math.hypot(lp[0], lp[1]) < 150; // facility security only responds to trouble at the institute
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.team === 'robber') continue;
    if (!nearLab && Math.hypot(a.x - lp[0], a.z - lp[1]) > 120) continue;
    if (a.team === 'guard' || a.team === 'police') { a.role = 'hunt'; a.path.length = 0; a.repathT = 0; a.sit = false; a.pose = null; a.drawn = false; a.fireCd = rand(.6, 1.2); }
    else { a.fleeing = true; a.scaredT = 0; a.path.length = 0; a.sit = false; a.pose = null; }
  }
}
const HIDDEN_SPAWNS = [[26, 15.5], [-26, 15.5], [0, -16], [-34.6, 14], [0, 40], [-29, -16], [29, -16], [22, -23]];
function hiddenSpawn(px, pz) {
  const c = camera.position, ok = HIDDEN_SPAWNS.filter(([x, z]) => dist2(x, z, P.x, P.z) > 10 && !losAll(c.x, c.y, c.z, x, 1.2, z) && !losAll(c.x, c.y, c.z, x, .4, z));
  const pool = ok.length ? ok : HIDDEN_SPAWNS; return pool.reduce((b, s) => dist2(s[0], s[1], px, pz) < dist2(b[0], b[1], px, pz) ? s : b, pool[0]);
}
function spawnResponse(n, x, z) {
  n = Math.min(n, DEPOTS.lab.officers); if (n <= 0) return; DEPOTS.lab.officers -= n;
  [x, z] = hiddenSpawn(x, z);
  for (let i = 0; i < n; i++) { const a = spawnActor({ spawned: true, look: 'guardRifle', name: 'Security response officer', team: 'guard', role: 'hunt', x: x + (i % 2) * 1.1 - .5, z: z + Math.floor(i / 2) * 1.1, h: 0, weapon: 'rifle', hp: 100, maxHp: 100, speed: 3.9, app: { fem: Math.random() < .25 } }); a.lastSeen = [P.x, P.z]; a.lastSeenT = G.time; }
}
function updateRogue(dt) {
  if (G.arrest) return;
  G.rogueT += dt;
  const S_ = WANTED.stars, schedule = [[S_ >= 5 ? 4 : 10, 2 + (S_ >= 3), 26, 15, 1], [30, 3, 0, -16, 2], [60, 4, 0, 40, 3], [95, 4, -26, 15, 4], [130, 5, 0, 40, 5]];
  while (G.rogueWave < schedule.length && G.rogueT >= schedule[G.rogueWave][0]) {
    const [, n, x, z, minS] = schedule[G.rogueWave++]; if (S_ < minS) continue; spawnResponse(n, x, z);
    say(G.rogueWave === 1 ? 'Security' : 'Dispatch', G.rogueWave === 1 ? 'Response team moving out of the security office. Weapons free on the shooter.' : G.rogueWave === 3 ? 'Police tactical units are on site. Suspect is armed — use lethal force if needed.' : 'More units inside. Find him.', true, 4);
    if (G.rogueWave === 1) toast('More guards are coming out of the security office!', 3);
  }
  if (G.rogueKill && WANTED.stars >= 4 && !G.rogueCops && G.rogueT - (G.rogueKillT || 0) >= 60 && P.alive) { G.rogueCops = true; arriveRogueCops(); }
  if ((!inNavArea(P.x, P.z) || P.z > 39) && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) { startManhunt(); return; }
  if (!inNavArea(P.x, P.z) || P.z > 39) { if (!G.firedRadio) { G.firedRadio = true; const r = 'You fled the institute after opening fire on your coworkers. Police arrested you at a roadblock two blocks away.'; say('Dispatch', 'Suspect in custody at the Kessler roadblock.', true, 5); endGame('lose', { mode: 'fired', reason: r }, 3); } }
}
const _aimDir = new THREE.Vector3();
function updateAimAt(dt) {
  G.greetCd = (G.greetCd || 0) - dt; G.bumpCd = (G.bumpCd || 0) - dt;
  G.aimAt = null; if (P.sprinting || P.card || !curW()) return;
  camera.getWorldDirection(_aimDir); const o = camera.position; let best = 15, hit = null;
  for (const a of ACTORS) {
    if (!a.alive || a.gone || a.team === 'robber') continue; if (dist2(o.x, o.z, a.x, a.z) > best + 1) continue;
    for (const [sx, sy, sz, r] of hitSpheres(a)) { const t = raySphere(o.x, o.y, o.z, _aimDir.x, _aimDir.y, _aimDir.z, sx, sy, sz, r * 1.3); if (t > 0 && t < best) { best = t; hit = a; } }
  }
  if (hit && raycast(o.x, o.y, o.z, _aimDir.x, _aimDir.y, _aimDir.z, best).box) hit = null;
  G.aimAt = hit;
}
function civBehaviour(a, dt) {
  if (a.fleeing && !inNavArea(a.x, a.z)) { fleeTick(a, dt); return; } // in the city or a building: run away / for the exits
  if (a.fleeing) {
    a.sit = false; a.pose = null; a.lookAt = null; a.crouch = 0;
    // evacuate through the west exit to the muster point in the west lot, then wait there
    const mx = -31.5 + (a.id % 5) * 1.25, mz = 29.2 + (Math.floor(a.id / 5) % 4) * 1.3;
    if (a.mustered) { a.moveSpd = 0; a.pose = a.team === 'civ' && Math.random() < .002 ? 'talk' : a.pose; a.crouch = 0; a.lookAt = [0, 20, 2]; a.h += angWrap(Math.atan2(-mx, 20 - mz) - a.h) * Math.min(1, dt * 3); return; }
    if (!a.path.length) setGoal(a, mx, mz, 0);
    if (followPath(a, 4.6, dt) && dist2(a.x, a.z, mx, mz) < 1.2) { a.mustered = true; a.pose = 'cross'; }
    return;
  }
  a.aiming = false;
  if (a.hostage) return;
  if (a.routine && G.talkTo !== a) { reactToPlayer(a, dt); if (!a.scaredT && routineTick(a, dt)) return; }
  if (!a.home) { a.moveSpd = 0; return; }
  reactToPlayer(a, dt);
  const hm = a.home, away = dist2(a.x, a.z, hm[0], hm[1]) > .5;
  if (away && !a.scaredT && G.talkTo !== a) { if (!a.path.length || a.repathT <= 0) setGoal(a, hm[0], hm[1]); followPath(a, 1.6, dt); npcPose(a, false); }
  else {
    a.moveSpd = 0;
    if (a.lookAt && a.sitK < .5 && !a.def?.pose) { a.h += angWrap(Math.atan2(P.x - a.x, P.z - a.z) - a.h) * Math.min(1, dt * 2); }
    else if (!a.scaredT) { a.h += angWrap(hm[2] - a.h) * Math.min(1, dt * 3); a.waitT -= dt; if (a.waitT <= 0) { a.waitT = rand(4, 10); } }
    npcPose(a, !away);
  }
}
function staffBehaviour(a, dt) {
  if (!a.def || !a.home) { a.moveSpd = 0; return; }
  if (!a.aimT || a.aimT <= 3.2) a.aiming = false;
  reactToPlayer(a, dt);
  if (a.investigating) { // walk over to where shots were fired, then go back
    a.sit = false; a.pose = null;
    if (G.time - a.investigating > 14 || dist2(a.x, a.z, a.invPt[0], a.invPt[1]) < 2.5) { if (G.time - a.investigating > 6) a.investigating = 0; a.moveSpd = 0; a.lookAt = [P.x, P.z, camera.position.y]; a.h += angWrap(Math.atan2(P.x - a.x, P.z - a.z) - a.h) * Math.min(1, dt * 4); return; }
    if (!a.path.length || a.repathT <= 0) setGoal(a, a.invPt[0], a.invPt[1]); followPath(a, 3.2, dt); return;
  }
  if (a.role === 'cover') { a.sit = false; a.pose = null; const p = NAV.post; if (dist2(a.x, a.z, p[0], p[1]) > .5) { if (!a.path.length || a.repathT <= 0) setGoal(a, p[0], p[1]); followPath(a, 2.4, dt); } else { a.moveSpd = 0; a.h += angWrap(0 - a.h) * Math.min(1, dt * 3); } return; }
  if (a.def.patrol) {
    const t = a.def.patrol[a.patrolI]; a.sit = false; a.pose = null;
    if (dist2(a.x, a.z, t[0], t[1]) > .6) { if (!a.path.length || a.repathT <= 0) setGoal(a, t[0], t[1]); followPath(a, 1.5, dt); }
    else { a.moveSpd = 0; a.waitT -= dt; a.pose = 'cross'; if (a.waitT <= 0) { a.waitT = rand(4, 8); a.patrolI = (a.patrolI + 1) % a.def.patrol.length; } }
    return;
  }
  const hm = a.home, away = dist2(a.x, a.z, hm[0], hm[1]) > .5;
  if (away && G.talkTo !== a) { if (!a.path.length || a.repathT <= 0) setGoal(a, hm[0], hm[1]); followPath(a, 1.6, dt); npcPose(a, false); }
  else { a.moveSpd = 0; if (!a.aiming) a.h += angWrap(hm[2] - a.h) * Math.min(1, dt * 3); npcPose(a, !away); }
}
function combatBehaviour(a, dt) {
  if (a.role === 'stack') return;
  const w = a.wpn; const run = a.speed * (a.team === 'robber' ? D.robSpeed : 1);
  if (a.reloadT > 0) { a.reloadT -= dt; if (a.reloadT <= 0) a.mag = w.mag; }
  const t = a.targetVis && a.target && a.target.alive ? a.target : null;
  // robbers: objective handling
  if (a.team === 'robber') {
    if (a.role === 'approach') { // walking from SUV to the door, weapons up
      a.aiming = true; const g = a.approachPt;
      if (G.phase === 'suv' && G.approachT < 3.5 / Math.max(.5, D.robSpeed)) { a.moveSpd = 0; return; } if (!a.path.length) setGoal(a, g[0], g[1]); followPath(a, 1.7 * D.robSpeed, dt); a.h = Math.atan2(g[0] - a.x, g[1] - a.z);
      if (G.executing && P.alive) { a.h = Math.atan2(P.x - a.x, P.z - a.z); a.fireCd -= dt; if (a.fireCd <= 0) { a.fireCd = .12 + Math.random() * .2; aiShoot(a, P); } }
      return;
    }
    if (a.role === 'board') { a.aiming = !!t; const V = a.boardV; if (aiMove(a, V.x - Math.cos(V.h) * 1.6, V.z + Math.sin(V.h) * 1.6, run * 1.1, dt)) { removeActor(a); return; } if (t) { a.h = Math.atan2(t.x - a.x, t.z - a.z); a.fireCd -= dt; if (a.fireCd <= 0 && a.mag > 0) { a.fireCd = .25; a.mag--; aiShoot(a, t); } } return; }
    if (a.extracting > 0) { // at the vault, extracting
      a.moveSpd = 0; a.crouch = Math.min(1, a.crouch + dt * 3); a.aiming = false; a.extracting += dt; G.vaultP = (G.vaultP || 0) + dt / (40 / D.robSpeed);
      if (t && Math.random() < dt * .8) { a.extracting = 0; return; }
      if (G.vaultP >= 1) { a.extracting = 0; G.carrier = a; a.carrier = true; say('Robber', 'I have it! Moving out!', false, 3); toast('The virus has been taken from the vault! Stop the carrier!'); setObj('Stop the robber carrying the virus before he reaches the SUVs.'); a.repathT = 0; }
      return;
    }
    if (G.carrier === a) { // run for the SUV
      const sp = SUVS[0] || { x: -3, z: 31.4 };
      a.aiming = !!t; if (!a.path.length || a.repathT <= 0) setGoal(a, sp.x - 1, sp.z - 2.2);
      followPath(a, run * 1.05, dt); a.crouch = 0;
      if (t) { a.h = Math.atan2(t.x - a.x, t.z - a.z); a.fireCd -= dt; if (a.fireCd <= 0 && a.mag > 0) { a.fireCd = .35; a.mag--; aiShoot(a, t); } }
      if (dist2(a.x, a.z, sp.x, sp.z) < 3.5) startEscape();
      return;
    }
  }
  let goal = null;
  if (a.team === 'robber') {
    if (a.role === 'hold') goal = a.holdPt;
    else if (G.caseDropped) goal = G.casePos;
    else if (G.carrier) goal = [G.carrier.x + Math.sin(a.id) * 2, G.carrier.z + Math.cos(a.id) * 2];
    else if (ACTORS.some(b => b.extracting > 0 && b.alive && b !== a)) goal = [Math.sin(a.id * 1.7) * 7.5, -24.5 - Math.abs(Math.cos(a.id)) * 3];
    else goal = NAV.vault;
    if (G.caseDropped && dist2(a.x, a.z, G.casePos[0], G.casePos[1]) < 1.2) { G.caseDropped = false; G.carrier = a; a.repathT = 0; toast('A robber grabbed the virus case!'); return; }
    if (!G.carrier && !G.caseDropped && a.role === 'assault' && dist2(a.x, a.z, NAV.vault[0], NAV.vault[1]) < 1.8 && !ACTORS.some(b => b.extracting > 0 && b.alive)) { a.extracting = .01; toast('Robbers are cracking the virus vault!'); return; }
  } else {
    if (G.rogue && P.alive && !ACTORS.some(b => b.team === 'robber' && b.alive && !b.gone && !b.downed)) { const sp = WANTED.seen ? null : searchSpot(a); goal = sp ? [sp[0], sp[1]] : [P.x, P.z]; a.goalY = sp ? sp[2] || 0 : P.y || 0; }
    else if (G.helpT > 0 && !G.rogue && dist2(a.x, a.z, P.x, P.z) > 4) goal = [P.x + Math.sin(a.id) * 1.8, P.z + Math.cos(a.id) * 1.8];
    else if (G.carrier) goal = [G.carrier.x, G.carrier.z];
    else if (G.intel && G.time - G.intel[2] < 20) goal = [G.intel[0], G.intel[1]];
    else { let r = null, rd = 1e9; for (const b of ACTORS) if (b.team === 'robber' && b.alive && !b.gone && !b.downed) { const dd = dist2(a.x, a.z, b.x, b.z); if (dd < rd) { rd = dd; r = b; } } goal = r ? [r.x, r.z] : NAV.cont; a.goalY = r ? r.y || 0 : 0; }
  }
  if (t && t === P && (a.team === 'police' || a.team === 'guard') && nonLethal() && P.inCar && PCAR) { /* ≤4 stars, you're in a car: no shooting — close in, guns up, and drag you out once it stops */
    const d = dist2(a.x, a.z, PCAR.x, PCAR.z); a.crouch = 0; a.coverPt = null; a.aiming = d < 14;
    if (d > 3.2) { if (!a.path.length || a.repathT <= 0) { setGoal(a, PCAR.x, PCAR.z); a.repathT = .6; } followPath(a, run, dt); } else a.moveSpd = 0;
    a.h += angWrap(Math.atan2(PCAR.x - a.x, PCAR.z - a.z) - a.h) * Math.min(1, dt * 8);
    if (d < 3.6 && Math.abs(PCAR.v) < 1.2) { G.dragOutT = (G.dragOutT || 0) + dt; if (G.dragOutT > 2.2) { G.dragOutT = 0; exitCar(); P.stunT = Math.max(P.stunT || 0, 1.2); toast('The officers pull you out of the car.', 2.5); } } else if (d > 6) G.dragOutT = Math.max(0, (G.dragOutT || 0) - dt);
    return;
  }
  if (t && t === P && (a.team === 'police' || a.team === 'guard') && nonLethal() && !P.inCar) { // ≤4 stars: run you down and tase you, no cover, no guns
    const d = dist2(a.x, a.z, P.x, P.z); a.crouch = 0; a.coverPt = null; a.aiming = d < 10;
    if (d > 6) { if (!a.path.length || a.repathT <= 0) { setGoal(a, P.x, P.z); a.repathT = .6; } followPath(a, run * 1.15, dt); } else { a.moveSpd = d > 1.6 ? run * .6 : 0; if (d > 1.6) aiMove(a, P.x, P.z, run * .6, dt); }
    a.h += angWrap(Math.atan2(P.x - a.x, P.z - a.z) - a.h) * Math.min(1, dt * 8);
    a.fireCd -= dt; if (a.fireCd <= 0) { a.fireCd = .5; aiShoot(a, P); }
    return;
  }
  if (t) {
    a.aiming = true; a.h += angWrap(Math.atan2(t.x - a.x, t.z - a.z) - a.h) * Math.min(1, dt * 10);
    a.modeT -= dt;
    if (a.modeT <= 0) { a.mode = a.mode === 'peek' ? 'hide' : 'peek'; a.modeT = a.mode === 'peek' ? rand(1.3, 2.6) : rand(.6, 1.4); }
    const d = dist2(a.x, a.z, t.x, t.z);
    const advance = a.team === 'robber' ? (a.role === 'assault' && (d > 14 || G.carrier) && a.mode === 'hide') : (d > 30 && a.mode === 'hide');
    if (a.reloadT > 0) { if (!a.coverPt && a.coverT <= 0) { a.coverPt = chooseCover(a, t); a.coverT = 4; } if (a.coverPt) { const away = dist2(a.x, a.z, a.coverPt[0], a.coverPt[1]) > .3; if (away) aiMove(a, a.coverPt[0], a.coverPt[1], run, dt); else a.moveSpd = 0; a.crouch = clamp(a.crouch + (away ? -4 : 4) * dt, 0, 1); } else reloadStrafe(a, t, run, dt); return; }
    if (advance && goal) { if (!a.path.length || a.repathT <= 0) setGoal(a, goal[0], goal[1]); followPath(a, run * .8, dt); a.crouch = Math.max(0, a.crouch - dt * 4); }
    else if (a.coverPt && dist2(a.x, a.z, a.coverPt[0], a.coverPt[1]) > .3) { aiMove(a, a.coverPt[0], a.coverPt[1], run, dt); a.crouch = 0; }
    else { a.moveSpd = 0; a.crouch = clamp(a.crouch + (a.mode === 'hide' ? 4 : -4) * dt, 0, a.coverPt ? 1 : .55); }
    if (a.mode === 'peek' || a.moveSpd > 0) {
      a.fireCd -= dt;
      if (a.fireCd <= 0) {
        if (a.mag <= 0) { a.reloadT = 2.4; }
        else if (a.burstLeft <= 0) { a.burstLeft = Math.round(rand(w.burst[0], w.burst[1])); a.fireCd = rand(.3, .8); }
        else { aiShoot(a, t); a.burstLeft--; a.mag--; a.fireCd = 60 / w.rpm * rand(1, 1.6); }
      }
    }
  } else {
    a.crouch = Math.max(0, a.crouch - dt * 3); a.coverPt = null;
    a.aiming = G.time - a.lastSeenT < 6;
    const g = a.lastSeen && G.time - a.lastSeenT < 5 && a.role !== 'hold' ? a.lastSeen : goal;
    if (g && dist2(a.x, a.z, g[0], g[1]) > (g === NAV.vault ? .4 : 1.5)) { if (!a.path.length || a.repathT <= 0) setGoal(a, g[0], g[1]); followPath(a, run, dt); }
    else a.moveSpd = 0;
    if (a.moveSpd > 0) a.h += angWrap(Math.atan2((a.path[0] || g)[0] - a.x, (a.path[0] || g)[1] - a.z) - a.h) * Math.min(1, dt * 8);
    if (a.mag < w.mag * .5 && a.reloadT <= 0) a.reloadT = 2.2;
  }
}

// ---------------------------------------------------------------- spawning
function spawnRobber(x, z, role) {
  const a = spawnActor({ look: 'robber', name: 'Masked gunman', team: 'robber', role, x, z, h: Math.PI, weapon: 'akm', hp: 100, speed: 3.7 });
  return a;
}
function spawnPolice(x, z, n, swat) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(spawnActor({ spawned: true, look: swat || i % 2 ? 'swat' : 'police', name: swat ? 'SWAT operator' : 'Police officer', team: 'police', role: 'defend', x: x + (i % 3) * 1.2 - 1.2, z: z + Math.floor(i / 3) * 1.4, h: Math.PI, weapon: 'rifle', hp: 100, maxHp: 100, speed: 3.9 }));
  return out;
}
function suvArrive(i) {
  const V = makeVehicle('suv'); VEH.push(V); SUVS.push(V); V.idx = i; V.arrive = arrivalPath(i); V.s = 0; V.state = 'arrive';
  const p = V.arrive.at(0); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); return V;
}
function suvPark(i) { const V = makeVehicle('suv'); VEH.push(V); SUVS.push(V); V.idx = i; V.state = 'parked'; const sp = SUV_SPOTS[i]; V.x = sp[0]; V.z = sp[1]; V.h = sp[2]; placeVehicle(V); return V; }

// ---------------------------------------------------------------- vehicles
function spawnPlayerCar() { PCAR = makeVehicle('interceptor'); PCAR.owned = true; PCAR.x = 15; PCAR.z = 30.2; PCAR.h = -Math.PI / 2; PCAR.steer = 0; PCAR.player = true; placeVehicle(PCAR); VEH.push(PCAR);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .3), new THREE.MeshBasicMaterial({ map: signTex('SECURITY', '#2b2e33', '#f2c230', 256, 60) })); for (const s of [-1, 1]) { const m = t.clone(); m.position.set(s * .96, .75, 0); m.rotation.y = s * Math.PI / 2; PCAR.g.add(m); } }
const PEDS = [];
function spawnPeds() {
  const blocks = [[0, 90], [90, 90], [-90, 90], [0, -90], [-90, -90], [-90, 0], [90, 0]];
  for (let i = 0; i < 16; i++) {
    const [bx, bz] = blocks[i % blocks.length], e = 35.3 + (i % 2) * .9, c = [[bx - e, bz - e], [bx + e, bz - e], [bx + e, bz + e], [bx - e, bz + e]];
    const path = new Path(i % 2 ? c : c.slice().reverse(), 2, true);
    const a = spawnActor({ look: 'civilian', name: 'Pedestrian', team: 'civ', role: 'ped', x: 0, z: 0, h: 0, hp: 60, speed: 1.3, app: { fem: Math.random() < .45 } });
    a.path2 = path; a.ps = rand(0, path.len); a.pspd = rand(1.05, 1.45); a.panic = 0; PEDS.push(a);
    const p = path.at(a.ps); a.x = p.x; a.z = p.z; a.h = p.h; a.m.g.position.set(a.x, 0, a.z);
  }
}
function pedBehaviour(a, dt) {
  const ls = G.lastShot; if (ls && G.time - ls[2] < 12 && dist2(a.x, a.z, ls[0], ls[1]) < 70) a.panic = 8;
  if (['assault', 'rogue', 'manhunt'].includes(G.phase) && dist2(a.x, a.z, 0, 30) < 80) a.panic = Math.max(a.panic, 2);
  a.panic = Math.max(0, a.panic - dt);
  let sp = a.panic > 0 ? 4.3 : a.pspd; if (dist2(a.x, a.z, P.x, P.z) < .9 && !a.panic) sp = 0;
  a.ps += sp * dt; const p = a.path2.at(a.ps); a.moveSpd = sp; a.x = p.x; a.z = p.z; a.h += angWrap(p.h - a.h) * Math.min(1, dt * 6);
  a.pose = null; a.lookAt = dist2(a.x, a.z, P.x, P.z) < 5 ? [P.x, P.z, camera.position.y] : null;
}
function spawnTraffic() {
  const skip = (bx, bz) => (bx === 180 || bx === 270) && (bz === -270 || bz === -180);
  const blocks = []; for (const bx of BLOCKS) for (const bz of BLOCKS) if (!skip(bx, bz)) blocks.push([bx, bz]);
  const near = [[0, 90], [-90, 90], [90, 90], [0, -90], [-90, -90], [180, 90], [-180, 0]];
  const nT = (VIDEO.crowd || 0) > 0 ? 10 : 40; /* with crowds on, the street traffic is the instanced crowd; a few full cars stay for the story */
  for (let i = 0; i < nT; i++) {
    const [bx, bz] = i < 14 ? near[i % near.length] : blocks[Math.floor(Math.random() * blocks.length)]; const c = [[bx - 45, bz - 45], [bx + 45, bz - 45], [bx + 45, bz + 45], [bx - 45, bz + 45]];
    const dirn = Math.random() < .5 ? c : c.slice().reverse(); const pts = laneOffset([dirn[3], ...dirn, dirn[0]], (VIDEO.crowd || 0) > 0 ? 2.1 : 3.4).slice(1, 5); /* with crowds on, in the crowd's inner lane, not straddling two */
    const tr = Math.random(), type = tr < .12 ? 'van' : tr < .27 ? 'suv' : tr < .35 ? 'interceptor' : 'sedan';
    const V = makeVehicle(type, pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0x2e5d3b, 0xc9a227, 0x8a8d91, 0xe8e8e6, 0x111111, 0x5a2f6a, 0x3b4a5a])); V.path = new Path(pts, 10, true); V.s = (i * 37.7) % V.path.len + rand(0, 6); V.spd = rand(9, 13); V.traffic = true; V.cur = V.spd;
    const p = V.path.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); TRAFFIC.push(V);
  }
}
function updateVehicles(dt) {
  const simR = VIDEO.sim * CHUNK, spx = P.inCar && PCAR ? PCAR.x : P.x, spz = P.inCar && PCAR ? PCAR.z : P.z;
  for (const V of TRAFFIC) {
    if (Math.max(Math.abs(V.x - spx), Math.abs(V.z - spz)) > simR) continue; // beyond simulation distance: frozen
    // brake for the player / player car ahead
    if (V.crashed) { V.cur = 0; V.v = 0; continue; }
    const pan = typeof AFTER !== 'undefined' && AFTER.panic; /* after the bomb: no speed limit, no lights — and real crashes */
    const fx = Math.sin(V.h), fz = Math.cos(V.h); let block = false, hitU = null;
    const chk = (x, z, r) => { const dx = x - V.x, dz = z - V.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < r && l < 2.4) { block = true; return true; } return false; };
    if (pan) { for (const U of VEH) if (U !== V && U.g.visible && !U.gone && dist2(U.x, U.z, V.x, V.z) < 6 && chk(U.x, U.z, 3.6)) hitU = U; block = false;
      if (hitU && (V.cur || 0) > 6) { V.crashed = true; V.cur = 0; V.v = 0; V.dmg = Math.max(V.dmg || 0, .6); if (hitU.traffic) { hitU.crashed = true; hitU.cur = 0; } hitU.dmg = Math.max(hitU.dmg || 0, .5); const d = Math.hypot(V.x - P.x, V.z - P.z); if (d < 140) { AU.tone(55, .5, 'square', clamp(.35 * (1 - d / 140), .03, .35)); AU.tone(140, .25, 'sawtooth', .12, .03); } continue; } }
    else { if (Math.abs((P.y || 0) - (V.y || 0)) < 2.5) chk(P.x, P.z, 11); for (const U of VEH) if (U !== V && U.g.visible && (!U.traffic || dist2(U.x, U.z, V.x, V.z) < 11) && !(V.elev && U.elev && Math.cos(U.h - V.h) < .7) && Math.abs((U.y || 0) - (V.y || 0)) < 3) { if (chk(U.x, U.z, 9)) continue;
        /* crossing traffic at a junction: whoever is further from the crossing point waits (no driving through the side of a car) */
        if (Math.abs(Math.cos(U.h - V.h)) < .55 && dist2(U.x, U.z, V.x, V.z) < 13) { const dx = U.x - V.x, dz = U.z - V.z, f = dx * fx + dz * fz, myLat = Math.abs(dx * fz - dz * fx), ufx = Math.sin(U.h), ufz = Math.cos(U.h), uLat = Math.abs(-dx * ufz + dz * ufx); if (f > 0 && f < 11 && myLat < 6 && myLat < uLat) block = true; } }
      /* the instanced crowd cars around (downtown and the Helix District) */
      if (!block && typeof ambCarsNear === 'function') for (const c of ambCarsNear(V.x, V.z)) { if (chk(c.x, c.z, 8)) break; } /* highway cars only brake for their own lane; nothing brakes for a car on another level */
      for (const a of ACTORS) if (a.alive && !a.gone && a.role === 'ped') chk(a.x, a.z, 6);
      if (!block && typeof trafficRed === 'function' && trafficRed(V)) block = true; /* red light ahead */ }
    /* stuck behind you (or your car): a honk, then a longer one */
    if (block && !pan && Math.hypot((P.inCar && PCAR ? PCAR.x : P.x) - V.x, (P.inCar && PCAR ? PCAR.z : P.z) - V.z) < 13 && !(typeof trafficRed === 'function' && trafficRed(V))) { V.hornT = (V.hornT || 0) + dt; if (V.hornT > 2.2 && !(V.hornCd > G.time)) { V.hornCd = G.time + rand(2.5, 5); carHorn(V.x, V.z, V.hornT > 6 ? rand(.9, 1.6) : rand(.2, .45)); } } else V.hornT = 0;
    V.cur = lerp(V.cur || 0, block ? 0 : V.spd * (pan ? 2.3 : 1) * (1 - Math.min(.5, V.path.curv(V.s) * .8)), Math.min(1, dt * (block ? 5 : pan ? 2 : 1.2)));
    V.s += V.cur * dt; const p = V.path.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; V.v = V.cur; if (V.elev) vehHeightAt(V, dt); placeVehicle(V); spinWheels(V, dt);
  }
  for (const V of SUVS) updateSUV(V, dt);
  for (const V of CONVOY) updateConvoy(V, dt);
  for (const V of BACKUP_CARS) updateBackupCar(V, dt);
  for (const V of PURSUERS) updatePursuer(V, dt);
  updateArrivals(dt);
  if (PCAR && !P.inCar) { PCAR.v *= Math.pow(.2, dt); }
}
function updateSUV(V, dt) {
  if (!V.g.visible) return;
  if (V.state === 'arrive') {
    V.s += 13 * dt; const p = V.arrive.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; V.v = 13;
    if (V.s >= V.arrive.len - .1) { V.state = 'parked'; V.h = SUV_SPOTS[V.idx][2]; V.v = 0; if (V.onArrive) V.onArrive(V); }
  } else if (V.state === 'drive') {
    const base = 27 * D.robSpeed * (V.slowed ? .4 : 1);
    const target = base * (1 - Math.min(.6, V.route.curv(V.s) * .85));
    V.v = lerp(V.v, target, Math.min(1, dt * .9)); if (V.spin) V.v = Math.max(0, V.v - 18 * dt);
    V.s += V.v * dt; const p = V.route.at(V.s); V.x = p.x + (V.lat || 0) * -Math.cos(p.h); V.z = p.z + (V.lat || 0) * Math.sin(p.h); V.h = p.h;
    if (V.spin) { V.spinA += dt * 6 * Math.max(.2, V.v / 20); V.h += V.spinA; }
    // gunmen firing from windows at the player
    V.gunT = (V.gunT || 0) - dt;
    if (V.gunT <= 0 && P.alive && !V.spin) { V.gunT = rand(.8, 1.6); const d = dist2(V.x, V.z, P.x, P.z);
      if (d < 45 && los(V.x, 1.6, V.z, P.x, P.inCar ? 1.2 : 1.5, P.z)) { const hit = Math.random() < .28 * (1 - d / 60); tracer(V.x, 1.6, V.z, P.x + (hit ? 0 : rand(-2, 2)), 1.2, P.z + (hit ? 0 : rand(-2, 2)), 0xffc07a); muzzle(V.x, 1.6, V.z); AU.at(V.x, 1.5, V.z, () => AU.shot(clamp(1 - d / 80, .05, .6), .3)); if (hit) damagePlayer(14 * D.robDmg, { reason: 'Gunmen in the getaway SUVs shot you during the pursuit.' }); } }
    if (V.s >= V.route.len - 1) { V.g.visible = false; }
  }
  placeVehicle(V); spinWheels(V, dt);
}
function updateConvoy(V, dt) {
  const car = G.carrierV; const lead = car && car.g.visible ? car.s : JAM_S;
  const so = V.sOff || 0; let goal = Math.min(lead + so - 26 - V.idx * 13, JAM_S + so - 12 - V.idx * 9);
  const want = clamp((goal - V.s) * .9 + (car ? car.v : 0), 0, 42); V.v = lerp(V.v, want, Math.min(1, dt * 1.5));
  V.s = Math.max(V.s, V.s + V.v * dt); const p = V.route.at(V.s); V.x = p.x + V.lat * -Math.cos(p.h); V.z = p.z + V.lat * Math.sin(p.h); V.h = p.h; placeVehicle(V); spinWheels(V, dt);
  V.gunT = (V.gunT || rand(0, 2)) - dt;
  if (V.gunT <= 0 && car && car.g.visible && dist2(V.x, V.z, car.x, car.z) < 50) { V.gunT = rand(.7, 2); tracer(V.x, 1.5, V.z, car.x + rand(-1.5, 1.5), 1.2, car.z + rand(-1.5, 1.5), 0xbfe0ff); muzzle(V.x, 1.5, V.z); AU.at(V.x, 1.5, V.z, () => AU.shot(clamp(1 - dist2(V.x, V.z, P.x, P.z) / 90, .03, .5), 0)); }
}
function updateBackupCar(V, dt) {
  // follow the breadcrumb trail the player leaves
  if (V.parked) { V.v = 0; return; }
  const tgt = CRUMBS[Math.min(V.ci, CRUMBS.length - 1)]; if (!tgt) return;
  const dx = tgt[0] - V.x, dz = tgt[1] - V.z, d = Math.hypot(dx, dz);
  const gap = dist2(V.x, V.z, P.x, P.z); const ahead = V.idx === 0 ? null : BACKUP_CARS[V.idx - 1];
  let want = 34; if (gap < 14 + V.idx * 9) want = 0; if (ahead && dist2(V.x, V.z, ahead.x, ahead.z) < 10) want = 0;
  V.v = lerp(V.v, want, Math.min(1, dt * 2));
  if (d < 3 && V.ci < CRUMBS.length - 1) V.ci++;
  if (V.ci >= CRUMBS.length - 1 && d < 2.5) V.v = 0;
  if (d > .5) { const h = Math.atan2(dx, dz); V.h += angWrap(h - V.h) * Math.min(1, dt * 5); V.x += Math.sin(V.h) * V.v * dt; V.z += Math.cos(V.h) * V.v * dt; }
  placeVehicle(V); spinWheels(V, dt);
  if (G.phase === 'safehouse' && !P.inCar && dist2(P.x, P.z, SAFEHOUSE.door.x, SAFEHOUSE.door.z) < 70 && V.v < 2 && !V.parked && gap < 90) {
    V.parked = true; const ofs = [[-3, 2.5], [2.5, 3], [0, 4.5], [-1.5, 5.5], [3, 5], [-4, 4.5]];
    V.crew = spawnPolice(V.x + 2, V.z + 2, 2, true).map((o, i) => { o.role = 'stack'; o.stackPt = [SAFEHOUSE.door.x + ofs[(V.idx * 2 + i) % 6][0], SAFEHOUSE.door.z + ofs[(V.idx * 2 + i) % 6][1]]; return o; });
  }
}

// player driving
function enterCar() { if (!PCAR) return; P.inCar = PCAR; PCAR.v = PCAR.v || 0; PCAR.lightsOn = ['escape', 'chase', 'safehouse', 'jam'].includes(G.phase); AU.engineSet(true, 0); if (G.inCarSince == null && G.phase === 'chase') G.inCarSince = G.chaseT; G.stopT = 0; VM.visible = false; }
function buildCockpit(V) {
  if (V.model) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; V.cockpit = { g: new THREE.Group(), spin: new THREE.Group(), gc: c, gt: { needsUpdate: false }, last: -1 }; return; } // real interior
  const S = VSPEC[V.type], w = S.w, K = new Kit(), dk = 0x1c1e21, gr = 0x2c2f33, lt = 0x55595e;
  const cab = S.cab, bY = cab[0][1], rY = Math.max(...cab.map(p => p[1])), wz = cab[0][0], tz = cab[1][0];
  K.add('base', rbox(w - .16, .3, .6, .06), dk, 0, bY - .04, wz - .3); // dashboard
  K.add('base', rbox(w - .2, .08, .35, .03), gr, 0, bY + .1, wz - .42);
  K.add('base', rbox(.46, .12, .2, .04), dk, .4, bY + .16, wz - .62); // instrument hood
  K.add('base', rbox(.28, .5, .5, .05), gr, 0, bY - .25, -.1); // centre console
  K.add('poly', rbox(.24, .16, .02, .01), 0x111111, -.12, bY + .2, wz - .655, .35, 0, 0); // MDT laptop
  K.add('base', rbox(.12, .05, .14, .02), 0x111111, .02, bY - .02, -.28); // radio
  for (const s of [-1, 1]) {
    K.seg('base', dk, [s * (w / 2 - .12), bY, wz - .02], [s * (w / 2 - .17), rY - .02, tz - .05], .05, .05, 8); // A pillars
    K.add('base', rbox(.08, .45, .9, .03), gr, s * (w / 2 - .1), bY - .15, -.3); // door panels
    K.add('base', rbox(.05, .02, .9, .01), lt, s * (w / 2 - .13), bY + .07, -.3);
    K.add('base', rbox(.06, rY - bY, .14, .02), dk, s * (w / 2 - .09), (bY + rY) / 2, -.85); // B pillars
  }
  K.add('base', rbox(w - .14, .03, (tz - cab[2][0]) + .1, .01), 0x8c8a84, 0, rY - .03, (tz + cab[2][0]) / 2); // headliner
  K.add('base', rbox(.24, .06, .02, .01), 0x111111, 0, rY - .12, tz - .15); K.add('lens', rbox(.22, .05, .005, .005), 0x8aa0b0, 0, rY - .12, tz - .162);
  K.add('base', rbox(.36, .02, .16, .01), dk, .4, rY - .07, tz - .12, .3); // sun visor
  const g = new THREE.Group(); K.build(g);
  // gauges (canvas, updated live)
  const gc = document.createElement('canvas'); gc.width = 256; gc.height = 96; const gt = new THREE.CanvasTexture(gc); gt.encoding = THREE.sRGBEncoding;
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(.4, .15), new THREE.MeshBasicMaterial({ map: gt, toneMapped: false })); gm.position.set(.4, bY + .13, wz - .52); gm.rotation.set(.25, Math.PI, 0); g.add(gm);
  const mdt = document.createElement('canvas'); mdt.width = 256; mdt.height = 160; const mx = mdt.getContext('2d'); mx.fillStyle = '#0d1a24'; mx.fillRect(0, 0, 256, 160); mx.fillStyle = '#5ad1ff'; mx.font = '600 16px Barlow, Arial'; mx.fillText('DISPATCH · UNIT 4-SEC-12', 10, 22); mx.fillStyle = '#9fe0a0'; ['PRIORITY 1 — ARMED ROBBERY', 'HELIX INSTITUTE · 3 BLK SUV', 'ALL UNITS RESPOND'].forEach((t, i) => mx.fillText(t, 10, 56 + i * 26));
  const mt = new THREE.CanvasTexture(mdt); mt.encoding = THREE.sRGBEncoding; const mm = new THREE.Mesh(new THREE.PlaneGeometry(.21, .13), new THREE.MeshBasicMaterial({ map: mt, toneMapped: false })); mm.position.set(-.12, bY + .2, wz - .67); mm.rotation.set(.35, Math.PI, 0); g.add(mm);
  // steering wheel with gloved hands
  const wheel = new THREE.Group(); wheel.position.set(.4, bY + .1, wz - .86); wheel.rotation.order = 'YXZ'; wheel.rotation.set(-.42, Math.PI, 0); g.add(wheel);
  const spin = new THREE.Group(); wheel.add(spin); const KW = new Kit();
  KW.add('base', new THREE.TorusGeometry(.18, .018, 8, 28), 0x161616); KW.add('base', gCyl(14), 0x222222, 0, 0, 0, 0, 0, 0, .055, .05, .055);
  for (const a of [0, Math.PI / 2 * 3, Math.PI]) KW.add('base', gBox(), 0x1d1d1d, Math.cos(a) * .09, Math.sin(a) * .09, 0, 0, 0, a, .18, .03, .02);
  for (const sd of [-1, 1]) { const hx = sd * .17, hy = .05; KW.add('base', rbox(.06, .1, .07, .02), 0x1c1c1e, hx, hy, .02); KW.add('base', rbox(.05, .06, .04, .015), 0x3a3b3d, hx + sd * .01, hy + .01, .05); }
  KW.build(spin);
  for (const sd of [-1, 1]) { // forearms in sleeves reaching back toward the driver
    const arm = new Kit(); arm.seg('base', 0x1f2a44, [sd * .17, .05, .05], [sd * .26, -.1, .45], .04, .05, 10); arm.build(wheel);
  }
  g.visible = false; V.g.add(g);
  V.cockpit = { g, spin, gc, gt, last: -1 };
}
function updateCockpit(V, dt) {
  if (!V.cockpit) buildCockpit(V);
  const C = V.cockpit; C.g.visible = camMode === 1;
  C.spin.rotation.z = V.steer * 4.2;
  const kmh = Math.round(Math.abs(V.v) * 3.6); if (kmh !== C.last) { C.last = kmh; const x = C.gc.getContext('2d'); x.fillStyle = '#07090b'; x.fillRect(0, 0, 256, 96);
    x.strokeStyle = '#2a3036'; x.lineWidth = 6; x.beginPath(); x.arc(64, 70, 50, Math.PI, TAU); x.stroke(); const a = Math.PI + clamp(kmh / 220, 0, 1) * Math.PI; x.strokeStyle = '#ff5a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 70); x.lineTo(64 + Math.cos(a) * 46, 70 + Math.sin(a) * 46); x.stroke();
    x.fillStyle = '#e8f2f6'; x.font = '700 40px "Barlow Condensed", Arial'; x.textAlign = 'right'; x.fillText(kmh, 220, 58); x.font = '500 16px Barlow, Arial'; x.fillStyle = '#8aa'; x.fillText('km/h', 220, 80);
    x.fillStyle = V.lightsOn ? '#3a7bff' : '#334'; x.fillRect(130, 12, 22, 10); x.fillStyle = V.lightsOn ? '#ff3a3a' : '#433'; x.fillRect(156, 12, 22, 10); C.gt.needsUpdate = true; }
}
function driverEye(V) {
  if (V._eye) return V._eye; const S = VSPEC[V.type] || VSPEC.sedan, cab = S.cab;
  if (!cab) return V._eye = { y: 1.3, z: 0 };
  const bY = cab[0][1], rY = Math.max(...cab.map(p => p[1])), wz = cab[0][0];
  return V._eye = { y: Math.min(rY - .14, bY + (rY - bY) * .6), z: wz - 1.3 };
}
// is a point inside something solid (buildings, walls, parked cars)?
function pointSolid(x, y, z) {
  const a = GRID.get(gkey(Math.floor(x / CELL), Math.floor(z / CELL))); if (!a) return false;
  for (const b of a) if (blocking(b) && !b.ghost && !b.car && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return true;
  return false;
}
function exitCarCockpit() { if (PCAR && PCAR.cockpit) PCAR.cockpit.g.visible = false; }
function exitCar() {
  if (Math.abs(PCAR.v) > 6) { toast('Slow down before you bail out!'); return; }
  exitCarCockpit(); INPUT.clicked = false;
  const V = PCAR; P.inCar = null; P.x = V.x + Math.cos(V.h) * 1.8; P.z = V.z - Math.sin(V.h) * 1.8; P.y = floorY(P.x, P.z, (V.y || 0) + .3); P.yaw = V.h + Math.PI; P.pitch = 0;
  collideCircle(P, .34, P.y, P.y + 1.75); AU.engineSet(false); AU.sirenSet(false); camera.fov = VIDEO.fov; camera.updateProjectionMatrix(); camera.rotation.z = 0;
}
let camMode = 1;
function updatePlayerCar(dt) {
  const V = PCAR, k = KEYS;
  let thr = k.KeyW || k.ArrowUp ? 1 : 0, brk = k.KeyS || k.ArrowDown ? 1 : 0, st = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0), hb = k.ShiftLeft || k.ShiftRight;
  INPUT.clicked = false; if (!P.alive) { thr = st = 0; brk = V.v > .3 ? 1 : 0; hb = false; } /* nobody at the wheel: it rolls to a stop */
  if (!V.golf && typeof fuelTick === 'function' && !fuelTick(V, dt, thr)) thr = 0; /* empty tank: no power */
  const S = carSpec(V), max = V.golf ? cartMax(V) * (1 - Math.min(.2, (V.dmg || 0) / 300)) : S.top * (1 - Math.min(.55, (V.dmg || 0) / 120)); if (V.golf && V.v > max) V.v = Math.max(max, V.v - 6 * dt);
  if (G.forceBrake > 0) { G.forceBrake -= dt; V.v = Math.max(0, V.v - 30 * dt); }
  else {
    if (thr) V.v += (V.v < 0 ? S.brk : S.acc * (1 - V.v / max)) * dt;
    if (brk) { V.v -= (V.v > 0 ? S.brk : S.acc * .65) * dt; V.v = Math.max(V.v, -12); }
    if (!thr && !brk) V.v -= Math.sign(V.v) * Math.min(Math.abs(V.v), 2.2 * dt);
    if (hb) V.v -= Math.sign(V.v) * Math.min(Math.abs(V.v), S.brk * .53 * dt);
  }
  if (G.spiked) { V.v = Math.min(V.v, 11) * (1 - dt * .7); }
  const steerMax = .6 * S.turn / (1 + Math.abs(V.v) * .05); V.steer = lerp(V.steer, st * steerMax + (G.spiked ? Math.sin(G.time * 19) * .06 : 0), Math.min(1, dt * 6));
  V.h += V.v / 2.8 * Math.tan(V.steer) * (hb ? 1.5 : 1) * dt;
  let fx = Math.sin(V.h), fz = Math.cos(V.h);
  V.x += fx * V.v * dt; V.z += fz * V.v * dt; vehHeightAt(V, dt); const vy0 = V.y || 0;
  let impact = 0, idx = 0, idz = 0;
  collideCircle.car = { v: V.v, h: V.h, V }; /* street furniture breaks away instead of stopping the car */
  const kq = Math.max(.35, (V.l || 4.6) / 2 - .85); for (const kk of [kq, -kq]) { /* the circles fit the car's own length (a Smart is 2.7 m) */
    const p = { x: V.x + fx * kk, z: V.z + fz * kk }; const r = collideCircle(p, 1.0, vy0, vy0 + 1.4);
    if (r.hit) { V.x += p.x - (V.x + fx * kk); V.z += p.z - (V.z + fz * kk); const im = Math.abs(V.v * (fx * r.nx + fz * r.nz)); if (im > impact) { impact = im; idx = -r.nx; idz = -r.nz; } }
  }
  collideCircle.car = null;
  for (const U of VEH) {
    if (U === V || !U.g.visible || Math.abs((U.y || 0) - (V.y || 0)) > 2.5) continue; const d = dist2(V.x, V.z, U.x, U.z); if (!(d <= 3.4) || d < 1e-3) continue; /* !(<=) also skips a NaN distance */
    const nx = (V.x - U.x) / d, nz = (V.z - U.z) / d; V.x += nx * (3.4 - d); V.z += nz * (3.4 - d);
    const rel = Math.abs((fx * V.v - Math.sin(U.h) * (U.v || 0)) * nx + (fz * V.v - Math.cos(U.h) * (U.v || 0)) * nz); const im = rel * (U.pursuer ? .45 : .9); if (im > impact) { impact = im; idx = -nx; idz = -nz; } if (rel > 3) deformCar(U, nx, nz, rel * .8); if (rel > 5 && !U.pursuer && typeof recklessEvent === 'function') recklessEvent('crash'); if (U.pursuer && rel > 4) { U.v *= .5; P.kick += .03; }
  }
  if (impact > 2) {
    V.v *= impact > 6 ? .3 : .8; AU.tone(70, .25, 'sawtooth', clamp(impact / 25, .05, .4)); AU.tone(1800, .12, 'square', clamp(impact / 60, .02, .2)); P.kick += .02 + impact * .004;
    deformCar(V, idx, idz, impact); if (impact > 7) for (let i = 0; i < 8; i++) puff(V.x + idx * 2, .8, V.z + idz * 2, 0x9fb8c8, 1, 3);
    if (impact > 8 && impact <= 22 && !CHEAT.god) { const hurt = (impact - 8) * 3.2; P.hp -= hurt; addWound(Math.random() < .5 ? 'torso' : Math.random() < .5 ? 'head' : (Math.random() < .5 ? 'legL' : 'legR')); $('vign').style.opacity = .7; later(0.3, () => $('vign').style.opacity = 0); toast(`Crash at ${Math.round(impact * 3.6)} km/h — you're hurt.`, 2.5); if (P.hp <= 0) { P.hp = 0; killPlayer(`You crashed at ${Math.round(impact * 3.6)} km/h and didn't walk away from it.`); } }
  }
  if (impact > 22) { const kmh = impact * 3.6; deformCar(V, idx, idz, impact * 1.5);
    /* a chance, not a sentence: none below 80 km/h, 40% at 96, 50% at 110, 60% at 130 (and on up to 95%) */
    const arm = V.upg && V.upg.armor ? .5 : 1, pDie = (kmh < 130 ? 0 : Math.min(.5, .15 + (kmh - 130) * .0125)) * arm; /* armor plating halves it */ /* only a big crash can kill you: from 15% at 130 km/h up to 50% at 158+ */
    if (!CHEAT.god && Math.random() < pDie) { P.hp = 0; killPlayer(`You crashed at ${Math.round(kmh)} km/h. The car folded around you.`); }
    else if (!CHEAT.god) { const hurt = Math.min(P.hp - 8, (18 + Math.max(0, kmh - 79) * .6) * arm); P.hp -= Math.max(0, hurt); /* smaller crashes hurt, they don't kill */ addWound('head'); addWound('torso'); P.stunT = Math.max(P.stunT || 0, 1.2); $('vign').style.opacity = .9; later(.6, () => $('vign').style.opacity = 0); toast(`Huge crash at ${Math.round(kmh)} km/h — you're badly hurt.`, 3); if (P.hp <= 0) killPlayer(`You crashed at ${Math.round(kmh)} km/h and didn't survive your injuries.`); } }
  if ((V.dmg || 0) > 25) { V.smT = (V.smT || 0) - dt; if (V.smT <= 0) { V.smT = V.dmg > 55 ? .08 : .2; smokePuff(V.x + Math.sin(V.h) * (V.l / 2 - .8), 1.2, V.z + Math.cos(V.h) * (V.l / 2 - .8), V.dmg > 55); } }
  placeVehicle(V); spinWheels(V, dt);
  P.x = V.x; P.z = V.z; P.moving = Math.abs(V.v) > 1; P.crouch = 0;
  AU.engineSet(true, V.v); AU.sirenSet(!!V.lightsOn, .025);
  // camera
  fx = Math.sin(V.h); fz = Math.cos(V.h);
  if (camMode === 0) {
    // chase camera: pulled in toward the car when a wall or building is in the way, so it never ends up inside geometry
    const S_ = VSPEC[V.type] || VSPEC.sedan, back = 5.5 + S_.l * .65, up = 1.6 + (S_.cab ? Math.max(...S_.cab.map(p => p[1])) : 1.4);
    const vy = V.y || 0; let k = 1; for (let t = .25; t <= 1.001; t += .125) { const px = V.x - fx * back * t, pz = V.z - fz * back * t; if (pointSolid(px, vy + up * t + .6, pz)) { k = Math.max(.22, t - .15); break; } }
    const want = new THREE.Vector3(V.x - fx * back * k, vy + Math.max(1.4, up * (.55 + .45 * k)), V.z - fz * back * k); camera.position.lerp(want, Math.min(1, dt * 6));
    if (pointSolid(camera.position.x, camera.position.y, camera.position.z)) camera.position.copy(want);
    camera.lookAt(V.x + fx * 6, 1.2 + (V.y || 0), V.z + fz * 6);
  } else {
    // driver's eye point from this vehicle's own cabin (sedans sit low, vans and the SWAT truck high), behind the wheel
    const bump = Math.sin(G.time * 23) * Math.min(.006, Math.abs(V.v) * .0002) + (P.kick || 0) * .2, E = driverEye(V);
    const ex = E.x != null ? E.x : .4; camera.position.set(V.x + fx * E.z + Math.cos(V.h) * ex, E.y + bump + (V.y || 0), V.z + fz * E.z - Math.sin(V.h) * ex);
    camera.rotation.set(-.06 + P.pitch * .5 + (V.pitch || 0), V.h + Math.PI + P.lookOff, -V.steer * Math.min(1, Math.abs(V.v) / 25) * .06);
  }
  updateCockpit(V, dt); P.kick = (P.kick || 0) * Math.pow(.001, dt); /* recoil/bumps fade in the car too (it used to pile up and lift the camera) */
  camera.fov = VIDEO.fov - (camMode ? 5 : 0) + Math.min(12, Math.abs(V.v) * .25); camera.updateProjectionMatrix();
  VM.visible = false;
  if (G.phase === 'safehouse' || G.sBackup) { const l = CRUMBS[CRUMBS.length - 1]; if (!l || dist2(l[0], l[1], V.x, V.z) > 6) CRUMBS.push([V.x, V.z]); }
}

// ---------------------------------------------------------------- surrender & arrest
let HANDSUP = null, CUFFS = null;
function buildArrestVM() {
  const gl = 0x1c1c1e, pad = 0x3a3b3d, slv = 0x1f2a44;
  HANDSUP = new THREE.Group(); const K = new Kit();
  for (const s of [-1, 1]) {
    const x = s * .2, M = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, -.34), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -s * .18)), new THREE.Vector3(1, 1, 1));
    const add = (geo, col, px, py, pz, rx = 0, ry = 0, rz = 0) => K.addM('base', geo, col, M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))));
    add(rbox(.085, .095, .03, .012), gl, 0, 0, 0); add(rbox(.06, .05, .012, .006), pad, 0, .005, .016);
    for (let i = 0; i < 4; i++) add(limbGeo(.011, .0095, i === 0 || i === 3 ? .06 : .07, 6), gl, (i - 1.5) * .02, .045, 0, Math.PI, 0, (i - 1.5) * -.06);
    add(limbGeo(.012, .01, .055, 6), gl, -s * .045, -.01, .0, Math.PI, 0, s * 1.0);
    K.seg('base', 0x15161a, [x + s * .005, -.05, -.34], [x + s * .015, -.09, -.33], .036, .038, 10);
    K.seg('base', slv, [x + s * .015, -.09, -.33], [x + s * .12, -.55, -.24], .042, .055, 12);
  }
  K.build(HANDSUP); HANDSUP.visible = false; vmScene.add(HANDSUP);
  CUFFS = new THREE.Group(); const C = new Kit();
  for (const s of [-1, 1]) {
    C.add('base', rbox(.07, .065, .095, .02), gl, s * .05, -.21, -.36, .2); C.add('base', rbox(.05, .03, .06, .01), pad, s * .05, -.185, -.37, .2);
    C.add('metal', new THREE.TorusGeometry(.04, .009, 6, 18), 0xc9ced4, s * .05, -.215, -.31, .25); C.add('metal', rbox(.03, .012, .02, .004), 0xb9bec4, s * .05, -.19, -.3);
    C.seg('base', 0x15161a, [s * .05, -.225, -.3], [s * .06, -.235, -.26], .036, .038, 10); C.seg('base', slv, [s * .06, -.235, -.26], [s * .2, -.45, .02], .042, .055, 12);
  }
  for (let i = 0; i < 3; i++) C.add('metal', new THREE.TorusGeometry(.011, .003, 4, 10), 0xc9ced4, -.022 + i * .022, -.215, -.31, 0, i % 2 ? Math.PI / 2 : 0, 0);
  C.build(CUFFS); CUFFS.visible = false; vmScene.add(CUFFS);
}
let FIST = null;
function buildFist() {
  FIST = new THREE.Group(); const K = new Kit(), gl = 0x1c1c1e;
  K.add('base', rbox(.09, .08, .1, .025), gl, 0, 0, 0); K.add('base', rbox(.085, .03, .06, .012), 0x3a3b3d, 0, .035, -.01);
  for (let i = 0; i < 4; i++) K.add('base', gCyl(8), gl, -.03 + i * .02, -.005, -.05, 0, 0, Math.PI / 2, .014, .018, .014);
  K.seg('base', 0x15161a, [0, -.01, .05], [.01, -.02, .1], .04, .042, 10); K.seg('base', 0x1f2a44, [.01, -.02, .1], [.08, -.12, .45], .046, .058, 12);
  K.build(FIST); FIST.visible = false; vmScene.add(FIST);
}
function qteFail(A) { $('qte').classList.remove('on'); A.q = null; say(A.cop ? shortName(A.cop) || 'Officer' : 'Officer', 'Nice try. Hands behind your back!', false, 2.5); A.stage = 'cuff'; A.st = 0; }
function breakFree() {
  const A = G.arrest; G.arrest = null; G.surrendered = false; G.graceT = 2.5; HANDSUP.visible = CUFFS.visible = false; $('qte').classList.remove('on');
  P.pitch = 0; P.crouch = 0; G.escaped = true; AU.alarm(true);
  toast('You broke free! Grab your gun and get to your patrol car in the east lot!', 5);
  setObj('Escape: get your weapon (E), reach your patrol car in the east lot and drive off the grounds.');
  later(0.6, () => G && !G.ended && say('Dispatch', `Officer down at Helix! Suspect ${G.name} has broken free — all units, he's armed and running!`, true, 5));
  for (const a of ACTORS) if (a.alive && !a.gone && (a.team === 'guard' || a.team === 'police') && a.role !== 'staff') { a.role = 'hunt'; a.path.length = 0; a.fireCd = rand(1.5, 2.5); }
}
function pickupGun() { if (!G.droppedGun) return; scene.remove(G.droppedGun); G.droppedGun = null; G.cur = G.droppedId === G.prim ? 'prim' : 'side'; setViewWeapon(curId()); toast('Weapon recovered.', 2); AU.click(); }
function captorOf(a) { return G.arrest && (G.arrest.by === 'robbers' ? a.team === 'robber' : (a.team === 'guard' || a.team === 'police') && a.role !== 'staff'); }
function surrender() {
  if (G.arrest || G.ended || !P.alive || G.ui) return;
  if (WANTED.stars >= 6 && WANTED.hot) { P.handsT = 2.2; toast('Six stars — they are not taking you alive. Surrender is not an option.', 3.5); return; }
  const seen = ACTORS.filter(a => a.team === 'robber' && a.alive && !a.gone && !a.downed && dist2(a.x, a.z, P.x, P.z) < 30 && canSee(a, P));
  const by = G.rogue ? 'security' : seen.length ? 'robbers' : null;
  if (!by) { P.handsT = 2.2; toast('You raise your hands. Nobody is trying to arrest you — surrender works when security is after you or gunmen have you cornered.', 4); return; }
  const wid = curId();
  G.droppedId = wid; if (wid) { const gm = gunModel(wid).group; gm.position.set(P.x - Math.sin(P.yaw) * .55, 1.05, P.z - Math.cos(P.yaw) * .55); gm.rotation.set(0, P.yaw + Math.PI / 2, 0); scene.add(gm); G.droppedGun = gm; }
  G.cur = 'none'; setViewWeapon(null); P.reloadT = 0; P.card = null; P.ads = 0; P.crouch = 0; INPUT.down = false;
  G.surrendered = true; G.arrest = { t: 0, st: 0, stage: 'hands', by, cop: null, eh: lerp(1.65, 1.05, P.crouch), pitch: P.pitch, roll: 0 };
  // pick the officer (or gunman) who will take you
  const pool = ACTORS.filter(a => a.alive && !a.gone && captorOf(a)).sort((p, q) => dist2(p.x, p.z, P.x, P.z) - dist2(q.x, q.z, P.x, P.z));
  if (!pool.length) { spawnResponse(2, nearestEntry()[0], nearestEntry()[1]); pool.push(...ACTORS.filter(a => a.alive && !a.gone && captorOf(a))); }
  G.arrest.cop = pool[0];
  const cn = G.arrest.cop ? shortName(G.arrest.cop) || 'Officer' : 'Officer';
  say(by === 'security' ? cn : 'Gunman', by === 'security' ? 'Drop the weapon! Hands where I can see them!' : 'Hands up! Don\'t you move, hero!', false, 3);
  setObj(by === 'security' ? 'You surrendered. Keep your hands up and do what they say.' : 'You surrendered to the gunmen.');
  AU.tone(240, .25, 'triangle', .1);
}
function nearestEntry() { const E = [[26, 15], [0, -16], [-26, 15], [0, 30]]; return E.reduce((b, e) => dist2(e[0], e[1], P.x, P.z) < dist2(b[0], b[1], P.x, P.z) ? e : b, E[0]); }
function arrestActor(a, dt) {
  const A = G.arrest, d = dist2(a.x, a.z, P.x, P.z), yaw = P.yaw;
  const face = () => { a.h += angWrap(Math.atan2(P.x - a.x, P.z - a.z) - a.h) * Math.min(1, dt * 6); };
  a.crouch = Math.max(0, a.crouch - dt * 3); a.sit = false; a.pose = null;
  if (a === A.cop) {
    if (A.stage === 'hands' || A.stage === 'kneel' || A.stage === 'wait') {
      const bx = P.x + Math.sin(yaw) * .75, bz = P.z + Math.cos(yaw) * .75;
      a.aiming = d > 2.2; a.lookAt = [P.x, P.z, 1.2];
      if (dist2(a.x, a.z, bx, bz) > .35) { if (!a.path.length || a.repathT <= 0) setGoal(a, bx, bz); followPath(a, d > 4 ? 2.6 : 1.3, dt); if (d < 3) face(); }
      else { a.moveSpd = 0; a.h = yaw + Math.PI; A.copReady = true; }
    } else if (A.stage === 'walk') {
      a.aiming = false; a.lookAt = null; a.pose = null;
      const rx = Math.cos(yaw), rz = -Math.sin(yaw); const tx = P.x + rx * .62 + Math.sin(yaw) * .15, tz = P.z + rz * .62 + Math.cos(yaw) * .15;
      a.moveSpd = Math.min(3, dist2(a.x, a.z, tx, tz) / dt); a.x = tx; a.z = tz; a.h = yaw + Math.PI;
    } else { a.aiming = false; a.moveSpd = 0; a.h = yaw + Math.PI; a.pose = 'work'; }
    return;
  }
  a.moveSpd = 0; a.path.length = 0;
  if (captorOf(a)) { a.aiming = A.stage !== 'walk' && d < 30; if (d < 40) face(); a.lookAt = [P.x, P.z, 1.2]; }
  else a.aiming = false;
}
function updateArrest(dt) {
  const A = G.arrest; A.t += dt; A.st += dt; const st = A.st;
  const go = (s) => { A.stage = s; A.st = 0; };
  let eh = A.eh, pitch = A.pitch, roll = A.roll;
  const cop = A.cop && A.cop.alive ? A.cop : null, cn = cop ? shortName(cop) || 'Officer' : 'Officer', who = A.by === 'security' ? cn : 'Gunman';
  if (G.droppedGun) { const g = G.droppedGun; g.position.y = Math.max(.03, g.position.y - dt * 4); if (g.position.y <= .03) g.rotation.z = Math.PI / 2; }
  HANDSUP.visible = ['hands', 'kneel', 'wait', 'struggle'].includes(A.stage); CUFFS.visible = ['lift', 'walk'].includes(A.stage);
  if (A.stage === 'hands') {
    HANDSUP.position.set(0, lerp(-.4, 0, Math.min(1, st / .5)), 0); pitch = lerp(pitch, 0, Math.min(1, dt * 3));
    if (st > 1.4) { go('kneel'); say(who, A.by === 'security' ? 'On your knees! Hands on your head — now!' : 'Get down! Down on your knees!', false, 3); }
  } else if (A.stage === 'kneel') {
    eh = lerp(eh, .98, Math.min(1, dt * 2.5)); HANDSUP.position.set(0, lerp(0, .16, Math.min(1, st / .8)), .02 * Math.min(1, st)); pitch = lerp(pitch, -.05, dt * 2);
    if (st > 1.6) go('wait');
  } else if (A.stage === 'wait') {
    HANDSUP.position.set(0, .16 + Math.sin(A.t * 9) * .002, .02);
    if (cop && !A.copReady && st > 8) { cop.x = P.x + Math.sin(P.yaw) * .75; cop.z = P.z + Math.cos(P.yaw) * .75; collideCircle(cop, .3, 0, 1.7); A.copReady = true; }
    if (!cop && st > 2) A.copReady = true;
    if (A.copReady) {
      AU.tone(120, .18, 'sawtooth', .12); say(who, A.by === 'security' ? 'Don\'t resist. Face down!' : 'Zip-tie him.', false, 2.5);
      if (A.by === 'security' && !G.qteUsed && cop) { G.qteUsed = true; go('struggle'); A.q = { ph: 'mash', fill: 0, t: 0, m: 0, dir: 1, f: false }; INPUT.mash = 0; $('qte').classList.add('on'); $('qte').classList.remove('time'); $('qtel').textContent = 'Break free — mash SPACE'; $('qtes').textContent = 'He is reaching for your wrists…'; }
      else go('cuff');
    }
  } else if (A.stage === 'struggle') {
    const Q = A.q; Q.t += dt; HANDSUP.position.set(Math.sin(A.t * 23) * .02, .1 + Math.sin(A.t * 17) * .02, .02);
    eh = lerp(eh, .95, dt * 3); roll = Math.sin(A.t * 11) * .05; pitch = lerp(pitch, -.1, dt * 2);
    if (Q.ph === 'mash') {
      Q.fill = clamp(Q.fill + INPUT.mash * .085 - dt * .3, 0, 1); INPUT.mash = 0; $('qteb').style.width = Q.fill * 100 + '%';
      if (Q.fill >= 1) { Q.ph = 'time'; Q.t = 0; Q.m = 0; $('qte').classList.add('time'); $('qtel').textContent = 'Hit him — press F in the green zone'; $('qtes').textContent = 'One chance.'; const z = rand(.35, .6); Q.z0 = z; Q.z1 = z + .14; const zs = $('qtez').style; zs.left = z * 100 + '%'; zs.width = '14%'; say(who, 'Stop resisting!', false, 2); }
      else if (Q.t > 4.5) qteFail(A);
    } else if (Q.ph === 'time') {
      Q.m += Q.dir * dt * 1.35; if (Q.m > 1) { Q.m = 1; Q.dir = -1; } if (Q.m < 0) { Q.m = 0; Q.dir = 1; } $('qtem').style.left = Q.m * 100 + '%';
      const f = !!KEYS.KeyF; if (f && !Q.f) { if (Q.m >= Q.z0 && Q.m <= Q.z1) { $('qte').classList.remove('on'); go('punch'); AU.tone(90, .2, 'sawtooth', .2); } else qteFail(A); } Q.f = f;
      if (Q.t > 3.5 && A.stage === 'struggle') qteFail(A);
    }
  } else if (A.stage === 'punch') {
    // 1) spin round to face the officer behind you and come up off your knees, 2) wind up, 3) straight right to the face, 4) follow through
    HANDSUP.visible = false; FIST.visible = true;
    if (A.yaw0 == null) { A.yaw0 = P.yaw; A.yaw1 = cop ? Math.atan2(-(cop.x - P.x), -(cop.z - P.z)) : P.yaw + Math.PI; }
    const turn = Math.min(1, st / .3), te = turn * turn * (3 - 2 * turn); P.yaw = A.yaw0 + angWrap(A.yaw1 - A.yaw0) * te;
    eh = lerp(eh, 1.55, Math.min(1, dt * 7)); pitch = lerp(pitch, .04, Math.min(1, dt * 8)); roll = lerp(roll, 0, dt * 8);
    let fx, fy, fz, rx, ry, rz;
    if (st < .3) { const k = turn; fx = lerp(.3, .2, k); fy = lerp(-.45, -.24, k); fz = -.3; rx = .5; ry = -.6; rz = 0; } // fist comes up while turning
    else if (st < .45) { const k = (st - .3) / .15; fx = lerp(.2, .26, k); fy = lerp(-.24, -.2, k); fz = lerp(-.3, -.16, k); rx = lerp(.5, .3, k); ry = lerp(-.6, -.9, k); rz = lerp(0, -.3, k); roll = lerp(roll, -.05, k); } // wind-up
    else if (st < .55) { const k = (st - .45) / .1, e = 1 - (1 - k) * (1 - k); fx = lerp(.26, -.01, e); fy = lerp(-.2, -.02, e); fz = lerp(-.16, -.6, e); rx = lerp(.3, 0, e); ry = lerp(-.9, -.05, e); rz = lerp(-.3, -.1, e); eh += e * .03; } // strike
    else { const k = Math.min(1, (st - .55) / .5); fx = lerp(-.01, .22, k); fy = lerp(-.02, -.32, k); fz = lerp(-.6, -.3, k); rx = lerp(0, .5, k); ry = lerp(-.05, -.5, k); rz = 0; } // follow-through and recover
    FIST.position.set(fx, fy, fz); FIST.rotation.set(rx, ry, rz);
    if (!A.hit && st > .53) {
      A.hit = 1; AU.tone(60, .25, 'square', .32); AU.tone(140, .08, 'sawtooth', .2); AU.tone(900, .03, 'square', .08); P.kick += .14; A.shake = .35;
      const hf = $('hitflash'); if (hf && !(G.time - (G.hfT || -9) < .25)) { G.hfT = G.time; hf.style.transition = 'none'; hf.style.opacity = 1; requestAnimationFrame(() => { hf.style.transition = 'opacity .45s'; hf.style.opacity = 0; }); }
      crime(4, 'assaulting an officer'); if (cop) { cop.ko = true; cop.bled = true; cop.fallDir = 1; cop.kb = .7; cop.kbH = Math.atan2(cop.x - P.x, cop.z - P.z); cop.alive = false; cop.deadT = 0; cop.aiming = false; say(cn, pick(['Ugh—!', 'Agh!', 'Hnngh—']), false, 1.5);
        bloodBurst(cop.x, 1.62, cop.z, Math.sin(cop.kbH), .15, Math.cos(cop.kbH), .45, cop.y || 0); }
    }
    if (A.shake > 0) { A.shake -= dt; const m = A.shake * .06; eh += rand(-m, m); roll += rand(-m, m) * .6; }
    if (cop || (A.cop && A.cop.kb > 0)) { const c = A.cop; if (c && c.kb > 0) { const mv = Math.min(c.kb, dt * 2.2); c.kb -= mv; c.x += Math.sin(c.kbH) * mv; c.z += Math.cos(c.kbH) * mv; c.h = c.kbH + Math.PI; } }
    if (st > 1.25) { FIST.visible = false; breakFree(); return; }
  } else if (A.stage === 'cuff') {
    const k = Math.min(1, st / .55); eh = lerp(.98, .42, k); pitch = lerp(-.05, -.45, k); roll = lerp(0, .42, k);
    if (st > .5) { eh += Math.sin(st * 30) * .004 * Math.max(0, 1 - st / 2); }
    if (!A.c1 && st > 1.0) { A.c1 = 1; AU.tone(2600, .03, 'square', .09); AU.tone(1900, .04, 'square', .07, .05); }
    if (!A.c2 && st > 1.6) { A.c2 = 1; AU.tone(2500, .03, 'square', .09); AU.tone(1800, .04, 'square', .07, .05); }
    if (!A.sp && st > 2.0) { A.sp = 1; say(who, A.by === 'security' ? `${G.name}, you're under arrest for assault with a deadly weapon. You have the right to remain silent…` : 'Stay down, hero. Nobody\'s coming for you.', false, 5); }
    if (st > 3.6) go(A.by === 'security' ? 'lift' : 'left');
  } else if (A.stage === 'lift') {
    const k = Math.min(1, st / 1.1), e = k * k * (3 - 2 * k); eh = lerp(.42, 1.6, e); pitch = lerp(-.45, -.3, e); roll = lerp(.42, 0, e);
    CUFFS.position.set(0, lerp(-.2, .07, Math.min(1, st / .6)), 0);
    if (st > 1.5) { go('walk'); startPerpWalk(); }
  } else if (A.stage === 'walk') {
    const W = A.walk; let mv = false;
    if (W.i < W.pts.length) {
      const t = W.pts[W.i], dx = t[0] - P.x, dz = t[1] - P.z, d = Math.hypot(dx, dz);
      if (d < .3) W.i++; else { const sp = 1.35 * dt; P.x += dx / d * Math.min(d, sp); P.z += dz / d * Math.min(d, sp); mv = true; P.yaw += angWrap(Math.atan2(-dx, -dz) - P.yaw) * Math.min(1, dt * 3); }
    }
    P.bob += dt * 5.5; eh = 1.6 + (mv ? Math.sin(P.bob) * .03 : 0); pitch = lerp(pitch, -.18, dt * 2); roll = 0;
    CUFFS.position.set(Math.sin(P.bob * .5) * .006, .07 + Math.abs(Math.sin(P.bob)) * .008, 0);
    if (!A.sp2 && st > 1.2) { A.sp2 = 1; say(who, 'Walk. Nice and slow. Car\'s out front.', false, 3); }
    if ((st > 9 || W.i >= W.pts.length) && !A.fading) { A.fading = 1; $('fade').style.opacity = 1;
      endGame('lose', { mode: 'arrested', reason: G.rb ? `Police boxed you in at ${G.rb.name}. ${G.name} was pulled from the stolen patrol car and booked on attempted murder, assault on an officer and grand theft auto.` : `You surrendered after opening fire inside the Helix Institute. ${G.name} was booked on attempted murder charges before noon.` }, 1.6); }
  } else if (A.stage === 'left') { // gunmen leave you tied on the floor
    eh = .42; pitch = lerp(pitch, -.2, dt); roll = .42;
    if (!A.sp3 && st > 1.5) { A.sp3 = 1; say('Gunman', 'Leave him. Get the case — we\'re moving!', false, 3); }
    if (st > 5 && !A.fading) { A.fading = 1; $('fade').style.opacity = 1; endGame('lose', { mode: 'captured', reason: 'You put your hands up. The gunmen zip-tied your wrists, left you on the floor, and walked out with K-7.' }, 1.6); }
  }
  A.eh = eh; A.pitch = pitch; A.roll = roll; P.pitch = pitch;
  camera.position.set(P.x, eh, P.z); camera.rotation.set(pitch, P.yaw, roll);
  camera.fov = VIDEO.fov; camera.updateProjectionMatrix(); VM.visible = false;
}
function startPerpWalk() {
  const A = G.arrest; const pts = [];
  if (G.rb) { pts.push([G.rb.carX, G.rb.carZ]); A.walk = { pts, i: 0 }; AU.alarm(false); return; }
  if (inNavArea(P.x, P.z)) { const np = navPath(nearestNav(P.x, P.z), 'front'); if (np) for (const k of np) pts.push(NAV[k].slice()); pts.push([-3.5, 31]); }
  else pts.push([P.x - Math.sin(P.yaw) * 10, P.z - Math.cos(P.yaw) * 10]);
  A.walk = { pts, i: 0 };
  const last = pts[pts.length - 1]; const V = makeVehicle('police'); V.lightsOn = true; V.x = last[0] - 2.4; V.z = last[1] + .5; V.h = Math.PI / 2; placeVehicle(V); VEH.push(V);
  AU.alarm(false);
}

// ---------------------------------------------------------------- helicopter
function updateHeli(dt) {
  if (!HELI) return; const H_ = HELI; H_.t += dt;
  if (H_.leaving) { H_.x += Math.sin(H_.h) * 40 * dt; H_.z += Math.cos(H_.h) * 40 * dt; H_.y += dt * 4; H_.g.position.set(H_.x, H_.y, H_.z); H_.rotor.rotation.y += dt * 38; H_.beam.visible = false; if (dist2(H_.x, H_.z, P.x, P.z) > 400) { scene.remove(H_.g); HELI = null; } return; }
  const hs = WANTED.stars && !WANTED.seen ? searchSpot(H_) : null; let tx = hs ? hs[0] : P.x, tz = hs ? hs[1] : P.z; if (G.phase === 'chase' && G.carrierV && G.carrierV.g.visible) { tx = G.carrierV.x; tz = G.carrierV.z; }
  H_.ang += dt * .25; const gx = tx + Math.cos(H_.ang) * 30, gz = tz + Math.sin(H_.ang) * 30;
  const dx = gx - H_.x, dz = gz - H_.z, d = Math.hypot(dx, dz), sp = Math.min(55, d * .9);
  if (d > .1) { H_.x += dx / d * sp * dt; H_.z += dz / d * sp * dt; }
  H_.h += angWrap(Math.atan2(tx - H_.x, tz - H_.z) - H_.h) * Math.min(1, dt * 1.5);
  H_.g.position.set(H_.x, H_.y + Math.sin(H_.t * .7) * .6, H_.z); H_.g.rotation.set(Math.min(.25, sp * .006), H_.h, Math.sin(H_.t * .5) * .05);
  H_.rotor.rotation.y += dt * 38; H_.tr.rotation.x += dt * 60;
  H_.beam.lookAt(tx, 0, tz); H_.beam.rotateX(-Math.PI / 2); H_.beam.position.set(0, 0, 0); H_.beam.translateY(-19);
  H_.tk = (H_.tk || 0) - dt; const pd = Math.hypot(H_.x - camera.position.x, H_.y - camera.position.y, H_.z - camera.position.z);
  if (H_.tk <= 0) { H_.tk = .075; const v = clamp(1 - pd / 220, 0, 1) * .12; if (v > .01) AU.tone(48, .06, 'triangle', v); }
}

// ---------------------------------------------------------------- manhunt (after breaking free)
function startManhunt() {
  G.phase = 'manhunt'; G.mhT = 0; G.rb = null; G.rbCd = 0; G.spiked = false; G.mhWave = 0; AU.alarm(false);
  if (PCAR) PCAR.lightsOn = false;
  toast(`You're on the run — ${'★'.repeat(WANTED.stars)}. Break line of sight for 3 minutes and they'll give up.`, 5);
  setObj('Lose the police: get out of sight. If nobody sees you for 3 minutes, the search is called off.');
  { const lp = WANTED.lastPos || [P.x, P.z], atLab = nearInstitute(lp[0], lp[1]); say('Dispatch', atLab ? `All units: suspect ${G.name}, wanted for ${WANTED.crime || 'a crime'}, has left the Helix Institute${P.inCar ? ' in a vehicle' : ' on foot'}. Pursue.` : `Precinct 1 units: suspect ${G.name}, wanted for ${WANTED.crime || 'a crime'}, last seen ${P.inCar ? 'driving' : 'on foot'} in the ${DISTRICTS[districtAt(lp[0], lp[1])].name}. Respond.`, true, 7); }
  spawnPursuers(WANTED.stars >= 2 ? [['police', 0], ['interceptor', 1]] : [['police', 0]]);
}
function spawnPursuers(list) {
  for (const [type, k] of list) {
    const V = makeVehicle(type); V.lightsOn = true; V.pursuer = true; V.idx = PURSUERS.length; V.v = 25; V.stuckT = 0;
    // every pursuit car leaves from a depot (the institute or Precinct 1) and drives to you
    const lp = WANTED.lastPos || [P.x, P.z], dk = depotTakeCar(type === 'swat', type === 'swat' ? 3 : 2, nearInstitute(lp[0], lp[1]) ? 'lab' : 'station'); if (!dk) { scene.remove(V.g); continue; }
    V.depot = dk; dispatchRadio(dk); const g0 = G;
    // 30 s for the crew to reach the lot, then the car pulls out of its parking spot and onto the road
    later(DISPATCH_DELAY + k * 2.5, () => {
      if (G !== g0 || G.ended || !['manhunt', 'rogue', 'chase', 'jam', 'track', 'safehouse', 'raid', 'escape'].includes(G.phase) && !WANTED.hot) { scene.remove(V.g); depotReturn(dk, type === 'swat', type === 'swat' ? 3 : 2, true); return; }
      const route = lotRoute(dk, ...(WANTED.lastPos || [P.x, P.z])), ex = route[Math.min(route.length - 1, DEPOT_LOTS[dk].exit.length + 1)];
      V.x = ex[0]; V.z = ex[1]; const lp2 = WANTED.lastPos || [P.x, P.z]; V.h = Math.atan2(lp2[0] - V.x, lp2[1] - V.z); V.v = 6;
      for (let k2 = 0; k2 < 8 && collideCircle(V, 1.3, 0, 1.4).hit; k2++) { V.x = nearRoad(V.x) + (k2 % 2 ? 2.5 : -2.5); V.z += 6; } // settle onto the road outside the lot
      V.idx = PURSUERS.length; placeVehicle(V); VEH.push(V); PURSUERS.push(V);
    });
  }
}
function respawnBehind(V) {
  const h = PCAR ? PCAR.h : 0; const rx = ROADS.reduce((b, r) => Math.abs(r - P.x) < Math.abs(b - P.x) ? r : b, ROADS[0]), rz = ROADS.reduce((b, r) => Math.abs(r - P.z) < Math.abs(b - P.z) ? r : b, ROADS[0]);
  const onX = Math.abs(rz - P.z) < Math.abs(rx - P.x); // player on an east-west road?
  const dir = onX ? (Math.sin(h) >= 0 ? -1 : 1) : (Math.cos(h) >= 0 ? -1 : 1), dd = 60 + V.idx * 9;
  if (onX) { V.x = P.x + dir * dd; V.z = rz + (V.idx % 2 ? 2.5 : -2.5); V.h = dir > 0 ? -Math.PI / 2 : Math.PI / 2; } else { V.z = P.z + dir * dd; V.x = rx + (V.idx % 2 ? 2.5 : -2.5); V.h = dir > 0 ? Math.PI : 0; }
  V.v = 30; V.stuckT = 0;
}
const nearRoad = v => ROADS.reduce((b, r) => Math.abs(r - v) < Math.abs(b - v) ? r : b, ROADS[0]);
function updatePursuer(V, dt) {
  if (V.leaving || (G.phase !== 'manhunt' && !G.caught)) { pursuerLeave(V, dt); return; }
  const lk = WANTED.seen ? null : searchSpot(V), tx0 = lk ? lk[0] : P.inCar ? PCAR.x : P.x, tz0 = lk ? lk[1] : P.inCar ? PCAR.z : P.z, pv = P.inCar && !lk ? PCAR.v : 0;
  const d = dist2(V.x, V.z, tx0, tz0);
  let tx = tx0, tz = tz0;
  if (G.caught) { // box the player in
    const k = V.idx; const a = (k / Math.max(1, PURSUERS.length)) * TAU; tx = tx0 + Math.cos(a) * 9; tz = tz0 + Math.sin(a) * 9;
  } else if (!(d < 70 && losAll(V.x, 1, V.z, tx0, 1, tz0))) { // route along the street grid
    const rx = nearRoad(V.x), rz = nearRoad(V.z), onX = Math.abs(V.z - rz) < 8, onZ = Math.abs(V.x - rx) < 8;
    const prx = nearRoad(tx0), prz = nearRoad(tz0);
    if (onX && onZ) { if (Math.abs(prx - rx) > Math.abs(prz - rz)) { tx = rx + Math.sign(prx - rx) * 30; tz = rz; } else { tx = rx; tz = rz + Math.sign(prz - rz) * 30; } if (prx === rx && prz === rz) { tx = tx0; tz = tz0; } }
    else if (onX) { tx = prx; tz = rz; if (rz === prz) tx = tx0; }
    else if (onZ) { tx = rx; tz = prz; if (rx === prx) tz = tz0; }
  }
  const want = G.caught ? Math.min(14, dist2(V.x, V.z, tx, tz) * 1.2) : d > 60 ? 42 : d > 14 ? Math.max(pv + 9, 24) : pv + 3;
  const hd = Math.atan2(tx - V.x, tz - V.z), diff = angWrap(hd - V.h);
  V.h += clamp(diff, -1, 1) * Math.min(1, dt * 2.6);
  const target = want * (Math.abs(diff) > .7 ? .45 : 1);
  V.v = lerp(V.v, target, Math.min(1, dt * (target < V.v ? 2.5 : 1.2)));
  const ox = V.x, oz = V.z; V.x += Math.sin(V.h) * V.v * dt; V.z += Math.cos(V.h) * V.v * dt;
  vehHeightAt(V, dt); collideCircle.car = { v: V.v, h: V.h, V }; const r = collideCircle(V, 1.2, V.y || 0, (V.y || 0) + 1.4); collideCircle.car = null; if (r.hit) V.v *= .6;
  for (const U of PURSUERS) if (U !== V) { const dd = dist2(V.x, V.z, U.x, U.z); if (dd < 3.6 && dd > 1e-3) { V.x += (V.x - U.x) / dd * (3.6 - dd) * .5; V.z += (V.z - U.z) / dd * (3.6 - dd) * .5; } }
  const moved = Math.hypot(V.x - ox, V.z - oz); if (want > 10 && moved < dt * 2) V.stuckT += dt; else V.stuckT = Math.max(0, V.stuckT - dt);
  if (V.stuckT > 2.5) { V.h += Math.PI * .6; V.stuckT = 0; V.v = 4; }
  placeVehicle(V); spinWheels(V, dt);
  // occupants shoot from the window when close (not while you're boxed in)
  V.gunT = (V.gunT || rand(1, 3)) - dt;
  if (!G.caught && V.gunT <= 0 && d < 35 && P.inCar && WANTED.stars >= 4 && !lk && losVeh(V.x, 1.6, V.z, PCAR.x, 1.2, PCAR.z)) { V.gunT = rand(1.2, 2.6); const hit = Math.random() < .2; tracer(V.x, 1.6, V.z, PCAR.x + (hit ? 0 : rand(-2, 2)), 1.2, PCAR.z + (hit ? 0 : rand(-2, 2)), 0xbfe0ff); muzzle(V.x, 1.6, V.z); AU.at(V.x, 1.5, V.z, () => AU.shot(clamp(1 - d / 80, .05, .5), 0)); if (hit) damagePlayer(9, { reason: 'Police returned fire during the pursuit and hit you through the windshield.' }); }
  // on foot: officers bail out
  if (!P.inCar && !V.bailed && d < 22 && !G.arrest && (WANTED.seen || d < 10)) { V.bailed = true; V.v = 0; spawnPolice(V.x + 2, V.z + 2, 2, V.type === 'swat').forEach(o => { o.role = 'hunt'; o.depot = V.depot; }); }
}
function updateManhunt(dt) {
  G.mhT += dt; G.rbCd -= dt;
  if (!WANTED.hot) return;
  const S_ = WANTED.stars, waves = [[12, S_ >= 3 ? [['police', 2], ['swat', 3]] : [['police', 2]], 1], [30, [['interceptor', 4], ['police', 5]], 4], [55, [['swat', 6]], 5]];
  while (G.mhWave < waves.length && G.mhT >= waves[G.mhWave][0]) { const w = waves[G.mhWave]; if (S_ >= w[2]) spawnPursuers(w[1]); if (G.mhWave === 0 && S_ >= 3) say('Dispatch', S_ >= 5 ? 'SWAT unit 4 joining the pursuit. Air-1 is overhead.' : 'SWAT unit 4 joining the pursuit.', true); G.mhWave++; }
  const n = PURSUERS.length;
  if (G.caught) { updateCaught(dt); return; }
  // roadblocks at intersections ahead of the player
  if (!G.rb && WANTED.stars >= 3 && G.mhT > 45 && G.rbCd <= 0 && P.inCar && WANTED.seen) placeRoadblock(G.mhT > 110 ? 40 : 55, G.mhT > 110 ? 90 : 140);
  if (G.rb) {
    const R = G.rb, d = dist2(PCAR.x, PCAR.z, R.x, R.z);
    if (P.inCar && !G.spiked && Math.abs(PCAR.x - R.sx) < R.shw && Math.abs(PCAR.z - R.sz) < R.shd) { G.spiked = true; AU.tone(300, .4, 'sawtooth', .25); toast('SPIKE STRIP! Your tires are shredded!', 4); say('Dispatch', 'Spikes deployed — he hit them! Box him in!', true); }
    const fwd = Math.sin(PCAR.h) * (R.x - PCAR.x) + Math.cos(PCAR.h) * (R.z - PCAR.z);
    if ((d < 34 && fwd > 0) || d < 14 || (G.spiked && Math.abs(PCAR.v) < 4)) { caught(); return; }
    if (fwd < -25 || d > 190) { removeRoadblock(); G.rbCd = 6; }
  }
  if (!P.inCar && !G.arrest && G.mhT > 3) { /* on foot: officers bail out and hunt you; surrender (G) is possible */ }
}
function placeRoadblock(minD, maxD) {
  const fx = Math.sin(PCAR.h), fz = Math.cos(PCAR.h); let best = null, bd = 1e9;
  for (const x of ROADS) for (const z of ROADS) { if (Math.abs(x) > 300 || Math.abs(z) > 300) continue; const dx = x - PCAR.x, dz = z - PCAR.z, d = Math.hypot(dx, dz); if (d < minD || d > maxD) continue; if ((dx * fx + dz * fz) / d < .9) continue; if (d < bd) { bd = d; best = [x, z]; } }
  if (!best) return;
  const [x, z] = best, ax = Math.abs(fx) > Math.abs(fz); // approach along x?
  const dir = ax ? -Math.sign(fx) : -Math.sign(fz); // offset toward the player
  const R = { x, z, objs: [], solids: [], name: `${XNAMES[ROADS.indexOf(z)]} & ${ZNAMES[ROADS.indexOf(x)]}` };
  const put = (type, lx, lz, h) => { const V = makeVehicle(type); V.lightsOn = true; V.x = x + lx; V.z = z + lz; V.h = h; placeVehicle(V); VEH.push(V); R.objs.push(V); R.solids.push(solid(V.x - 2.4, 0, V.z - 2.4, V.x + 2.4, 1.6, V.z + 2.4, { car: true, cover: true })); return V; };
  if (ax) { put('police', dir * 4, -4.6, .5); put('swat', dir * 5.5, 0, 0); put('police', dir * 4, 4.6, -.5); R.sx = x + dir * 30; R.sz = z; R.shw = 1.4; R.shd = 8; }
  else { put('police', -4.6, dir * 4, Math.PI / 2 + .5); put('swat', 0, dir * 5.5, Math.PI / 2); put('police', 4.6, dir * 4, Math.PI / 2 - .5); R.sx = x; R.sz = z + dir * 30; R.shw = 8; R.shd = 1.4; }
  const strip = new THREE.Group(); const sb = new THREE.Mesh(new THREE.BoxGeometry(ax ? .4 : 14, .06, ax ? 14 : .4), cm(0x222222)); strip.add(sb);
  for (let i = 0; i < 40; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.03, .12, 4), MAT.chrome); const o = -6.8 + i * .35; sp.position.set(ax ? 0 : o, .08, ax ? o : 0); strip.add(sp); }
  strip.position.set(R.sx, .03, R.sz); scene.add(strip); R.strip = strip;
  R.cops = spawnPolice(x + (ax ? dir * 8 : 0), z + (ax ? 0 : dir * 8), 3, true).map((o, i) => { o.role = 'idle'; o.aiming = true; o.x = x + (ax ? dir * 8.5 : -3 + i * 3); o.z = z + (ax ? -3 + i * 3 : dir * 8.5); o.h = Math.atan2(PCAR.x - o.x, PCAR.z - o.z); return o; });
  R.carX = R.objs[0].x - (ax ? dir * 2 : 0); R.carZ = R.objs[0].z - (ax ? 0 : dir * 2);
  G.rb = R; say('Dispatch', `Roadblock up at ${R.name}. Spikes are down.`, true, 4);
}
function removeRoadblock() {
  const R = G.rb; if (!R) return; for (const V of R.objs) { V.g.visible = false; scene.remove(V.g); const i = VEH.indexOf(V); if (i >= 0) VEH.splice(i, 1); } for (const b of R.solids) b.off = true;
  scene.remove(R.strip); for (const c of R.cops) removeActor(c); G.rb = null;
}
function caught() {
  if (G.caught) return; G.caught = { t: 0 }; G.forceBrake = 5; G.graceT = 6; AU.sirenSet(true, .04);
  toast('You\'re boxed in!', 3); say(G.rb && G.rb.cops[0] ? 'SWAT' : 'Police', 'Driver! Turn off the engine and show me your hands! NOW!', false, 4);
}
function updateCaught(dt) {
  const C = G.caught; C.t += dt;
  if (C.t > 2.2 && P.inCar && Math.abs(PCAR.v) < 1.5) { exitCar(); P.inCar = null; }
  if (C.t > 2.6 && !P.inCar && !G.arrest) { if (WANTED.stars >= 6) { G.caught = null; return; } G.qteUsed = true; surrenderTo(G.rb ? G.rb.cops : null); }
}
function surrenderTo(cops) {
  G.rogue = true; const pool = (cops || []).filter(a => a.alive);
  for (const c of pool) c.role = 'hunt';
  surrender();
  if (G.arrest && pool.length) { G.arrest.cop = pool.sort((p, q) => dist2(p.x, p.z, P.x, P.z) - dist2(q.x, q.z, P.x, P.z))[0]; }
}

// ---------------------------------------------------------------- phases
function requestOutside() { return `You don't need my permission, ${G.name}. Walk the grounds, grab a coffee — just keep your radio on.`; }
function warnExit() {}
function updateShift(dt) {
  G.coverCd -= dt;
  suvRadio();
  if (!G.suvSent && G.time >= G.raidAt) { G.suvSent = true; startSUV(); }
}
function fireMe(why) {
  /* first a warning and fifteen seconds to put it right; only if it's still going on after that, you're fired */
  if (G.firedRadio) return; const W = G.fireWarn;
  if (!W || W.why !== why) { G.fireWarn = { why, until: G.time + 15, last: G.time }; const N0 = G.name;
    const warn = { chase: `${N0}, what are you doing back inside? Get after that SUV. You've got fifteen seconds, or you're done here.`, noChase: `${N0}, why aren't you in a car? Get after them. Fifteen seconds, or you're fired.` }[why] || `${N0}, this isn't what I told you to do. You have fifteen seconds to fix it, or you're fired.`;
    say('Whitfield', warn, true, 6); toast('Warning: 15 seconds to fix it, or you\'re fired.', 4); return; }
  W.last = G.time; if (G.time < W.until) { const left = Math.ceil(W.until - G.time); if (left !== W.shown) { W.shown = left; if (left <= 5) toast(`${left}…`, .9); } return; }
  G.firedRadio = true; const N = G.name;
  const lines = {
    leftBuilding: `Hey, ${N}, I was checking the cameras and it seems, well, you weren't following directions. You are fired.`,
    outPass: `${N}, your thirty seconds are up and you're still outside. Don't bother coming back in. You are fired.`,
    away: `${N}, you've been away from your post for over a minute with nobody covering. I was checking the cameras — that's it. You are fired.`,
    cover: `${N}, Ramirez says he covered you for five minutes and you never came back. You are fired.`,
    chase: `${N}! What are you doing back inside? You had one job. You are fired.`,
    noChase: `${N}, they're gone and you never even got in your car. You are fired.`,
  };
  if (why === 'cover') say('Ramirez', 'Five minutes are up. I\'m not getting written up for you.', false, 3);
  if (why === 'chase') say('Officer', 'Go on, chase him! What are you doing in here?!', false, 3);
  later((why === 'cover' || why === 'chase' ? 1500 : 200) / 1000, () => say('Whitfield', lines[why], true, 7));
  endGame('lose', { mode: 'fired', reason: lines[why] }, 6);
}
function startSUV() {
  G.phase = 'suv'; G.suvT = 0;
  const V = suvArrive(0);
  V.onArrive = () => {
    suvArrivedRadio(); const n = 8; G.approachers = [];
    for (let i = 0; i < n; i++) {
      const r = spawnRobber(V.x - 2 + (i % 4) * 1.3, V.z + 2.2 + Math.floor(i / 4) * 1.2, 'approach'); r.aiming = true;
      r.approachPt = [-3 + (i % 4) * 2, 26.5 + Math.floor(i / 4) * 1.4]; r.wait = 3.5; G.approachers.push(r);
    }
    G.approachT = 0;
  };
}
function updateSUVPhase(dt) {
  G.suvT += dt;
  if (!G.approachers) return;
  G.approachT += dt;
  const atDoor = G.approachers.some(r => r.alive && dist2(r.x, r.z, 0, 26.5) < 2.6);
  const spotted = G.approachers.some(r => r.alive && dist2(r.x, r.z, P.x, P.z) < 28 && canSee(r, P));
  if (atDoor || spotted || G.approachT > 40) beginAssault(spotted && !atDoor ? 'shots' : 'breach');
}
function beginAssault(why) {
  if (G.phase !== 'suv' || !G.approachers) return;
  G.phase = 'assault'; G.aT = 0; G.breached = true; G.executing = 0; AU.alarm(true);
  toast(why === 'shots' ? 'Shots fired — the raid is on!' : 'They\'re breaching the entrance!', 4);
  setObj('Defend the virus vault. Hold until police and SWAT arrive — or take them all down.');
  if (G.backupETA == null) G.backupETA = 40 * D.police;
  const roles = ['hold', 'hold', 'assault', 'assault', 'assault', 'assault', 'assault', 'assault'];
  G.approachers.forEach((r, i) => { r.role = roles[i]; r.holdPt = i === 0 ? [-6, 17.5] : [0, 10]; r.path.length = 0; r.repathT = 0; });
  for (const a of ACTORS) if (a.team === 'civ' && a.alive) { a.fleeing = true; a.path.length = 0; }
  for (const k of ['ramirez', 'okafor', 'bishop']) { const a = NPC[k]; if (a.alive) { a.role = 'defend'; a.path.length = 0; } }

  if (G.cover) { G.cover = null; }
  later(0.8, () => say('Whitfield', 'Shots fired! Everyone out through the west exit! Security, hold them off!', true));
}
function deploySwat() {
  G.swatDeployed = true; say('Lt. Ortega', 'Tactical team, gear up — we\'re going down the stairs! Move, move!', true, 4); toast('The on-site SWAT team is deploying from the second floor!', 4);
  for (const k of ['ortega', 'swat2', 'swat3', 'swat4', 'swat5', 'swat6']) { const a = NPC[k]; if (a && a.alive && !a.gone) { a.role = 'defend'; a.sit = false; a.pose = null; a.goalY = 0; a.path.length = 0; a.repathT = 0; } }
}
const RAID_NEED = 3, raidHelped = () => G.kills >= RAID_NEED; /* gunmen you have to stop yourself */
function updateAssault(dt) {
  G.aT += dt;
  if (!G.swatDeployed && G.aT >= 16 / Math.max(.6, 1 / D.police)) deploySwat();
  if (G.backupETA != null && !G.backupArrived) { G.backupETA -= dt; if (G.backupETA <= 0) { G.backupArrived = true; arriveBackup(4); say('Dispatch', 'First units on scene! Moving in.', true); } }
  if (G.backup2ETA != null && G.backup2ETA > 0) { G.backup2ETA -= dt; if (G.backup2ETA <= 0) { arriveBackup(4, true); say('Dispatch', 'Tactical team is inside. Push them back!', true); } }
  if (G.waveI < G.waves.length && G.aT >= G.waves[G.waveI]) {
    const i = G.waveI++; const idx = Math.min(i + 1, 2); const n = [5, 5, 4][i] || 4;
    const spawnWave = (V) => { for (let k = 0; k < n; k++) spawnRobber(V.x - 2 + k * 1.1, V.z + 2.4, 'assault'); };
    if (SUVS.length < 3) { const V = suvArrive(SUVS.length); V.onArrive = spawnWave; } else spawnWave(SUVS[idx]);
    toast('More masked gunmen are arriving!', 3); say('Bishop', 'Another vehicle out front — more of them coming in!', true);
  }
  const alive = ACTORS.filter(a => a.team === 'robber' && a.alive && !a.gone && !a.downed).length;
  /* the raid is yours to win: until you have stopped a few of them yourself, the police neither finish it for you nor arrive in time to */
  if (!raidHelped()) {
    if (G.winAt - G.aT < 20) G.winAt = G.aT + 50;
    if (alive === 0 && G.aT > 5 && G.waveI >= G.waves.length && !SUVS.some(V => V.state === 'arrive')) G.waves.push(G.aT + 6);
    if (G.aT > 45 && !G.raidNag) { G.raidNag = true; say('Whitfield', `${G.name}, they're pushing us back! Get to the vault and help, we can't hold them without you!`, true, 6); setObj('Help defend the virus vault: stop the gunmen yourself. The police can\'t hold them without you.'); }
  } else if (alive === 0 && G.aT > 5 && !SUVS.some(V => V.state === 'arrive')) { G.waveI = 99; win('win1', 'Every gunman inside the institute is down. Police secure the perimeter as the last SUV is surrounded.'); return; }
  else if (G.aT >= G.winAt) { win('win1', 'You held the line. Police and SWAT flood the building from outside and arrest the remaining gunmen. K-7 never left the vault.'); return; }
  if (G.backupArrived && G.friendlyDeaths > 0 && !ACTORS.some(a => (a.team === 'police' || a.team === 'guard') && a.alive && !a.gone) && G.kills < 2 && G.aT > 40) {
    say('Dispatch', 'We\'ve lost contact with every unit inside…', true); endGame('lose', { mode: 'dead', reason: 'You left the fighting to backup. They were overrun, and the gunmen walked out with K-7.' }, 3);
  }
}
// backup drives in along Kessler Ave with lights on, parks at the gate, and the crew gets out
const ARRIVALS = [];
function arriveBackup(n, swat) {
  for (let i = 0; i < 2; i++) { const px = (i ? 1 : -1) * (9 + i * 3 + Math.random() * 4); dispatchCar(px, 41.4, { swat, crew: Math.ceil(n / 2), prefer: swat ? 'station' : (G.reportedSUV ? 'lab' : 'station') }); }
}
function arriveBackupOld(n, swat) {
  [-1, 1].forEach((s, i) => {
    const V = makeVehicle(swat ? 'swat' : (s > 0 ? 'police' : 'interceptor')); V.lightsOn = true;
    const px = s * (9 + i * 3 + Math.random() * 4); V.arr = new Path(s < 0 ? [[-170, 48.2], [px - 14, 48.2], [px, 41.4]] : [[170, 41.8], [px + 14, 41.8], [px, 41.4]], 8); V.s = 0; V.crewN = Math.ceil(n / 2) - (i ? 0 : n % 2 ? 0 : 0); V.swat = swat;
    const p = V.arr.at(0); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); ARRIVALS.push(V);
  });
}
// you killed an officer and lived a minute: units from other precincts converge on the institute
function arriveRogueCops() {
  say('Dispatch', `All units, officer down at the Helix Institute. Precincts 4, 9 and 12 responding — suspect ${G.name} is armed and hostile.`, true, 6);
  toast('Police from other stations are converging on the institute!', 4); AU.sirenSet(true, .04); later(9, () => { if (!P.inCar && !G.caught) AU.sirenSet(false); });
  const L = WANTED.lastPos || [P.x, P.z]; for (let i = 0; i < 4; i++) dispatchCar(L[0] + rand(-12, 12), L[1] + rand(-12, 12), { swat: i === 2 && WANTED.stars >= 3, crew: i === 2 ? 3 : 2, hunt: true, prefer: 'station' });
  const routes = [];
  routes.forEach((r, i) => { const V = makeVehicle(i % 2 ? 'police' : i === 2 ? 'swat' : 'interceptor'); V.lightsOn = true; V.arr = new Path(r, 8); V.s = 0; V.crewN = i === 2 ? 3 : 2; V.swat = i === 2; V.hunt = true;
    const p = V.arr.at(0); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); VEH.push(V); ARRIVALS.push(V); });
}
function updateArrivals(dt) {
  for (let i = ARRIVALS.length - 1; i >= 0; i--) {
    const V = ARRIVALS[i], left = V.arr.len - V.s; V.v = Math.min(24, 3 + left * .9); V.s += V.v * dt;
    const p = V.arr.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); spinWheels(V, dt);
    if (V.s >= V.arr.len - .2) { V.v = 0; ARRIVALS.splice(i, 1); AU.tone(160, .1, 'square', .04); const crew = spawnPolice(V.x + 1.6 * Math.cos(V.h), V.z - 1.6 * Math.sin(V.h), V.crewN, V.swat); crew.forEach(o => { o.depot = V.depot; }); if (V.hunt) crew.forEach(o => { o.role = 'hunt'; const L = WANTED.lastPos || [P.x, P.z]; o.lastSeen = [L[0], L[1]]; o.lastSeenT = G.time; }); }
  }
}
function startEscape() {
  if (G.phase !== 'assault') return;
  G.phase = 'escape'; G.escT = 0; const c = G.carrier;
  if (!PCAR || PCAR.gone) spawnPlayerCar(); /* yours is in the garage: take the patrol car in the east lot */
  while (SUVS.length < 3) suvPark(SUVS.length);
  for (const V of SUVS) if (V.state === 'arrive') { V.state = 'parked'; const sp = SUV_SPOTS[V.idx]; V.x = sp[0]; V.z = sp[1]; V.h = sp[2]; placeVehicle(V); }
  G.carrierV = SUVS[0]; if (c) removeActor(c); G.carrier = null;
  toast('The virus is in the SUV! Shoot their tires — then get to your car!', 5);
  setObj('Shoot the SUV tires (circled), then get in your patrol car (east lot) and pursue.');
  say('Whitfield', `${G.name}, they have it! Get after them — your car is in the east lot!`, true);
  for (const a of ACTORS) if (a.team === 'robber' && a.alive && !a.gone && !a.downed) {
    if (!inBuilding(a.x, a.z, a.y) || dist2(a.x, a.z, 0, 26) < 14) { a.role = 'board'; a.boardV = SUVS.reduce((b, V) => dist2(a.x, a.z, V.x, V.z) < dist2(a.x, a.z, b.x, b.z) ? V : b, SUVS[0]); }
    else removeActor(a);
  }
  AU.alarm(false);
}
function updateEscape(dt) {
  G.escT += dt;
  if (!inBuilding(P.x, P.z, P.y)) G.beenOutside = true;
  const boarding = ACTORS.some(a => a.role === 'board' && a.alive && !a.gone);
  if (G.escT > 12 || (!boarding && G.escT > 6)) startChase();
}
function startChase() {
  G.phase = 'chase'; G.chaseT = 0; for (const a of ACTORS) if (a.role === 'board' && !a.gone) removeActor(a);
  SUVS.forEach((V, i) => { V.route = suvRoute(V.idx); V.s = -i * 0; V.state = 'drive'; V.v = 6; V.lat = [0, -1.4, 1.4][i]; V.depart = i * 1.2; });
  // compute jam trigger distance on the carrier route
  const R = G.carrierV.route; let bs = 0, bd = 1e9; for (let s = 0; s < R.len; s += 2) { const p = R.at(s); const d = dist2(p.x, p.z, 140, -225); if (d < bd) { bd = d; bs = s; } } JAM_S = bs;
  for (let i = 0; i < 5; i++) { const V = makeVehicle(['police', 'swat', 'interceptor', 'police', 'swat'][i]); V.lightsOn = true; V.route = new Path([[-90, 48.2]].concat(MAIN_ROUTE.slice(1)), 12); V.s = -i * 14 + 20; V.v = 20; V.lat = i % 2 ? -1.6 : 1.6; V.idx = i; VEH.push(V); CONVOY.push(V); const p = V.route.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; placeVehicle(V); }
  // the convoy path starts behind; align their s to the SUV route frame
  const off = new Path([[-90, 48.2]].concat(MAIN_ROUTE.slice(1)), 12).len - G.carrierV.route.len; CONVOY.forEach(V => { V.sOff = off; });
  if (JAM_GROUP) { JAM_GROUP.visible = true; for (const b of JAM_GROUP.userData.solids) b.off = false; }
  if (P.inCar) G.inCarSince = 0;
  toast('Pursuit! Stay on them. PIT the lead SUV (marked) to end it.', 5);
  setObj('Chase the SUVs. Get beside the marked SUV\'s rear and mash SPACE to PIT it. Don\'t crash, don\'t stop.');
  say('Dispatch', 'All units, pursuit eastbound on Kessler. Three black SUVs. Suspects are armed. SWAT and Air-1 are joining.', true);
  if (!HELI) { HELI = makeHeli(); HELI.x = -60; HELI.z = 80; HELI.y = 55; }
}
function updateChase(dt) {
  G.chaseT += dt;
  const inB = inBuilding(P.x, P.z, P.y);
  if (!inB) G.beenOutside = true;
  if (G.fireWarn && G.time - G.fireWarn.last > .6 && !G.firedRadio) { say('Whitfield', 'Good. Keep at it.', true, 3); G.fireWarn = null; } /* put right in time */
  if (inB && G.beenOutside && !P.inCar) { fireMe('chase'); return; }
  if (G.inCarSince == null && G.chaseT > 40) { fireMe('noChase'); return; }
  if (P.inCar && G.inCarSince == null) G.inCarSince = G.chaseT;
  const car = G.carrierV;
  // stopped too long → rammed
  if (G.inCarSince != null && G.chaseT - G.inCarSince > 8 && !G.pitDone) {
    const v = P.inCar ? Math.abs(PCAR.v) : 0; G.stopT = v < 3 ? (G.stopT || 0) + dt : 0;
  }
  // PIT maneuver
  const pit = $('pit'); let inWin = false;
  if (P.inCar && car && car.g.visible && !car.spin) {
    const c = Math.cos(car.h), s = Math.sin(car.h); const dx = PCAR.x - car.x, dz = PCAR.z - car.z;
    const f = dx * s + dz * c, l = dx * c - dz * s; const hd = Math.abs(angWrap(PCAR.h - car.h));
    inWin = f > -5.8 && f < -.8 && Math.abs(l) > .7 && Math.abs(l) < 3.4 && PCAR.v > 10 && hd < .6;
  }
  if (inWin) { G.pit = clamp(G.pit + INPUT.mash * .12 - dt * .45, 0, 1); pit.classList.add('on'); }
  else { G.pit = Math.max(0, G.pit - dt * 1.5); pit.classList.remove('on'); }
  INPUT.mash = 0; $('pitb').style.width = G.pit * 100 + '%';
  if (G.pit >= 1) { G.pitDone = true; car.spin = true; car.spinA = 0; pit.classList.remove('on'); toast('PIT successful! The SUV spins out!', 4); say('Dispatch', 'Suspect vehicle is disabled! Units boxing it in!', true); later(3.5, () => win('win2', 'Your PIT maneuver sent the getaway SUV spinning into a light pole. Police box it in and recover K-7, sealed and intact.')); G.phase = 'pitwin'; return; }
  // jam
  if (car.s >= JAM_S) startJam();
}
function startJam() {
  G.phase = 'jam'; G.jamT = 0; $('pit').classList.remove('on');
  if (P.inCar && dist2(P.x, P.z, 160, -228) < 250) G.forceBrake = 2;
  toast('GRIDLOCK! Traffic blocks the whole avenue — the SUVs jump the curb into an alley!', 6);
  say('Dispatch', 'We\'re boxed in by traffic on Kessler! Suspects went through the alley — we\'ve lost visual!', true);
  for (const V of SUVS) if (V !== G.carrierV && V.s < G.carrierV.s - 20) V.g.visible = false;
}
function updateJam(dt) {
  G.jamT += dt;
  const car = G.carrierV;
  if (!ALLEY_TRUCK.visible && (!car.g.visible || car.s > JAM_S + 60)) { ALLEY_TRUCK.visible = true; ALLEY_TRUCK.userData.solid.off = false; ALLEY_TRUCK.userData.solid2.off = false; }
  if (G.jamT > 9 && !SUVS.some(V => V.g.visible && dist2(V.x, V.z, P.x, P.z) < 120)) {
    for (const V of SUVS) V.g.visible = false; ALLEY_TRUCK.visible = true; ALLEY_TRUCK.userData.solid.off = false; ALLEY_TRUCK.userData.solid2.off = false;
    G.phase = 'track'; G.hideT = 240; G.hideWarn = false; setObj('They escaped. Get back to the lab\'s Security Office and trace them on the city CCTV.');
    say('Whitfield', `${G.name}, come back to the Security Office. Bishop can pull the city traffic cams.`, true);
  }
}
// CCTV tracing
const CCTV_STEPS = [
  { cam: 'CAM 214 — Kessler Ave service alley', q: 'The SUVs came out of the alley onto Harbor Road. Which camera shows them?', opts: ['CAM 215 — Harbor Rd westbound', 'CAM 216 — Harbor Rd eastbound', 'CAM 213 — Kessler Ave north'], ok: 0 },
  { cam: 'CAM 231 — Harbor Rd & 3rd St', q: 'Three-car convoy, moving fast. Where next?', opts: ['CAM 233 — 3rd St northbound', 'CAM 230 — Harbor Rd westbound', 'CAM 236 — Dockside ramp'], ok: 1 },
  { cam: 'CAM 240 — Harbor Rd & Mill St', q: 'They slowed down. Which way did they turn?', opts: ['CAM 241 — Harbor Rd continuing west', 'CAM 245 — parking garage entrance', 'CAM 242 — Mill St northbound'], ok: 2 },
  { cam: 'CAM 247 — Mill St & Harlan Yard', q: 'Last camera before they went dark. Where did they stop?', opts: ['CAM 248 — Harlan Yard Auto & Salvage', 'CAM 249 — Mill St continuing north', 'CAM 250 — gas station'], ok: 0 },
];
let cctvI = 0;
function openCCTV() { openUI('cctv'); $('cctv').hidden = false; cctvI = 0; renderCCTV(); }
function renderCCTV() {
  const s = CCTV_STEPS[cctvI]; $('cctvh').textContent = `Step ${cctvI + 1} of ${CCTV_STEPS.length} · last seen on ${s.cam}`; $('cctvq').textContent = s.q;
  $('feeds').innerHTML = s.opts.map((o, i) => `<button class="feed" data-f="${i}"><canvas width="320" height="200"></canvas><span>${esc(o)}</span></button>`).join('');
  [...$('feeds').querySelectorAll('canvas')].forEach((c, i) => drawFeed(c, i === s.ok, o => o, cctvI * 3 + i));
  $('cctvmsg').textContent = '';
}
function drawFeed(c, suv, _, seed) {
  const x = c.getContext('2d'), w = c.width, h = c.height; let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f7a7f'); g.addColorStop(1, '#2a3033'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(20,25,28,${.5 + rnd() * .4})`; const bx = rnd() * w, bw = 40 + rnd() * 70, bh = 50 + rnd() * 80; x.fillRect(bx, h * .55 - bh, bw, bh); }
  x.fillStyle = '#3c4144'; x.beginPath(); x.moveTo(w * .42, h * .5); x.lineTo(w * .58, h * .5); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  x.strokeStyle = 'rgba(230,220,160,.6)'; x.setLineDash([10, 10]); x.beginPath(); x.moveTo(w / 2, h * .5); x.lineTo(w / 2, h); x.stroke(); x.setLineDash([]);
  if (!suv && rnd() < .6) { x.fillStyle = '#b8b2a5'; x.fillRect(w * .55, h * .62, 40, 20); }
  if (suv) for (let i = 0; i < 3; i++) { const sx = w * (.4 + i * .07), sy = h * (.58 + i * .08), sw = 26 + i * 12, sh = 16 + i * 7; x.fillStyle = '#0a0a0a'; x.fillRect(sx, sy, sw, sh); x.fillStyle = '#ff2a1a'; x.fillRect(sx + 2, sy + sh * .4, 4, 3); x.fillRect(sx + sw - 6, sy + sh * .4, 4, 3); }
  const id = x.getImageData(0, 0, w, h); for (let i = 0; i < id.data.length; i += 4) { const n = (rnd() - .5) * 40; const l = (id.data[i] + id.data[i + 1] + id.data[i + 2]) / 3 + n; id.data[i] = l * .9; id.data[i + 1] = l; id.data[i + 2] = l * .9; } x.putImageData(id, 0, 0);
  x.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  x.fillStyle = '#e9ffe9'; x.font = '12px monospace'; x.fillText('REC ● 24-12-2026 ' + String(14 + (seed % 3)).padStart(2, '0') + ':' + String(10 + seed * 3 % 50).padStart(2, '0'), 8, 16);
}
function cctvPick(i) {
  const s = CCTV_STEPS[cctvI];
  if (i !== s.ok) { AU.no(); $('cctvmsg').textContent = 'Nothing on that camera. Look again.'; return; }
  AU.ok(); cctvI++;
  if (cctvI >= CCTV_STEPS.length) {
    closeUI(); G.phase = 'safehouse';
    setObj('Raid the safehouse at Harlan Yard (marked). Call backup on the radio [Q] to follow you, then pick the lock.');
    say('Bishop', 'Got them — Harlan Yard Auto & Salvage, northwest corner of the city. Three black SUVs in the yard.', true, 7);
    later(2.5, () => say('Whitfield', `${G.name}, you have five minutes before they move it again. Call units to follow you — do NOT go in alone.`, true, 7));
    spawnSafehouse(); return;
  }
  renderCCTV();
}
function spawnSafehouse() {
  const pos = [[-282, -272.5], [-262, -274.5], [-270, -280.5], [-256, -288.5], [-276, -294], [-286, -287], [-252, -276], [-288, -266]];
  for (const [x, z] of pos) { const r = spawnRobber(x, z, 'hold'); r.holdPt = [x, z]; r.h = 0; }
  [[-286, -244, .3], [-279, -246, -.2], [-252, -247, .5]].forEach(([x, z, h]) => { const V = makeVehicle('suv'); V.x = x; V.z = z; V.h = h; placeVehicle(V); VEH.push(V); });
}
function updateSafehouse(dt) {
  for (const a of ACTORS) if (a.role === 'stack' && a.alive) { if (dist2(a.x, a.z, a.stackPt[0], a.stackPt[1]) > .5) aiMove(a, a.stackPt[0], a.stackPt[1], 4, dt); else { a.moveSpd = 0; a.crouch = .6; a.aiming = true; a.h = Math.PI; } }
  // lockpicking
  const sd = SAFEHOUSE.door, near = !P.inCar && dist2(P.x, P.z, sd.x, sd.z) < 3;
  if (near && KEYS.KeyE && !G.ui) {
    G.pickT += dt; $('prog').classList.add('on'); $('progl').textContent = 'Picking the lock…'; $('progb').style.width = clamp(G.pickT / 3.5, 0, 1) * 100 + '%';
    if (G.pickT >= 3.5) openSafehouse();
  } else { if (G.pickT > 0) G.pickT = Math.max(0, G.pickT - dt * 2); $('prog').classList.remove('on'); }
}
function openSafehouse() {
  $('prog').classList.remove('on'); const d = SAFEHOUSE.doorObj; d.locked = false; openDoor(d, P.x, P.z, 999);
  const stack = ACTORS.filter(a => a.role === 'stack' && a.alive && dist2(a.x, a.z, SAFEHOUSE.door.x, SAFEHOUSE.door.z) < 30);
  if (!stack.length) {
    G.phase = 'raid'; toast('The lock clicks open…', 2);
    for (const a of ACTORS) if (a.team === 'robber' && a.alive) { a.h = Math.atan2(P.x - a.x, P.z - a.z); a.role = 'hold'; a.holdPt = [a.x, a.z]; a.path.length = 0; a.fireCd = rand(.8, 1.6); }
    say('Gunman', 'Who the hell is that?! Get him!', false, 3); setObj('You went in alone. Clear the safehouse — every gunman inside is awake now.');
    return;
  }
  G.phase = 'raid'; toast('Door is open — breach, breach, breach!', 3); say('SWAT', 'Door open! Going in!', false, 3);
  for (const a of stack) { a.role = 'defend'; a.path.length = 0; }
  setObj('Clear the safehouse. Neutralize every gunman and secure K-7.');
}
function updateRaid(dt) {
  const left = ACTORS.filter(a => a.team === 'robber' && a.alive && !a.gone && !a.downed).length;
  if (left === 0) win('win3', 'The safehouse is clear. SWAT carries out the sealed K-7 case, intact. Every gunman is down.');
}

// ---------------------------------------------------------------- endings
function win(kind, text) { if (G.rogue) { endGame('lose', { mode: 'fired', afterCut: true, reason: 'You turned your weapon on your own people. When the shooting stopped, the police arrested you on the spot.' }, 2.5); return; } endGame(kind, { text }, 2.5); }
function endGame(kind, o, delay) {
  if (G.pendingEnd || G.ended) return; G.pendingEnd = { t: delay || 0, kind, o };
}
function showEnding(kind, o) {
  /* fired: the truck cutscene plays, then the blast reaches you and the Aftermath begins, as when the gunmen get away */
  if (kind === 'lose' && o && o.mode === 'fired' && !o.afterCut && typeof aftermathStart === 'function' && !AFTER.phase && P.alive && !CUT.on) { G.pendingEnd = null; G.wasFired = true; G.rogue = false; truckEnding('after'); return; }
  if (kind === 'lose' && o && o.mode === 'fired' && !o.afterCut && typeof truckEnding === 'function' && !CUT.on) { G.pendingEnd = null; truckEnding({ fired: o }); return; }
  G.ended = true; AU.stopAll(); try { document.exitPointerLock(); } catch (e) {}
  $('hud').hidden = true; for (const id of ['dlg', 'radio', 'armory', 'mapov', 'cctv', 'pause']) $(id).hidden = true;
  const E = $('ending'); E.hidden = false; const T = $('endtxt');
  const stats = `<dl><div><dt>Gunmen neutralized by you</dt><dd>${G.kills}</dd></div><div><dt>Accuracy</dt><dd>${G.shots ? Math.round(G.hits / G.shots * 100) : 0}%</dd></div><div><dt>Allowance spent</dt><dd>${money(G.spent)}</dd></div><div><dt>Difficulty</dt><dd>${D.label}</dd></div></dl>`;
  if (kind === 'lose' && (o.mode === 'truck' || o.mode === 'after')) {
    T.innerHTML = `<h2 class="gameover">GAME OVER</h2><p class="big">${esc(o.reason)}</p>${stats}<button id="again">Play again</button>`; drawEnd('black');
  } else if (kind !== 'lose') {
    const title = { win1: 'Win — the vault held', win2: 'Win — PIT maneuver', win3: 'Win — safehouse cleared', winA: 'Win — the vial is out' }[kind];
    T.innerHTML = `<h2>${title}</h2><p>${esc(o.text)}</p><p>You hand in your radio, sign the incident report, and go home. For once, the city sleeps easy — and so do you.</p>${stats}<button id="again">Play again</button>`;
    drawEnd('home');
  } else {
    const M = { dead: ['You died', 'The world goes dark.', 'The next morning, across the city…', 'black'],
      fired: ['You go home', 'You hand in your badge and drive home. You fall asleep on the couch.', 'When you wake up, the TV is on.', 'couch'],
      arrested: ['Arrested', 'You spend the night in a holding cell downtown, still in your uniform.', 'In the morning, the desk sergeant turns up the TV in the hallway…', 'cell'],
      captured: ['Captured', 'Hours later, police find you zip-tied on the floor of the institute.', 'At the station, everyone is staring at the TV…', 'black'] }[o.mode] || ['You go home', '', 'When you wake up, the TV is on.', 'couch'];
    T.innerHTML = `<h2>${M[0]}</h2><p class="big">${esc(o.reason)}</p><p>${M[1]}</p><p class="later" id="later">${M[2]}</p><div id="tvwrap"></div>${stats}<button id="again">Play again</button>`;
    drawEnd(M[3]);
    setTimeout(() => { drawEnd('tv'); const l = $('later'); if (l) l.classList.add('on'); }, 3500);
  }
  $('again').onclick = () => { try { sessionStorage.setItem('cp_menu', JSON.stringify({ name: G.name, dk: G.dk })); } catch (e) {} location.reload(); };
  { const S = typeof readSave === 'function' ? readSave() : null; /* the Aftermath (and the blast): pick up from the last checkpoint */
    if (kind === 'lose' && o && o.mode === 'after' && S && (S.pre || S.after) && S.name === G.name) { const b = document.createElement('button'); b.id = 'retry'; b.textContent = 'Retry from checkpoint'; $('again').before(b);
      b.onclick = () => { try { sessionStorage.setItem('cp_load', '1'); sessionStorage.setItem('cp_menu', JSON.stringify({ name: S.name, dk: S.dk })); } catch (e) {} location.reload(); }; } }
}
let endAnim = null;
function drawEnd(scene2) {
  const c = $('endc'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const w = c.width, h = c.height;
  cancelAnimationFrame(endAnim); let t0 = performance.now();
  const frame = () => {
    const t = (performance.now() - t0) / 1000;
    if (scene2 === 'home') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6b26b'); g.addColorStop(.6, '#e06a4f'); g.addColorStop(1, '#3a2340'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffe1a8'; x.beginPath(); x.arc(w * .7, h * .62, h * .09, 0, TAU); x.fill();
      x.fillStyle = '#2a1b2e'; for (let i = 0; i < 18; i++) { const bw = w / 18; x.fillRect(i * bw, h * .55 + ((i * 37) % 7) * h * .03, bw - 4, h); }
      x.fillStyle = '#1b1220'; x.fillRect(0, h * .78, w, h); x.fillStyle = '#3d2a35'; x.beginPath(); x.moveTo(w * .15, h * .78); x.lineTo(w * .25, h * .66); x.lineTo(w * .35, h * .78); x.fill(); x.fillRect(w * .17, h * .78, w * .16, h * .14);
      x.fillStyle = '#ffd27a'; x.fillRect(w * .2, h * .8, w * .03, h * .05); x.fillRect(w * .27, h * .8, w * .03, h * .05);
    } else if (scene2 === 'cell') {
      x.fillStyle = '#23262a'; x.fillRect(0, 0, w, h); x.fillStyle = '#2d3136'; for (let i = 0; i < 9; i++) x.fillRect(0, i * h / 9, w, 2);
      x.fillStyle = '#5a5e63'; x.fillRect(w * .08, h * .7, w * .36, h * .06); x.fillStyle = '#3a3e43'; x.fillRect(w * .08, h * .76, w * .36, h * .24);
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(.75, 'rgba(255,240,200,.08)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#111316'; for (let i = 0; i < 14; i++) x.fillRect(i * w / 14 + w / 40, 0, w / 70, h); x.fillRect(0, h * .08, w, h * .02); x.fillRect(0, h * .9, w, h * .02);
    } else if (scene2 === 'black' || scene2 === 'couch') {
      x.fillStyle = scene2 === 'black' ? '#000' : '#14161c'; x.fillRect(0, 0, w, h);
      if (scene2 === 'couch') { x.fillStyle = '#2b2f3a'; x.fillRect(w * .2, h * .7, w * .6, h * .2); x.fillStyle = '#3a3f4d'; x.fillRect(w * .2, h * .6, w * .6, h * .12); }
    } else if (scene2 === 'tv') {
      x.fillStyle = '#0e0f12'; x.fillRect(0, 0, w, h);
      const tw = Math.min(w * .62, h * .78), th = tw * .58, tx = (w - tw) / 2, ty = h * .04;
      x.fillStyle = '#1d1f24'; x.fillRect(tx - 16, ty - 16, tw + 32, th + 32);
      const g = x.createLinearGradient(0, ty, 0, ty + th); g.addColorStop(0, '#b45a2a'); g.addColorStop(1, '#2a1810'); x.fillStyle = g; x.fillRect(tx, ty, tw, th);
      x.fillStyle = '#1a1210'; for (let i = 0; i < 14; i++) { const bw = tw / 14; const bh = th * (.25 + ((i * 53) % 9) / 20); x.fillRect(tx + i * bw, ty + th * .75 - bh, bw - 3, bh + th * .25); }
      for (let i = 0; i < 9; i++) { const r = th * (.12 + i * .03) + Math.sin(t * 1.2 + i) * 6; x.fillStyle = `rgba(${60 + i * 10},${50 + i * 8},${45 + i * 6},.35)`; x.beginPath(); x.arc(tx + tw * .45 + Math.sin(i) * 30, ty + th * .45 - i * 8 - t * 3 % 20, r, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(255,170,60,.5)'; x.beginPath(); x.arc(tx + tw * .45, ty + th * .62, th * .1 + Math.sin(t * 8) * 4, 0, TAU); x.fill();
      x.fillStyle = '#c4161c'; x.fillRect(tx, ty + th * .72, tw, th * .12); x.fillStyle = '#fff'; x.font = `800 ${Math.round(th * .065)}px "Barlow Condensed", sans-serif`; x.fillText('BREAKING: TRUCK BOMB DETONATES DOWNTOWN — STOLEN VIRUS RELEASED', tx + 14, ty + th * .8, tw - 28);
      x.fillStyle = '#111'; x.fillRect(tx, ty + th * .84, tw, th * .1); x.fillStyle = '#ffd24a'; x.font = `600 ${Math.round(th * .045)}px "Barlow", sans-serif`;
      const tick = 'Officials confirm the pathogen stolen from the Helix Biocontainment Institute was dispersed in the blast  •  Hospitals overwhelmed  •  Shelter in place across the metro area  •  Masks and quarantine ordered for downtown  •  ';
      x.save(); x.beginPath(); x.rect(tx, ty + th * .84, tw, th * .1); x.clip(); const off = (t * 120) % (tw * 3); x.fillText(tick + tick, tx + tw - off, ty + th * .905); x.restore();
      x.fillStyle = '#c4161c'; x.fillRect(tx + 14, ty + 14, th * .2, th * .07); x.fillStyle = '#fff'; x.font = `800 ${Math.round(th * .05)}px "Barlow Condensed", sans-serif`; x.fillText('LIVE', tx + 22, ty + 14 + th * .055);
      x.fillStyle = 'rgba(255,255,255,.04)'; for (let y = ty; y < ty + th; y += 3) x.fillRect(tx, y, tw, 1);
      x.fillStyle = '#1d1f24'; x.fillRect(w / 2 - 40, ty + th + 16, 80, 30);
    }
    endAnim = requestAnimationFrame(frame);
  };
  frame();
}

// ---------------------------------------------------------------- HUD
function drawDoll() {
  const c = $('doll'); if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, 120, 220);
  P.woundFlash = Math.max(0, (P.woundFlash || 0) - (drawHUD.dt || .1) * 1.4);
  const W = P.wounds || { head: [], torso: [], armL: [], armR: [], legL: [], legR: [] };
  const fill = reg => { const n = W[reg].length; const k = Math.min(1, n / 4); return `rgba(${Math.round(200 + 55 * k)},${Math.round(205 - 160 * k)},${Math.round(210 - 170 * k)},.85)`; };
  const shape = (reg, f) => { x.fillStyle = fill(reg); x.beginPath(); f(); x.fill(); };
  shape('head', () => x.arc(60, 22, 13, 0, TAU)); x.fillRect(55, 34, 10, 6);
  shape('torso', () => x.roundRect ? x.roundRect(38, 40, 44, 70, 9) : x.rect(38, 40, 44, 70));
  shape('armR', () => x.roundRect ? x.roundRect(17, 43, 17, 70, 7) : x.rect(17, 43, 17, 70)); shape('armL', () => x.roundRect ? x.roundRect(86, 43, 17, 70, 7) : x.rect(86, 43, 17, 70));
  shape('legR', () => x.roundRect ? x.roundRect(39, 112, 20, 96, 7) : x.rect(39, 112, 20, 96)); shape('legL', () => x.roundRect ? x.roundRect(61, 112, 20, 96, 7) : x.rect(61, 112, 20, 96));
  for (const reg in W) for (const [bx, by, r] of W[reg]) { const g = x.createRadialGradient(bx, by, 0, bx, by, r * 1.6); g.addColorStop(0, 'rgba(150,0,0,.95)'); g.addColorStop(.6, 'rgba(190,10,10,.8)'); g.addColorStop(1, 'rgba(190,10,10,0)'); x.fillStyle = g; x.beginPath(); x.arc(bx, by, r * 1.6, 0, TAU); x.fill(); }
  if (P.woundFlash > 0 && P.woundReg) { const [cx, cy, r] = WOUND_REG[P.woundReg]; x.strokeStyle = `rgba(255,60,40,${P.woundFlash})`; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r * 2.4, 0, TAU); x.stroke(); }
  if (P.legInjured) { x.fillStyle = '#ff5a3c'; x.font = '700 18px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText('NO SPRINT', 60, 218); }
}
function drawHUD() {
  if (!G || G.ended) return;
  const w = curW() || { name: 'Empty hands', id: '', cal: '' }, A = G.ammo[w.id] || { mag: 0, res: 0 }, unarmed = !curW();
  $('who').textContent = `${G.name} · ${D.rank} · Clearance L${D.clear + (G.clearBonus || 0)}`;
  $('room').textContent = P.inCar ? 'Driving' : (roomAt(P.x, P.z, P.y) || (inNavArea(P.x, P.z) ? 'Institute grounds' : 'City streets'));
  const hp = clamp(P.hp, 0, 100), sp = clamp(P.stam / stamMax() * 100, 0, 100);
  $('hpb').style.width = hp + '%'; $('hpb').className = hp < 35 ? 'low' : ''; $('hpn').textContent = Math.ceil(hp);
  $('stb').style.width = sp + '%'; $('stb').className = sp < 25 ? 'low' : ''; $('stn').textContent = Math.floor(sp);
  $('armt').textContent = `${AMAP[G.armor].level !== '—' ? AMAP[G.armor].name : 'No armor'} · ${gearWeight().toFixed(1)} kg · IFAK ×${G.ifak}`;
  $('wname').textContent = P.inCar ? PCAR.hudName || (/^(police|interceptor|swat)$/.test(PCAR.type) ? 'Patrol car' : ({ suv: 'SUV', van: 'Van', truck: 'Truck' })[PCAR.type] || 'Car') : w.name;
  $('ammo').innerHTML = P.inCar ? `${Math.round(Math.abs(PCAR.v) * 3.6)}<small> km/h · fuel ${Math.round((PCAR.fuel != null ? PCAR.fuel : 1) * 100)}%</small>` : unarmed ? '—' : `${A.mag}<small> / ${A.res}</small>`;
  $('wsub').textContent = P.inCar ? 'E exit · V camera · Shift handbrake' : G.arrest ? 'Surrendered' : unarmed ? 'Holstered · 1/2 draw · G surrender' : (P.reloadT > 0 ? 'Reloading…' : `${w.cal} · ${w.auto ? 'full auto' : 'semi'} · 1/2/3 swap`);
  $('cross').style.opacity = P.inCar || G.arrest ? 0 : unarmed ? .35 : (P.ads > .5 ? .4 : 1);
  // timers
  const T = [];
  if (G.phase === 'shift') {
    if (G.cover) T.push(['Ramirez covering your post', G.coverT, G.coverT < 60]);
    if (G.patrol) T.push(['Interior patrol', null]);
  }
  if (G.phase === 'suv' || G.phase === 'assault') { if (G.backupETA != null && !G.backupArrived) T.push(['Police backup ETA', G.backupETA, false]); }
  if (G.phase === 'assault') { if (G.backup2ETA > 0) T.push(['Tactical team ETA', G.backup2ETA, false]); T.push(['SWAT perimeter arrives', G.winAt - G.aT, false]); const ex = ACTORS.find(a => a.extracting > 0 && a.alive); if (ex || G.vaultP > 0) T.push([`Vault breach ${Math.round(Math.min(1, G.vaultP || 0) * 100)}%${ex ? ' — drilling' : ''}`, null, !!ex]); }
  if (G.phase === 'escape') T.push(['SUVs leaving', Math.max(0, 12 - G.escT), true]);
  if (G.phase === 'manhunt') { T.push([`Police units in pursuit: ${PURSUERS.length}`, null, true]); if (G.rb) T.push([`Roadblock: ${G.rb.name}`, null, true]); if (G.spiked) T.push(['Tires shredded', null, true]); }
  else if (G.rogue) { const n = ACTORS.filter(x => x.alive && !x.gone && x.role === 'hunt').length; T.push([inNavArea(P.x, P.z) ? `Security hunting you: ${n}` : `Police searching for you: ${n}`, null, true]); }
  if (G.hideT != null && G.hideT > 0 && ACTORS.some(a => a.team === 'robber' && a.alive && !a.gone && !a.downed)) T.push(['The gunmen are holed up — time left', G.hideT, G.hideT < 60]);
  if (G.phase === 'chase' && G.stopT > .5) T.push(['MOVE! You are a sitting duck', 4 - G.stopT, true]);
  $('timers').innerHTML = T.map(t => `<div class="chip ${t[2] ? 'warn' : ''}"><span>${esc(t[0])}</span>${t[1] != null ? '<b>' + fmtTime(t[1]) + '</b>' : ''}</div>`).join('');
  const it = findInteract(); $('prompt').innerHTML = it ? `<kbd>E</kbd> ${esc(it.label)}` : '';
  $('prompt').style.opacity = it ? 1 : 0;
  if (G.toastT > 0) { G.toastT -= drawHUD.dt || .1; if (G.toastT <= 0) $('toast').classList.remove('on'); }
  drawMini();
}
function objectiveMarks() {
  const m = [];
  if (G.phase === 'escape' || (G.phase === 'chase' && !P.inCar)) if (PCAR) m.push([PCAR.x, PCAR.z, 'Your car']);
  if (G.phase === 'chase' && G.carrierV && G.carrierV.g.visible) m.push([G.carrierV.x, G.carrierV.z, 'VIRUS', true]);
  if (G.phase === 'track') m.push([26, 21, 'CCTV']);
  if (G.phase === 'safehouse') m.push([SAFEHOUSE.door.x, SAFEHOUSE.door.z, 'Safehouse']);
  if (G.phase === 'shift' && !inLobby(P.x, P.z) && !G.patrol) m.push([5, 17.4, 'Post']);
  if (G.phase === 'assault' && G.carrier) m.push([G.carrier.x, G.carrier.z, 'Carrier', true]);
  if (G.phase === 'assault' && G.caseDropped) m.push([G.casePos[0], G.casePos[1], 'Virus case', true]);
  if (G.phase === 'after' && typeof AFTER !== 'undefined' && !(typeof INTERIOR !== 'undefined' && INTERIOR.on)) { /* the Aftermath: where to go next */
    if (AFTER.phase === 'hospital' || (AFTER.phase === 'mission' && !AFTER.kit) || (AFTER.phase === 'mission' && AFTER.vial)) m.push([AFTER_CP.x - 13, AFTER_CP.z - 4.6, AFTER.vial ? 'Checkpoint — hand in the vial' : 'Army checkpoint']);
    else if (AFTER.phase === 'mission' && AFTER.vialDrop) m.push([AFTER.vialDrop.x, AFTER.vialDrop.z, 'The vial — where you fell', true]);
    else if (AFTER.phase === 'mission' && !AFTER.vial) { const v = (typeof NAV !== 'undefined' && NAV.vault) || [0, -30.2]; m.push([v[0], v[1], 'Helix vault — the vial']); } }
  return m;
}
function drawMini() {
  const c = $('mini'), x = c.getContext('2d'), W = c.width;
  const sc = P.inCar ? .7 : (inNavArea(P.x, P.z) ? 3 : 1.4);
  x.fillStyle = '#20262c'; x.fillRect(0, 0, W, W);
  const sw = W / sc * MAPSCALE; x.imageSmoothingEnabled = true;
  x.drawImage(MAPCANVAS, (P.x + MAPOFF) * MAPSCALE - sw / 2, (P.z + MAPOFF) * MAPSCALE - sw / 2, sw, sw, 0, 0, W, W);
  const tp = (wx, wz) => [W / 2 + (wx - P.x) * sc, W / 2 + (wz - P.z) * sc];
  const dot = (wx, wz, col, r) => { const [px, py] = tp(wx, wz); if (px < -5 || py < -5 || px > W + 5 || py > W + 5) return; x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
  for (const a of ACTORS) if (a.alive && !a.gone) dot(a.x, a.z, a.team === 'robber' ? '#ff4a3a' : a.team === 'civ' ? '#d8d8d8' : '#5aa9ff', 2.6);
  for (const V of VEH) if (V.g.visible && !V.traffic && V !== PCAR) dot(V.x, V.z, V.type === 'suv' ? '#111' : '#5aa9ff', 4);
  if (PCAR && !P.inCar) dot(PCAR.x, PCAR.z, '#f2c230', 4);
  for (const m of objectiveMarks()) { let [px, py] = tp(m[0], m[1]); px = clamp(px, 8, W - 8); py = clamp(py, 8, W - 8); x.fillStyle = m[3] ? '#ff4a3a' : '#f2c230'; x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillRect(-5, -5, 10, 10); x.restore(); }
  const hdg = P.inCar ? PCAR.h : Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw));
  x.save(); x.translate(W / 2, W / 2); x.rotate(-hdg + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -8); x.lineTo(5, 6); x.lineTo(0, 3); x.lineTo(-5, 6); x.fill(); x.restore();
}
const _pv = new THREE.Vector3();
function project(x3, y3, z3) { _pv.set(x3, y3, z3).project(camera); if (_pv.z > 1) return null; return [(_pv.x + 1) / 2 * innerWidth, (1 - _pv.y) / 2 * innerHeight]; }
function drawOverlay() {
  const M_ = G && !G.ended ? objectiveMarks() : [], tyres = G && !G.ended && ['escape', 'chase'].includes(G.phase); /* runs every frame, so the markers stay glued to the world when you turn */
  if (!M_.length && !tyres) { if (drawOverlay.dirty) { const c0 = $('ov'); c0.getContext('2d').clearRect(0, 0, c0.width, c0.height); drawOverlay.dirty = false; } return; }
  drawOverlay.dirty = true; const c = $('ov'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  const dpr = c.width / innerWidth; x.save(); x.scale(dpr, dpr);
  // tire circles
  if (tyres) for (const V of SUVS) {
    if (!V.g.visible || dist2(V.x, V.z, P.x, P.z) > 70) continue;
    for (const t of V.tires) { const p = tireWorld(V, t); const s = project(p.x, p.y, p.z); if (!s) continue; const d = camera.position.distanceTo(_pv.set(p.x, p.y, p.z)); const r = clamp(320 / d, 7, 40);
      x.strokeStyle = V.slowed ? 'rgba(160,160,160,.7)' : 'rgba(255,60,40,.95)'; x.lineWidth = 2; x.beginPath(); x.arc(s[0], s[1], r, 0, TAU); x.stroke(); }
  }
  for (const m of M_) {
    const s = project(m[0], 2.5, m[1]); if (!s) continue; const d = dist2(P.x, P.z, m[0], m[1]);
    x.fillStyle = m[3] ? '#ff4a3a' : '#f2c230'; x.save(); x.translate(s[0], s[1]); x.rotate(Math.PI / 4); x.fillRect(-6, -6, 12, 12); x.restore();
    x.font = '600 13px Barlow, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(`${m[2]} · ${Math.round(d)} m`, s[0], s[1] - 14);
  }
  x.restore();
}
function drawBigMap() {
  const c = $('bigmap'), x = c.getContext('2d'); const S = Math.min(innerWidth, innerHeight) * .86; c.width = c.height = S;
  x.drawImage(MAPCANVAS, 0, 0, S, S); const k = S / MAPSPAN;
  const tp = (wx, wz) => [(wx + MAPOFF) * k, (wz + MAPOFF) * k];
  for (const m of objectiveMarks()) { const [px, py] = tp(m[0], m[1]); x.fillStyle = m[3] ? '#ff4a3a' : '#f2c230'; x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = '600 14px Barlow'; x.fillText(m[2], px + 10, py + 4); }
  const lbl = [[180, 90, 'Town centre'], [-270, -300, 'Harlan Yard'], [230, -235, 'Kessler Ave']];
  x.font = '700 22px Barlow'; x.fillStyle = 'rgba(255,255,255,.55)'; for (const [id, D] of Object.entries(DISTRICTS)) if (id !== 'lab') { const [px, py] = tp((D.x0 + D.x1) / 2, (D.z0 + D.z1) / 2); x.fillText(D.name.toUpperCase(), px - x.measureText(D.name.toUpperCase()).width / 2, py); }
  x.font = '600 13px Barlow'; x.fillStyle = 'rgba(255,255,255,.85)'; for (const [a, b, t] of lbl) { const [px, py] = tp(a, b); x.fillText(t, px - 30, py); }
  const [px, py] = tp(P.x, P.z); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 6, 0, TAU); x.fill(); x.strokeStyle = '#000'; x.stroke();
}

// ---------------------------------------------------------------- main step
function step(dt) {
  nanGuard();
  G.time += dt; runTimers(); AU.alarmTick(); skyTick(dt); hostageTick(dt); searchTick(dt); corridorTraffic(dt); buildingResponseTick(); towerTick(dt); shopTick(dt); pickTick(dt); cullTick(dt); policeArrestTick(); if (P.stunT > 0) P.stunT -= dt; if (G.graceT > 0) G.graceT -= dt; if (G.helpT > 0) G.helpT -= dt; updateHeli(dt); updateWanted(dt); updateHideout(dt);
  if (G.arrest) { updateArrest(dt); updateDoors(dt); updateActors(dt); updateVehicles(dt); updateFX(dt); flashBars(dt); if (G.pendingEnd) { G.pendingEnd.t -= dt; if (G.pendingEnd.t <= 0) showEnding(G.pendingEnd.kind, G.pendingEnd.o); } return; }
  if (typeof FLY !== 'undefined' && FLY.on) flightTick(dt); else if (P.inCar) updatePlayerCar(dt); else if (P.alive && !(typeof SL !== 'undefined' && SL.climb)) updatePlayer(dt);
  if (typeof flyWrecksTick === 'function') flyWrecksTick(dt); if (typeof lockedTick === 'function') lockedTick(dt); if (typeof behTick === 'function') behTick(dt); if (typeof jobsTick === 'function') jobsTick(dt);
  updateDoors(dt); updateActors(dt); updateVehicles(dt); if (typeof vehicleDetailTick === 'function') vehicleDetailTick(dt); if (typeof ambientTick === 'function') ambientTick(dt); if (typeof streetTick === 'function') streetTick(dt); if (typeof kitsTick === 'function') kitsTick(dt); if (typeof liteTick === 'function') liteTick(dt); if (typeof streetlifeTick === 'function') { streetlifeTick(dt); fistTick(dt); } if (typeof bankTick === 'function') bankTick(dt); if (typeof airportTick === 'function') airportTick(); if (typeof highwayTick === 'function') highwayTick(); if (typeof aftermathTick === 'function') aftermathTick(dt); updateFX(dt); flashBars(dt); updateWorld(dt);
  switch (G.phase) {
    case 'shift': updateShift(dt); break; case 'suv': updateSUVPhase(dt); break; case 'assault': updateAssault(dt); break;
    case 'escape': updateEscape(dt); break; case 'chase': updateChase(dt); break; case 'jam': updateJam(dt); break;
    case 'safehouse': updateSafehouse(dt); break; case 'raid': updateRaid(dt); if (G.executing) { G.executing += dt; } break;
    case 'track': break; case 'rogue': updateRogue(dt); break; case 'manhunt': updateManhunt(dt); break;
  }
  if (G.pendingEnd) { G.pendingEnd.t -= dt; if (G.pendingEnd.t <= 0) { const e = G.pendingEnd; showEnding(e.kind, e.o); } }
}
// last line of defence against the "void": a NaN position anywhere would make the camera (or whatever touches it) NaN and nothing renders
const LASTGOOD = { x: 0, z: 0, y: 0 };
function nanGuard() {
  const bad = v => !Number.isFinite(v);
  if (P.inCar && PCAR && (bad(PCAR.x) || bad(PCAR.z) || bad(PCAR.h) || bad(PCAR.v))) { console.warn('nanGuard: player car'); PCAR.x = LASTGOOD.x; PCAR.z = LASTGOOD.z; PCAR.v = 0; PCAR.steer = 0; if (bad(PCAR.h)) PCAR.h = 0; placeVehicle(PCAR); }
  if (bad(P.x) || bad(P.z) || bad(P.y)) { console.warn('nanGuard: player'); P.x = LASTGOOD.x; P.z = LASTGOOD.z; P.y = LASTGOOD.y; P.vy = 0; }
  else { LASTGOOD.x = P.x; LASTGOOD.z = P.z; LASTGOOD.y = P.y; }
  nanGuard.t = (nanGuard.t || 0) + 1; if (nanGuard.t % 30) return;
  for (const a of ACTORS) if (!a.gone) { if (bad(a.h)) a.h = 0; if (a.y != null && bad(a.y)) a.y = 0; if (bad(a.headY)) a.headY = 0; if (bad(a.headX)) a.headX = 0; if (bad(a.crouch)) a.crouch = 0; if (bad(a.moveSpd)) a.moveSpd = 0; }
  for (const V of VEH) if (V.g) { if (bad(V.h)) V.h = 0; if (V.y != null && bad(V.y)) V.y = 0; if (V.pitch != null && bad(V.pitch)) V.pitch = 0; if (V.roll != null && bad(V.roll)) V.roll = 0; }
  for (const a of ACTORS) if (!a.gone && (bad(a.x) || bad(a.z))) { if (a.path2) { a.ps = 0; const p = a.path2.at(0); a.x = p.x; a.z = p.z; } else removeActor(a); }
  for (const V of VEH) if (V !== PCAR && (bad(V.x) || bad(V.z))) { if (V.path) { V.s = 0; V.cur = V.spd || 8; const p = V.path.at(0); V.x = p.x; V.z = p.z; V.h = p.h; } else { V.x = V.x0 != null ? V.x0 : 0; V.z = V.z0 != null ? V.z0 : 0; V.g.visible = false; } V.v = 0; placeVehicle(V); }
}
function menuCam(dt) { menuCam.t = (menuCam.t || 0) + dt * .04; const t = menuCam.t + .6; camera.position.set(Math.sin(t) * 62, 30, 4 + Math.cos(t) * 62); camera.lookAt(0, 2, 0); }
/* the win and jail scenes run instead of the simulation, but their fades, lines and endings are game timers: keep that clock going
   (it used to stand still, so the screen stayed black and the win scene never ended) */
function sceneClock(dt) { if (G && ((typeof JAIL !== 'undefined' && JAIL.on) || (typeof WINCUT !== 'undefined' && WINCUT.on))) { G.time += dt; runTimers(); return true; } return false; }
function loop() {
  requestAnimationFrame(loop);
  const raw0 = CLOCK.getDelta();
  if (VIDEO.fps > 0) { loop.acc = (loop.acc || 0) + raw0; if (loop.acc < 1 / VIDEO.fps - .002) return; } // Max framerate: skip this display frame
  const raw = VIDEO.fps > 0 ? loop.acc : raw0, dt = Math.min(raw, .05); loop.acc = 0;
  if (typeof musicTick === 'function') musicTick(); /* every frame, paused or not, so the radio stops with the game */
  if (drawOverlay.dirty && (CUT.on || (typeof JAIL !== 'undefined' && JAIL.on) || (typeof WINCUT !== 'undefined' && WINCUT.on))) { const c = $('ov'); c.getContext('2d').clearRect(0, 0, c.width, c.height); drawOverlay.dirty = false; } /* no markers left over a scene */
  sceneClock(dt);
  if (typeof jailTick === 'function' && jailTick(dt)) return; /* the jail-release scene */
  if (typeof winCutTick === 'function' && WINCUT.on) { winCutTick(dt); if (typeof worldTick === 'function') worldTick(dt); flashBars(dt); renderFrame(false); return; } /* the win scene */
  if (CUT.on) { updateCut(dt); renderCut(); return; }
  debugHUD(raw);
  if (G && !G.ended && !G.paused && !G.ui && worldTick(raw)) { renderFrame(false); return; }
  if (G && !G.ended && !G.ui && !G.paused) perfWatch(raw);
  if (G && !G.ended && !G.ui && !G.paused) { try { if (CHEAT.speed > 1) { for (let i = 0; i < CHEAT.speed; i++) step(dt); } else step(dt * CHEAT.speed * hitStopK(raw)); } catch (e) { setTimeout(() => { throw e; }, 0); } } /* an error in the simulation is still reported, but this frame is drawn anyway: the picture never freezes */
  else if (!G) menuCam(dt);
  else if (G && (G.ui || G.paused)) { flashBars(0); if (G.ui === 'dlg' && G.talkTo && G.talkTo.alive) { const t = G.talkTo; t.idleT += dt; t.moveSpd = 0; t.path.length = 0; t.lookAt = [P.x, P.z, camera.position.y]; t.pose = 'talk'; animateActor(t, dt); } }
  updateLighting(camera.position.x, camera.position.y, camera.position.z);
  renderFrame(!!(G && !G.ended && !P.inCar && P.alive && !(typeof FLY !== 'undefined' && FLY.on)));
  if (G) { loop.hud = (loop.hud || 0) + raw; drawOverlay(); if (loop.hud > .1 || G.ui) { drawHUD.dt = G.paused ? 0.0001 : Math.min(loop.hud, .5); loop.hud = 0; drawHUD(); drawDoll(); moneyHUD(); wantedHUD(); } }
}
function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = vmCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix();
  resizePost();
  const o = $('ov'); const dpr = Math.min(devicePixelRatio, 2); o.width = innerWidth * dpr; o.height = innerHeight * dpr;
}

// ---------------------------------------------------------------- input
function playing() { return G && !G.ended && !G.ui && !G.paused; }
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  KEYS[e.code] = true; if (!G || G.ended) return;
  if (e.code === 'KeyI' && !e.repeat && (G.ui === 'inv' || !G.ui)) { if (G.ui === 'inv') closeUI(); else openInv(); return; }
  if (e.code === 'Backquote') { e.preventDefault(); if (G.ui === 'cheats') closeUI(); else if (!G.ui) openCheats(); return; }
  if (G.ui === 'dlg' || G.ui === 'radio') { const n = parseInt(e.key, 10); if (n >= 1 && n <= 9) dlgPick(n - 1); if (e.code === 'Escape') closeUI(); return; }
  if (G.ui) { if (e.code === 'Escape' || (e.code === 'KeyM' && G.ui === 'mapov') || (e.code === 'Tab' && G.ui === 'mapov')) { e.preventDefault(); closeUI(); } return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (G.paused) return;
  if (e.code === 'Space' && !e.repeat) INPUT.mash++;
  if (e.code === 'KeyE' && !e.repeat) { const it = findInteract(); if (it && it.act) it.act(); }
  if (e.code === 'KeyR' && !P.inCar) startReload();
  if (G.arrest) return;
  if (e.code === 'Digit1') switchWeapon('prim'); if (e.code === 'Digit2') switchWeapon('side'); if (e.code === 'Digit3') switchWeapon('none');
  if (e.code === 'KeyG' && !e.repeat && !P.inCar) surrender();
  if (e.code === 'KeyQ') openRadio();
  if (e.code === 'KeyH') useIFAK();
  if (e.code === 'KeyV' && typeof FLY !== 'undefined' && FLY.on) { FLY.cam = 1 - FLY.cam; FLY.camInit = false; }
  if (e.code === 'KeyV' && P.inCar) { camMode = 1 - camMode; P.lookOff = 0; }
  if (e.code === 'KeyM' || e.code === 'Tab') { openUI('mapov'); $('mapov').hidden = false; drawBigMap(); }
});
addEventListener('keyup', e => { KEYS[e.code] = false; });
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; INPUT.down = INPUT.rdown = false; });
addEventListener('mousemove', e => {
  if (!playing()) return; if (!INPUT.locked && !(e.buttons & 2)) return;
  const s = .0022 * (1 - P.ads * .4);
  if (typeof FLY !== 'undefined' && FLY.on) { FLY.mx += e.movementX; FLY.my += e.movementY; return; } /* the control stick */
  if (P.inCar) { P.lookOff = clamp((P.lookOff || 0) - e.movementX * s, -1.6, 1.6); P.pitch = clamp(P.pitch - e.movementY * s, -.6, .6); return; }
  if (G.doorPick) { G.doorPick.ang = clamp(G.doorPick.ang + e.movementX * .0035, -1.4, 1.4); return; } /* the mouse turns the pick */
  P.yaw -= e.movementX * s; P.pitch = clamp(P.pitch - e.movementY * s, -1.5, 1.5);
});
document.addEventListener('pointerlockchange', () => {
  INPUT.locked = document.pointerLockElement === $('c');
  /* the hidden music player grabbed the keyboard: that isn't you pressing Esc. Take it back and carry on */
  if (!INPUT.locked && G && !G.ended && !G.ui && !G.paused && typeof MUS !== 'undefined' && MUS.frame && document.activeElement === MUS.frame) { try { MUS.frame.blur(); window.focus(); } catch (e) {} lockPointer(); return; }
  if (!INPUT.locked && G && !G.ended && !G.ui && !CUT.on && !(typeof WINCUT !== 'undefined' && WINCUT.on) && !(typeof JAIL !== 'undefined' && JAIL.on)) { G.paused = true; $('pause').hidden = false; INPUT.down = false; }
  if (INPUT.locked && G) { G.paused = false; $('pause').hidden = true; }
});

// ---------------------------------------------------------------- menu & boot
function startGame() {
  AU.init();
  const name = ($('pname').value || '').trim().slice(0, 20) || 'Officer';
  const dk = document.querySelector('.diff.on')?.dataset.d || 'normal';
  try { sessionStorage.setItem('cp_menu', JSON.stringify({ name, dk, q: document.querySelector('.q.on')?.dataset.q })); } catch (e) {}
  newState(name, dk);
  setQuality(document.querySelector('.q.on')?.dataset.q || QUALITY.rec || 'low'); PERF.warm = 0;
  makeCardHand(); if (!HANDSUP) { buildArrestVM(); buildFist(); }
  $('menu').hidden = true; $('hud').hidden = false;
  P.x = 5; P.z = 17.4; P.yaw = Math.PI; P.pitch = 0; P.stam = stamMax();
  setViewWeapon(null);
  setObj('Your shift has started. Walk your rounds — you can go anywhere, inside or out. Gear up at the Armory with your allowance.');
  later(0.8, () => say('Whitfield', `Morning, ${name}. Walk your rounds and keep your radio on. Haynes has your ${money(D.money)} monthly allowance loaded for requisitions — make it quick.`, true, 9));
  later(2.5, () => say('', 'Tip: your pistol is holstered — press 2 to draw, 3 to holster · Q radio · E interact · M map · G surrender', false, 9));
  lockPointer();
}
function setupMenu() {
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem('cp_menu') || 'null'); } catch (e) {}
  const hot = window.claude && window.claude.hot && window.claude.hot.data; if (!saved && hot && hot.name) saved = hot;
  if (saved) { $('pname').value = saved.name || ''; document.querySelectorAll('.diff').forEach(b => b.classList.toggle('on', b.dataset.d === saved.dk)); if (saved.q) document.querySelectorAll('.q').forEach(b => b.classList.toggle('on', b.dataset.q === saved.q)); }
  QUALITY.tier = gpuTier(); QUALITY.rec = QUALITY.tier === 'high' ? 'high' : QUALITY.tier === 'mid' ? 'mid' : 'low';
  /* (bone uniforms on old Intel GPUs are chosen in boot(), before the renderer reads the GPU) */
  if (!(saved && saved.q)) document.querySelectorAll('.q').forEach(b => b.classList.toggle('on', b.dataset.q === QUALITY.rec));
  const qnote = () => { const sel = document.querySelector('.q.on')?.dataset.q, n = $('qnote'); if (!n) return;
    n.textContent = (sel === 'high' && QUALITY.tier !== 'high') ? 'Warning: High (with ambient occlusion) is likely too heavy for this graphics chip (' + (QUALITY.gpu || 'unknown GPU').replace(/^ANGLE \(|\)$/g, '').slice(0, 60) + '). If it drops below 2 fps you\'ll be asked to lower it.' : 'Recommended for this computer: ' + { high: 'High', mid: 'Balanced', low: 'Performance', potato: 'Potato' }[QUALITY.rec] + '. If the game drops below 2 fps it will offer to lower the resolution.'; };
  document.querySelectorAll('.q').forEach(b => b.onclick = () => { document.querySelectorAll('.q').forEach(x => x.classList.remove('on')); b.classList.add('on'); qnote(); });
  qnote();
  if (QUALITY.tier === 'low') setQuality('low');
  try { if (!localStorage.getItem('cp_video') && QUALITY.tier === 'low') { Object.assign(VIDEO, { render: 4, sim: 3, entity: 75, carDetail: 60, crowd: .5, infected: 12, particles: 1 }); saveVideo(); } } catch (e) {} // an old GPU gets lighter defaults (all changeable in Video Settings)
  try { window.claude?.hot?.snapshot?.(() => ({ name: $('pname').value, dk: document.querySelector('.diff.on')?.dataset.d })); } catch (e) {}
  document.querySelectorAll('.diff').forEach(b => b.onclick = () => { document.querySelectorAll('.diff').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
  $('startbtn').onclick = startGame;
  $('pname').addEventListener('keydown', e => { if (e.key === 'Enter') startGame(); });
  $('bigmap').addEventListener('click', mapTeleport);
  setupOptions();
  $('resume').onclick = () => { lockPointer(); $('pause').hidden = true; G.paused = false; };
  const saveInfo = () => { const S = readSave(); $('saveinfo').textContent = S ? `Saved game: ${S.name}, ${money(S.money)}, ${new Date(S.at).toLocaleString()}` : 'No saved game yet.'; };
  $('savebtn').onclick = () => { saveGame(); saveInfo(); };
  $('loadbtn').onclick = () => { const S = readSave(); if (!S) { toast('No saved game.', 2); return; } try { sessionStorage.setItem('cp_load', '1'); sessionStorage.setItem('cp_menu', JSON.stringify({ name: S.name, dk: S.dk })); } catch (e) {} location.reload(); };
  try { if (sessionStorage.getItem('cp_load')) { sessionStorage.removeItem('cp_load'); setTimeout(() => $('contbtn').click(), 400); } } catch (e) {}
  { const S = readSave(); if (S) { $('contbtn').hidden = false; $('contbtn').textContent = `Continue saved game — ${S.name}, ${money(S.money)}`; } }
  $('contbtn').onclick = () => { const S = readSave(); if (!S) return; $('pname').value = S.name; document.querySelectorAll('.diff').forEach(b => b.classList.toggle('on', b.dataset.d === S.dk)); startGame(); applySave(S); };
  document.addEventListener('visibilitychange', () => {}); saveInfo();
  $('dopts').onclick = e => { const b = e.target.closest('button'); if (b) dlgPick(+b.dataset.i); };
  $('armory').onclick = e => { if (e.target.id === 'aclose') { closeUI(); return; } armoryClick(e); };
  $('feeds').onclick = e => { const b = e.target.closest('.feed'); if (b) cctvPick(+b.dataset.f); };
  $('cctvclose').onclick = closeUI; $('mapov').onclick = closeUI;
  $('c').addEventListener('mousedown', e => {
    if (!G || G.ended) return; AU.init();
    if (!INPUT.locked && !G.ui) { const wasPaused = G.paused; lockPointer(); if (G.paused) { G.paused = false; $('pause').hidden = true; } if (wasPaused) return; } /* the click that resumes the game doesn't also fire your gun */
    if (e.button === 0) { INPUT.down = true; INPUT.clicked = true; } if (e.button === 2) INPUT.rdown = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) INPUT.down = false; if (e.button === 2) INPUT.rdown = false; });
  addEventListener('contextmenu', e => { if (G) e.preventDefault(); });
  $('loading').hidden = true; $('startbtn').disabled = false;
}
function boot() {
  try {
    /* old Intel GPUs reset the driver when skinning reads a float bone texture, so they get bone uniforms instead. This has to be
       decided BEFORE three.js reads the GPU's capabilities: its shader generator captures them once, and flipping the flag later
       made every animated character compile for a bone texture that never got bound (invisible people, shadows only). */
    let ctx = null; const cv = $('c'), lowGpu = (() => { try { const t = document.createElement('canvas').getContext('webgl'), e = t && t.getExtension('WEBGL_debug_renderer_info'); const r = t ? String(e ? t.getParameter(e.UNMASKED_RENDERER_WEBGL) : t.getParameter(t.RENDERER)) : ''; const lose = t && t.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); return /HD Graphics( [2-5]\d{3})?(?! [6-9]\d{2})|SNB|IVB|Sandy ?bridge|Ivy ?bridge|GMA|G41/i.test(r) || /[?&]novtf=1/.test(location.search); } catch (e) { return false; } })();
    if (lowGpu) { ctx = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', alpha: false, depth: true, stencil: true, preserveDrawingBuffer: false }) || cv.getContext('webgl', { antialias: true }); if (ctx) { const gp = ctx.getParameter.bind(ctx); ctx.getParameter = p => p === ctx.MAX_VERTEX_TEXTURE_IMAGE_UNITS ? 0 : gp(p); } }
    renderer = new THREE.WebGLRenderer(Object.assign({ canvas: cv, antialias: true, powerPreference: 'high-performance' }, ctx ? { context: ctx } : {}));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputEncoding = THREE.sRGBEncoding; if (typeof watchContext === 'function') watchContext();
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; renderer.physicallyCorrectLights = false;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .05, 1000); camera.rotation.order = 'YXZ';
    const L = $('loading');
    loadAssets((got, tot, n) => { L.textContent = `Loading realistic models & textures… ${(got / 1048576).toFixed(1)} of ${(tot / 1048576).toFixed(1)} MB`; })
      .catch(e => { console.warn(e); return false; })
      .then(ok => { try {
        if (!ok) console.warn('Assets unavailable — using built-in models');
        L.textContent = 'Building the institute and the city…';
        setTimeout(() => { try {
          buildWorld(); applyRealism(); initFX(); buildViewModel(); spawnCrew(); for (const c of CREW_DEF) NPC[c.key].def = c; spawnAnnexCrew(); spawnPlayerCar(); defineUnits(); buildWorldLOD(); applyVideo(); initSky();
          resize(); addEventListener('resize', resize);
          setupMenu(); requestAnimationFrame(loop);
        } catch (err) { L.textContent = 'Could not start the game: ' + err.message; console.error(err); } }, 30);
      } catch (err) { L.textContent = 'Could not start the game: ' + err.message; console.error(err); } });
  } catch (err) { $('loading').textContent = 'Could not start the game: ' + err.message; console.error(err); }
}
