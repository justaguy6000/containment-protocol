'use strict';
// ======================================================================
//  Interactive world: café purchases, computers, lockers, first aid,
//  fire extinguishers (carry + spray), fire alarm pull stations,
//  and the café staff.
// ======================================================================

// ---------- café ----------
const FOOD = {
  coffee: { name: 'coffee', price: 2, hp: 2, t: 2.2, msg: 'Hot coffee. Stamina recovers faster for a minute.', snd: 'sip', model: 'cup' },
  soda: { name: 'Fizz cola', price: 4, hp: 6, t: 1.8, msg: 'Ice-cold Fizz cola. +6 health.', snd: 'can', model: 'can' },
  waffles: { name: 'waffles', price: 5, hp: 10, t: 3.2, msg: 'Belgian waffles with syrup. +10 health.', snd: 'eat', model: 'plate' },
  bacon: { name: 'bacon & eggs', price: 6, hp: 14, t: 3.6, msg: 'Bacon, two eggs and toast. +14 health.', snd: 'eat', model: 'plate' },
  water: { name: 'water', price: 0, hp: 2, t: 1.4, msg: 'A paper cup of water. +2 health.', snd: 'sip', model: 'cup', cd: 8 },
};
function buyFood(k) {
  const f = FOOD[k]; if (P.eat) return;
  if (G.phase === 'assault' && k !== 'water') { toast('The café staff have fled. Nobody is serving.', 2.5); return; }
  if (f.cd && (G.foodCd || 0) > G.time) { toast('Give it a second.', 1.5); return; }
  if (G.money < f.price) { AU.no(); toast(`Not enough left on your allowance (${money(G.money)}).`, 2.5); return; }
  G.money -= f.price; G.foodCd = G.time + (f.cd || 0); G.meals = (G.meals || 0) + 1;
  if (f.price) { AU.tone(1320, .06, 'sine', .08); AU.tone(1760, .09, 'sine', .08, .07); }
  P.eat = { f, t: 0 }; showFood(f.model); if (k === 'soda') { AU.tone(3000, .05, 'sawtooth', .03, .1); }
  toast(`${f.price ? 'Bought ' + f.name + ' — ' + money(f.price) + '. ' : ''}${f.msg}`, 3);
}
let FOODVM = null;
function showFood(model) {
  if (!FOODVM) { FOODVM = new THREE.Group(); FOODVM.scale.setScalar(VMS); vmScene.add(FOODVM); }
  while (FOODVM.children.length) FOODVM.remove(FOODVM.children[0]);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); FOODVM.add(m); return m; };
  if (model === 'can') { const tex = TEX.soda; add(new THREE.CylinderGeometry(.033, .033, .12, 20), new THREE.MeshStandardMaterial({ map: tex, metalness: .5, roughness: .3 }), 0, 0, 0); add(new THREE.CylinderGeometry(.03, .033, .008, 20), MAT.chrome, 0, .064, 0); }
  else if (model === 'cup') { add(new THREE.CylinderGeometry(.04, .03, .1, 18), MAT.white, 0, 0, 0); add(new THREE.CylinderGeometry(.037, .037, .004, 18), new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: .2 }), 0, .045, 0); }
  else { add(new THREE.CylinderGeometry(.13, .1, .015, 24), MAT.white, 0, 0, 0); add(new THREE.BoxGeometry(.1, .02, .1), new THREE.MeshStandardMaterial({ color: 0xc9933f, roughness: .7 }), -.03, .015, 0); add(new THREE.SphereGeometry(.03, 12, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .4 }), .05, .01, .03); for (let i = 0; i < 2; i++) add(new THREE.BoxGeometry(.09, .006, .02), new THREE.MeshStandardMaterial({ color: 0x8b2a1c, roughness: .6 }), .04, .012, -.03 + i * .025); }
  FOODVM.visible = true; VM.visible = false;
}
function updateEat(dt) {
  if (!P.eat) return; const e = P.eat; e.t += dt; const k = e.t / e.f.t;
  const lift = Math.sin(Math.min(1, k) * Math.PI);
  FOODVM.position.set(.05 - lift * .05, -.2 + lift * .1, -.38 + lift * .1); FOODVM.rotation.set(e.f.model === 'plate' ? .5 * lift : lift * 1.1, 0, 0);
  if (e.f.snd === 'eat' && Math.floor(e.t * 3) !== Math.floor((e.t - dt) * 3)) AU.tone(rand(180, 260), .05, 'triangle', .05);
  if (e.f.snd !== 'eat' && Math.floor(e.t * 2) !== Math.floor((e.t - dt) * 2)) AU.tone(rand(300, 360), .08, 'sine', .04);
  if (k >= 1) {
    P.hp = Math.min(100, P.hp + e.f.hp); if (e.f.name === 'coffee') P.coffeeT = 60;
    P.eat = null; FOODVM.visible = false; VM.visible = true;
  }
}

// ---------- computers (emails / lore) ----------
const PCMAIL = {
  lab: [['From: Director Voss', 'Subject: K-7 audit', 'The vault inventory audit is Friday. Nothing leaves the BSL-4 without two signatures and a security escort.'], ['From: IT', 'Subject: Phishing test', 'If you clicked the "free waffles" link, you failed the phishing test. The waffles are real, though. Helix Café, off the main corridor.'], ['From: Café — Helix', 'Subject: Waffle Wednesday', 'Waffle Wednesday is now every day. You\'re welcome. The Fizz machine in the café has been restocked.']],
};
function readComputer(k) {
  const mails = PCMAIL[k] || PCMAIL.lab; AU.click();
  const show = i => { const m = mails[i]; dlg(m[0], `${m[1]}\n\n${m[2]}`, mails.map((mm, j) => [j === i ? '› ' + mm[1] : mm[1], () => show(j)]).concat([['Log off.', closeUI]])); };
  show(0);
}

// ---------- lockers, first aid, water cooler ----------
const LOOT = [['ifak', 'A sealed trauma kit (IFAK). +1 IFAK.'], ['cash', null], ['bar', 'A protein bar. +5 health.'], ['empty', 'Gym clothes and a very old banana.'], ['ammo', 'A spare magazine for your sidearm.'], ['empty', 'Empty. Someone left a note: "Ramirez owes me $20."'], ['cash', null], ['bar', 'A granola bar. +5 health.']];
function setupInteractables() {
  // locker room (second floor)
  for (let i = 0; i < 8; i++) for (const [x, nx] of [[-19.6, 1], [-10.45, -1]]) {
    const it = addInteract(x + nx * .3, FLOOR2 + 1.2, 15.4 + i, 'Open locker', null, { r: 1.8 });
    const loot = LOOT[(i * 3 + (nx > 0 ? 1 : 5)) % LOOT.length];
    it.act = () => {
      if (it.done) return; it.done = true; it.label = 'Locker (empty)'; AU.tone(520, .05, 'square', .05); AU.tone(300, .08, 'square', .05, .05);
      if (loot[0] === 'ifak') { G.ifak++; toast(loot[1], 3); } else if (loot[0] === 'cash') { const c = 5 * Math.floor(rand(2, 9)); G.money += c; toast(`Found ${money(c)} in a jacket pocket. Added to your allowance.`, 3); }
      else if (loot[0] === 'bar') { P.hp = Math.min(100, P.hp + 5); toast(loot[1], 2.5); } else if (loot[0] === 'ammo') { const A = G.ammo[G.side]; if (A) { A.res += WMAP[G.side].mag; toast(loot[1], 2.5); } else toast('Magazines for a gun you don\'t carry.', 2.5); }
      else toast(loot[1], 3);
    };
  }
  // first-aid station: the lobby AED cabinet
  for (const [x, y, z] of [[-9.76, 1.2, 14.15]]) {
    if (z < -50) { sbox(x + (x < 0 ? .05 : -.05), y - .45, z, .1, .6, .5, MAT.white, false); sign('FIRST AID', x + (x < 0 ? .11 : -.11), y + .3, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, .5, .14, '#12a350', '#fff'); }
    const it = addInteract(x, y, z, 'First aid station — patch yourself up', null, { r: 2 });
    it.act = () => { if ((it.cd || 0) > G.time) { toast('Already used — it needs restocking.', 2); return; } if (P.hp >= 100 && !P.legInjured) { toast('You\'re not hurt.', 1.5); return; } it.cd = G.time + 150; P.healT = 1.8; if (P.legInjured) { P.legInjured = false; P.wounds && (P.wounds.legL = [], P.wounds.legR = []); toast('Splint and pressure dressing on the leg. You can run again.', 3); } else toast('Gauze, tape and painkillers. +25 health.', 2.5); AU.ok(); };
  }
  addInteract(-10.45, 1.1, 13.2, 'Water cooler — have a drink', () => buyFood('water'), { r: 1.8 });
  // lab computers
  for (const [x, y, z] of [[12.8, 1.05, 16.8], [16.9, 1.05, 20.85], [-26, 1.05, -.75], [-18, 1.05, -3.35]]) addInteract(x, y, z, 'Use computer', () => readComputer('lab'), { r: 1.8 });
  // interactions + fire alarm pull stations for every extinguisher
  for (const e of EXTS) {
    e.it = addInteract(e.x, e.y + 1.0, e.z, 'Take the fire extinguisher', () => takeExt(e), { r: 1.8, cond: () => !e.taken && !P.carry });
    const px = e.x + Math.cos(e.ry) * .55, pz = e.z - Math.sin(e.ry) * .55;
    const wx = px - Math.sin(e.ry) * (e.floor ? .2 : .1), wz = pz - Math.cos(e.ry) * (e.floor ? .2 : .1);
    if (!placeProp('pullstation', wx + Math.sin(e.ry) * .02, e.y + 1.25, wz + Math.cos(e.ry) * .02, e.ry)) {     sgeo(new THREE.BoxGeometry(.13, .18, .05), MAT.red, px + Math.sin(e.ry) * .03, e.y + 1.32, pz + Math.cos(e.ry) * .03, 0, e.ry); sgeo(new THREE.BoxGeometry(.09, .03, .03), MAT.white, px + Math.sin(e.ry) * .06, e.y + 1.34, pz + Math.cos(e.ry) * .06, 0, e.ry); }
    const strobe = new THREE.Mesh(new THREE.BoxGeometry(.1, .06, .04), new THREE.MeshBasicMaterial({ color: 0x404040, toneMapped: false })); strobe.position.set(wx + Math.sin(e.ry) * .03, e.y + 2.3, wz + Math.cos(e.ry) * .03); strobe.rotation.y = e.ry; scene.add(strobe); ALARMS.strobes.push(strobe);
    addInteract(px, e.y + 1.32, pz, 'Pull the fire alarm', pullAlarm, { r: 1.6, cond: () => !ALARMS.on });
  }
}

// ---------- fire extinguishers ----------
const EXTS = [];
function addExt(x, y, z, ry) {
  const model = propClone('ext');
  if (model) { const ox = Math.sin(ry) * .2, oz = Math.cos(ry) * .2; model.position.set(x + ox, y, z + oz); model.rotation.y = ry; scene.add(model);
    const t = signTex('FIRE EXTINGUISHER', '#c4221c', '#ffffff', 256, 96); const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .13), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x + Math.sin(ry) * .05, y + 1.4, z + Math.cos(ry) * .05); m.rotation.y = ry; scene.add(m);
    const e = { x: x + ox, y, z: z + oz, ry, g: model, taken: false, floor: true }; EXTS.push(e); return e; }
  const g = new THREE.Group(); const ox = Math.sin(ry) * .1, oz = Math.cos(ry) * .1;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .46, 14), MAT.fire); body.position.set(0, .92, 0); g.add(body);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 6, 0, TAU, 0, Math.PI / 2), MAT.fire); top.position.y = 1.15; g.add(top);
  const valve = new THREE.Mesh(new THREE.BoxGeometry(.05, .08, .05), MAT.black); valve.position.y = 1.24; g.add(valve);
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .35, 6), MAT.black); hose.position.set(.06, 1.05, 0); hose.rotation.x = .15; g.add(hose);
  g.position.set(x + ox, y, z + oz); g.rotation.y = ry; scene.add(g);
  sbox(x + ox * .5, y + .68, z + oz * .5, .2, .04, .2, MAT.dsteel, false, 1, ry);
  const t = signTex('FIRE EXTINGUISHER', '#c4221c', '#ffffff', 256, 96); const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .13), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x + Math.sin(ry) * .012, y + 1.62, z + Math.cos(ry) * .012); m.rotation.y = ry; scene.add(m);
  const e = { x: x + ox, y, z: z + oz, ry, g, taken: false }; EXTS.push(e);
  return e;
}
let EXTVM = null;
function takeExt(e) {
  if (e.taken || P.carry) return; e.taken = true; e.g.visible = false; AU.tone(400, .06, 'square', .05);
  switchWeapon('none'); P.carry = { kind: 'ext', ext: e, charge: 14 };
  if (!EXTVM) {
    EXTVM = new THREE.Group(); EXTVM.scale.setScalar(VMS); vmScene.add(EXTVM);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .46, 16), MAT.fire); b.rotation.x = -.25; EXTVM.add(b);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.018, .03, .16, 10), MAT.black); h.position.set(.02, .2, -.18); h.rotation.x = -1.35; EXTVM.add(h);
    EXTVM.position.set(.14, -.3, -.45);
  }
  EXTVM.visible = true; VM.visible = false;
  toast('Fire extinguisher: hold left click to spray (blinds attackers). Press E to put it down.', 4);
}
function dropExt() {
  const c = P.carry; if (!c) return; P.carry = null; EXTVM.visible = false; VM.visible = true;
  const e = c.ext; e.taken = false; e.x = P.x - Math.sin(P.yaw) * .6; e.z = P.z - Math.cos(P.yaw) * .6; e.y = floorY(e.x, e.z, P.y); e.g.position.set(e.x, e.floor ? e.y : e.y - .68, e.z); e.g.visible = true;
  if (e.it) { e.it.x = e.x; e.it.z = e.z; e.it.y = e.y + .4; } else e.it = addInteract(e.x, e.y + .4, e.z, 'Take the fire extinguisher', () => takeExt(e), { r: 1.8, cond: () => !e.taken && !P.carry });
  AU.tone(300, .06, 'square', .05);
}
// anyone caught in the cloud is blinded: they stop, double over and cough, and can't shoot
function sprayReact(a) {
  if (a.team === 'robber') { toast(`${a.name || 'Gunman'} is blinded and choking!`, 1.4); return; }
  if ((G.sprayLineT || 0) > G.time) return; G.sprayLineT = G.time + 2.5;
  const N = G.name, guard = a.team === 'guard' || a.team === 'police';
  say(a.role === 'ped' ? 'Pedestrian' : shortName(a), pick(guard ? [`Agh! ${N}, knock it off!`, 'My eyes! What the hell?!', `${N}! That's not funny!`] : ['Hey! What is wrong with you?!', '*cough* *cough* Stop it!', 'My eyes! Are you crazy?!']), false, 2.5);
  if (G.phase === 'shift' && a.team !== 'civ') { G.sprayedStaff = (G.sprayedStaff || 0) + 1; if (G.sprayedStaff === 3) setTimeout(() => say('Whitfield', `${N}, stop spraying your coworkers with the extinguisher. That's going in your file.`, true, 5), 1500); }
  if (a.team === 'civ' && a.role !== 'ped') a.scaredT = 6;
}
function blindedTick(a, dt) {
  a.moveSpd = 0; a.aiming = false; a.path.length = 0; a.pose = null;
  if (!(a.sitK > .5)) a.crouch = Math.min(.55, (a.crouch || 0) + dt * 3);
  a.lookAt = [a.x + Math.sin(a.h) * .6, a.z + Math.cos(a.h) * .6, (a.y || 0) + .2];
  a.fireCd = Math.max(a.fireCd || 0, .8);
  if (a.role === 'ped') a.panic = Math.max(a.panic || 0, 6);
}
const SPRAY = { parts: [], i: 0, mat: null };
function initSpray() {
  const t = ctex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(240,242,245,.45)'); g.addColorStop(1, 'rgba(240,242,245,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  SPRAY.mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: .8 });
  for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(SPRAY.mat.clone()); s.visible = false; scene.add(s); SPRAY.parts.push({ s, t: 0, vx: 0, vy: 0, vz: 0 }); }
}
function updateCarry(dt) {
  for (const p of SPRAY.parts) if (p.s.visible) {
    p.t += dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.vx *= .94; p.vy = p.vy * .94 - .05 * dt; p.vz *= .94;
    const sc = .25 + p.t * 1.6; p.s.scale.set(sc, sc, 1); p.s.material.opacity = Math.max(0, .75 - p.t * .32); if (p.t > 2.4) p.s.visible = false;
  }
  const c = P.carry; if (!c) return;
  if (G.cur !== 'none') { dropExt(); return; }
  EXTVM.position.y = -.3 + Math.sin(G.time * 6) * (P.moving ? .006 : .002);
  if (INPUT.down && !G.ui && c.charge > 0) {
    c.charge -= dt; c.emit = (c.emit || 0) + dt;
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); const o = camera.position;
    while (c.emit > .025) { c.emit -= .025; const p = SPRAY.parts[SPRAY.i++ % SPRAY.parts.length]; p.t = 0; p.s.visible = true; p.s.position.set(o.x + dir.x * .5, o.y - .18 + dir.y * .5, o.z + dir.z * .5); const sp = rand(5, 8); p.vx = (dir.x + rand(-.12, .12)) * sp; p.vy = (dir.y + rand(-.08, .12)) * sp; p.vz = (dir.z + rand(-.12, .12)) * sp; }
    if (Math.random() < dt * 20) AU.tone(rand(5000, 8000), .04, 'sawtooth', .015);
    for (const a of ACTORS) {
      if (!a.alive || a.gone) continue; const dx = a.x - o.x, dz = a.z - o.z, dy = (a.y || 0) + 1.5 - o.y, L = Math.hypot(dx, dy, dz); if (L > 6 || L < .1) continue;
      if ((dx * dir.x + dy * dir.y + dz * dir.z) / L < .82 || !los(o.x, o.y, o.z, a.x, (a.y || 0) + 1.4, a.z)) continue;
      if (!a.blindT || a.blindT < .5) sprayReact(a);
      a.blindT = 3.5; a.coverT = 0; a.sprayedT = G.time;
    }
    if (c.charge <= 0) toast('The extinguisher is empty.', 2);
  }
  for (const a of ACTORS) if (a.blindT > 0) { a.blindT -= dt; if (a.alive && Math.random() < dt * 1.4) AU.tone(rand(140, 200), .12, 'sawtooth', .025); }
}

// ---------- fire alarm ----------
const ALARMS = { on: false, t: 0, strobes: [], pulls: 0 };
function pullAlarm() {
  if (ALARMS.on) return; ALARMS.on = true; ALARMS.t = 0; ALARMS.pulls++; AU.tone(900, .1, 'square', .08);
  toast('You pulled the fire alarm. The building is evacuating.', 3.5);
  for (const a of ACTORS) if (a.alive && !a.gone && a.team === 'civ' && a.role !== 'ped') { a.fleeing = true; a.mustered = false; a.path.length = 0; a.sit = false; }
  const shift = G.phase === 'shift';
  setTimeout(() => {
    if (!G || G.ended) return;
    if (shift && ALARMS.pulls >= 2 && P.alive) { say('Whitfield', `${G.name}, that is the SECOND false alarm today and the cameras show it was you. You are fired.`, true, 6); endGame('lose', { mode: 'fired', reason: 'You pulled the fire alarm twice with no fire. The whole institute evacuated for nothing.' }, 6); }
    else if (shift) say('Whitfield', `Fire alarm? There's no fire. ${G.name}, if I find out that was you, you're done.`, true, 5);
    else say('Dispatch', 'Fire alarm activation at the Helix Institute. Evacuating civilians to the muster point.', true, 4);
  }, 3500);
}
function updateAlarm(dt) {
  if (!ALARMS.on) return; ALARMS.t += dt;
  const ph = (ALARMS.t % 1.2); if (ph < dt) { AU.tone(700, .45, 'square', .05); AU.tone(950, .45, 'square', .05, .5); }
  const on = (ALARMS.t * 1.4 % 1) < .12; for (const s of ALARMS.strobes) s.material.color.setHex(on ? 0xffffff : 0x404040);
  if (ALARMS.t > 75) { ALARMS.on = false; for (const s of ALARMS.strobes) s.material.color.setHex(0x404040); if (G.phase === 'shift') { toast('All clear — staff are heading back inside.', 3); for (const a of ACTORS) if (a.fleeing && a.home && a.team === 'civ' && a.role !== 'ped') { a.fleeing = false; a.mustered = false; a.path.length = 0; a.sit = !!a.def?.sit; } } }
}

// ---------- café staff and visitors ----------
const ANNEX_CREW = [
  { key: 'cook', name: 'Marisol Vega', title: 'Cook, Helix Café', look: 'civilian', x: -16.6, z: 23.3, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Chef_Female_01', fem: true } },
  { key: 'barista', name: 'Theo Lindqvist', title: 'Barista', look: 'civilian', x: -12.7, z: 23.3, h: Math.PI, kind: 'sci', pose: 'cross', app: { avatar: 'Male_Adult_05', fem: false } },
  { key: 'diner1', name: 'Dr. Anika Rao', title: 'Epidemiologist (on lunch)', look: 'sci', x: -17.6, z: 16.55, h: Math.PI, kind: 'sci', sit: true, app: { avatar: 'Medical_Female_03', fem: true } },
  { key: 'diner2', name: 'Ken Okoro', title: 'Lab technician (on lunch)', look: 'sci', x: -11.65, z: 15.6, h: -Math.PI / 2, kind: 'sci', sit: true, app: { avatar: 'Medical_Male_01', fem: false } },
  { key: 'diner3', name: 'Sarah Whitlock', title: 'Accounts', look: 'reception', x: -11.9, z: 18.55, h: 0, kind: 'sci', sit: true, app: { avatar: 'Business_Female_01', fem: true } },
  { key: 'hvac1', name: 'Gus Mercer', title: 'HVAC contractor', look: 'civilian', x: -9.6, z: 2, h: Math.PI / 2, kind: 'sci', pose: 'work', app: { avatar: 'Construction_Male_01', fem: false } },
  { key: 'hvac2', name: 'Dmitri Sokol', title: 'HVAC contractor', look: 'civilian', x: 24, z: 13.3, y: FLOOR2, h: Math.PI, kind: 'sci', pose: 'work', app: { avatar: 'Construction_Male_02', fem: false } },
];
const ANNEX_TALK = {
  cook: [['What\'s good today?', ['Waffles. Always the waffles. The bacon\'s also criminal.', 'Bacon and eggs, six bucks, and I\'ll put an extra egg on it if you don\'t tell Whitfield.']], ['Busy day?', ['Lunch rush is the SWAT team. They eat like twelve people.', 'Quiet. Okafor has been nursing the same coffee for an hour.']]],
  barista: [['Coffee any good?', ['It\'s two dollars and it\'s hot. Pick one.', 'Best coffee on campus. Low bar, I know.']], ['Anything weird today?', ['Somebody asked if the soda machine takes Bitcoin.', 'A guy in a black SUV was parked on the side street for an hour. Bought nothing.']]],
  diner1: [['How\'s the food?', ['Honestly? Better than the cafeteria at the CDC.', 'Waffles are dangerous. I\'ve had three this week.']]],
  diner2: [['Long day?', ['Twelve hours in a positive-pressure suit. This sandwich is the best thing that\'s happened to me.']]],
  diner3: [['How\'s accounts?', ['The café makes money. The lab spends all of it. Every month.']]],
  hvac1: [['What are you working on?', ['Air handler on the roof keeps tripping. Third visit this month.', 'Just the ductwork. Your café smells amazing, by the way.']], ['Got a visitor badge?', ['Right here. Priya at reception signed us in this morning.']]],
  hvac2: [['Everything alright?', ['Fine, fine. Somebody asked me if I came in the black SUV out front. I drive a van.', 'Just replacing filters. You guys go through a lot of filters.']]],
};
function spawnAnnexCrew() {
  for (const c of ANNEX_CREW) {
    TALK[c.key] = { hi: 'Hi there.', t: ANNEX_TALK[c.key] || [] };
    const a = spawnActor(Object.assign({}, c, { team: 'civ', role: 'civ', hp: 60, maxHp: 100, speed: 3.4, sit: !!c.sit, greetCd: rand(0, 10), aimT: 0, scaredT: 0 }));
    a.home = [c.x, c.z, c.h]; a.goalY = c.y || 0; a.y = c.y || 0; a.def = c; NPC[c.key] = a; a.patrolI = 0; a.waitT = rand(1, 6);
  }
}
function initInteract() { initSpray(); setupInteractables(); buildWardrobe(); }
function updateWorld(dt) { if (Math.abs(P.z - 41) < 60) updateFlags(G.time); updateEat(dt); updateCarry(dt); updateAlarm(dt); if (P.coffeeT > 0) { P.coffeeT -= dt; P.stam = Math.min(100, P.stam + 12 * dt); } }
