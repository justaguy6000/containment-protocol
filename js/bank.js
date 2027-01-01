'use strict';
// ======================================================================
//  First City Bank (Civic District, block 90,585): tellers behind a
//  glass counter, a manager in his office, a guard, and a round steel
//  vault at the back. Heist: hold up a teller (aim + E) to start it —
//  everyone hits the floor, the silent alarm goes in ~20 s. The vault
//  opens with the manager's keycard (rob him: aim + E) or a 60 s drill.
//  Inside: cash pallets and gold bars. Opening the vault = 5 stars.
// ======================================================================
const BANK = { s: null, heist: false, alarmT: null, door: null, open: 0, drill: null, cash: [], gold: [], taken: new Set(), opened: false, heistT: 0 };
SERVICE_LABEL.bank = 'First City Bank — teller';
SERVICES.bank = s => dlg('Teller', BANK.heist ? '"Please… please, just take it and go."' : '"Welcome to First City. Deposits, withdrawals, a new account?"', BANK.heist ? [['Leave.', closeUI]] :
  [['"Just looking around."', closeUI], ['"How safe is your vault?"', () => dlg('Teller', '"Three feet of steel and a time lock. Only the manager\'s card opens it after hours. Why do you ask?"', [['"No reason."', closeUI]])], ['Leave.', closeUI]]);
function bankLot(bx, bz, rec) {
  const x0 = bx - 30, z0 = bz - 33, x1 = bx + 30, z1 = bz - 4;
  landmarkMats(); const st = MAT.bankStone, gold = BANK.trim || (BANK.trim = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: .8, roughness: .35 }));
  const s = makeShop(null, x0, z0, x1, z1, 's', rec, { name: 'FIRST CITY BANK', svc: 'bank', noShelves: true, floor: (typeof IM !== 'undefined' && IM && IM.marble) || MAT.tile, upper: 5.4, upperMat: st, front: st, awning: st, noSign: true, windows: [-24, -17, -10, 10, 17, 24].map(x => ({ c: bx + x, w: 3.2, win: true, lo: .9, hi: 2.9 })) }); BANK.s = s; s.bank = true;
  building(bx - 33, bz - 2, bx + 33, bz + 33, rand(22, 34), MAT.f2 || MAT.f1);
  /* a proper bank front: pale stone, a row of tall columns under a triangular gable, the name in gold, and a clock */
  const pz = z0 - 2.1, top = H + 2.6; for (const x of [-13.5, -8.3, -3.6, 3.6, 8.3, 13.5]) { const X = bx + x; sbox(X, 0, pz, 1.5, .5, 1.5, st, false); sgeo(new THREE.CylinderGeometry(.5, .6, top - 1, 18), st, X, .5 + (top - 1) / 2, pz); sbox(X, top - .5, pz, 1.5, .5, 1.5, st, false); solid(X - .6, 0, pz - .6, X + .6, top, pz + .6); }
  sbox(bx, top, pz + .55, 30.5, 1.7, 2.9, st, false); sbox(bx, top + 1.7, pz + .5, 31.3, .22, 3.3, st, false);
  { const g = new THREE.Shape(); g.moveTo(-15.6, 0); g.lineTo(15.6, 0); g.lineTo(0, 4); g.lineTo(-15.6, 0); const G3 = new THREE.ExtrudeGeometry(g, { depth: 2.8, bevelEnabled: false }); sgeo(G3, st, bx, top + 1.92, pz - .8, 0, 0, 0); G3.dispose(); }
  for (const e of [-1, 1]) sgeo(new THREE.BoxGeometry(16.2, .16, .2), gold, bx + e * 7.8, top + 3.9, pz - .84, 0, 0, -e * Math.atan2(4, 15.6));
  sign('FIRST CITY BANK', bx, top + .85, pz - .92, Math.PI, 17, 1.25, '#0f2a4a', '#f0d68a'); sign('EST. 1904', bx, top + 2.55, pz - .84, Math.PI, 3, .5, '#d9d2c0', '#4a4030');
  for (const e of [-1, 1]) sign('BANK', bx + e * 21.5, H + 2.2, z0 - .24, Math.PI, 5, 1.3, '#0f2a4a', '#f0d68a');
  /* teller counter: polished stone, a glass screen, three windows */
  const tz = z0 + 12; sbox(bx - 6, 0, tz, 22, 1.08, .8, MAT.granite || MAT.dark, { cover: true }); sbox(bx - 6, 1.08, tz, 22, 1.2, .04, MAT.glass, { glass: true });
  for (let i = 0; i < 3; i++) { sign('TELLER ' + (i + 1), bx - 13 + i * 7, 2.55, tz - .03, Math.PI, 1.8, .3, '#0f2a4a', '#ffffff'); }
  s.clerkPos = [bx - 13, tz + 1.2]; s.tellers = [[bx - 6, tz + 1.2], [bx + 1, tz + 1.2]];
  /* the manager's office (left front) and the vault (right back) */
  for (const [a, b, c, d] of [[x0 + .3, z1 - 9, x0 + 9, z1 - 9]]) solid(a, 0, b - .1, c, 3.2, d + .1); sbox(x0 + 4.6, 0, z1 - 9, 8.6, 3.2, .15, MAT.wall2 || MAT.wall, false); sbox(x0 + 5, 0, z1 - 5, 2.2, .78, 1, MAT.desk || MAT.wood, { cover: true }); sign('MANAGER', x0 + 4.5, 2.6, z1 - 9.1, Math.PI, 1.6, .3, '#0f2a4a', '#fff');
  const vx0 = x1 - 16, vz0 = z1 - 10, vx1 = x1 - 1, vz1 = z1 - .5, vcx = (vx0 + vx1) / 2;
  for (const [a, b, c, d] of [[vx0, vz0, vx0 + .6, vz1], [vx1 - .6, vz0, vx1, vz1], [vx0, vz0, vcx - 1.4, vz0 + .6], [vcx + 1.4, vz0, vx1, vz0 + .6]]) { solid(a, 0, b, c, 3.4, d); sbox((a + c) / 2, 0, (b + d) / 2, c - a, 3.4, d - b, MAT.concrete, false); }
  sbox(vcx, 2.6, vz0 + .3, 2.8, .8, .6, MAT.concrete, false); /* lintel over the vault door */
  /* the door: a round steel slab on a hinge */
  const piv = new THREE.Group(); piv.position.set(vcx - 1.3, 0, vz0 + .05); scene.add(piv);
  const steel = BANK.steel || (BANK.steel = new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: .85, roughness: .32 }));
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .45, 40), steel); slab.rotation.x = Math.PI / 2; slab.position.set(1.3, 1.3, -.1); piv.add(slab);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .2, 16), steel); hub.rotation.x = Math.PI / 2; hub.position.set(1.3, 1.3, -.38); piv.add(hub);
  for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.1, .06, .06), steel); sp.position.set(1.3, 1.3, -.45); sp.rotation.z = k * Math.PI / 3; piv.add(sp); }
  solid(vcx - 1.4, 0, vz0, vcx + 1.4, 2.6, vz0 + .6); const doorCol = BOXES[BOXES.length - 1]; BANK.door = { piv, col: doorCol, x: vcx, z: vz0 - .8 }; BANK.open = BANK.opened ? 1 : 0; if (BANK.opened) { doorCol.off = true; piv.rotation.y = -1.75; } /* a rebuilt bank remembers its vault */
  /* inside: deposit boxes, cash pallets, gold */
  for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) sbox(vx1 - .7, .4 + r * .42, vz0 + 1.2 + c * .45, .1, .38, .41, MAT.chrome || MAT.steel, false);
  const cashMat = BANK.cashMat || (BANK.cashMat = new THREE.MeshStandardMaterial({ map: ctex(64, 64, (x, w, h) => { x.fillStyle = '#5d7a52'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c9b98a' : '#4b6642'; x.fillRect(0, i * 8 + 3, w, 2); } }), roughness: .8 }));
  const goldMat = BANK.goldMat || (BANK.goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a62a, metalness: .9, roughness: .25 }));
  BANK.cash = []; BANK.gold = [];
  for (let i = 0; i < 6; i++) { const cx = vx0 + 2 + (i % 3) * 2.6, cz = vz0 + 3 + Math.floor(i / 3) * 3.2; const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .7, .8), cashMat); m.position.set(cx, .35, cz); scene.add(m); solid(cx - .55, 0, cz - .4, cx + .55, .7, cz + .4, { cover: true });
    const it = { m, x: cx, z: cz, taken: BANK.taken.has('c' + i), key: 'c' + i }; m.visible = !it.taken; BANK.cash.push(it); addInteract(cx, .9, cz, '', () => bankTake(it), { r: 1.4, cond: () => BANK.open > .8 && !it.taken, dyn: () => 'Grab the cash' }); }
  for (let i = 0; i < 2; i++) { const gx = vx0 + 10.5, gz = vz0 + 3 + i * 3; const g = new THREE.Group(); for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.26, .08, .12), goldMat); b.position.set((k % 3 - 1) * .28, .04 + Math.floor(k / 3) * .085, (k % 2) * .13 - .06); g.add(b); } g.position.set(gx, .8, gz); scene.add(g); sbox(gx, 0, gz, .9, .8, .6, MAT.dark, { cover: true });
    const it = { m: g, x: gx, z: gz, taken: BANK.taken.has('g' + i), gold: true, key: 'g' + i }; g.visible = !it.taken; BANK.gold.push(it); addInteract(gx, 1.1, gz, '', () => bankTake(it), { r: 1.4, cond: () => BANK.open > .8 && !it.taken, dyn: () => 'Take the gold bars (heavy)' }); }
  addInteract(vcx, 1.3, vz0 - .7, '', bankDoorUse, { r: 2.2, cond: () => BANK.open < .05, dyn: () => BANK.drill ? 'Drilling…' : hasVaultCard() ? 'Swipe the manager\'s keycard' : 'Vault — drill it open (about a minute, loud)' });
  s.bankManagerPos = [x0 + 5, z1 - 6]; s.guardPos = [bx + 8, z0 + 4];
}
DISTRICT_SPECIALS.commerce['90,585'] = (bx, bz, rec) => bankLot(bx, bz, rec);
/* staff: extra tellers, the manager, a guard */
{ const _sp = shopSpawn; shopSpawn = function (s) { _sp(s); if (!s.bank || (typeof AFTER !== 'undefined' && AFTER.dead)) return;
  for (const [x, z] of s.tellers || []) { const t = spawnActor({ look: 'civilian', name: pick(CLERK_NAMES), title: 'Teller', team: 'civ', role: 'civ', x, z, h: Math.PI, hp: 60, pose: 'cross' }); t.home = [x, z, Math.PI]; t.clerk = true; t.shop = s; s.npcs.push(t); }
  const m = spawnActor({ look: 'manager', name: 'Mr. Hollis', title: 'Bank manager', team: 'civ', role: 'civ', x: s.bankManagerPos[0], z: s.bankManagerPos[1], h: 0, hp: 60, sit: true, pose: 'type' }); m.home = [m.x, m.z, 0]; m.bankManager = true; s.npcs.push(m);
  const g = spawnActor({ look: 'guard', name: 'Bank security', team: 'guard', role: 'idle', x: s.guardPos[0], z: s.guardPos[1], h: Math.PI, hp: 90, weapon: 'pistol', pose: 'cross' }); g.home = [g.x, g.z, Math.PI]; s.npcs.push(g); }; }
function hasVaultCard() { return typeof INV !== 'undefined' && INV.slots.some(it => it && it.vaultCard); }
/* the heist begins: a teller is held up */
function startBankHeist(s, teller) {
  if (BANK.heist) { voiceLine(teller, 'clerk', { force: true }); return; } if (BANK.opened && G.time - BANK.heistT < 900) { toast('The bank was cleaned out recently — the drawers are empty.', 3); return; } BANK.heist = true; BANK.heistT = G.time; BANK.alarmT = G.time + 20;
  toast('"EVERYBODY ON THE FLOOR!" — the bank is yours. Silent alarm in about 20 seconds.', 4); voiceLine(teller, 'clerk', { force: true });
  for (const a of ACTORS) if (a.alive && !a.gone && a.team === 'civ' && Math.hypot(a.x - teller.x, a.z - teller.z) < 40) { a.sit = false; a.scaredT = 60; a.scaredPose = Math.random() < .5 ? 'cower' : 'handsup'; a.path.length = 0; if (Math.random() < .3) scream(a, .7); }
  later(2, () => { if (!P.alive || G.arrest) return; const cash = Math.round(rand(800, 2400)); G.money += cash; toast(`The tellers empty their drawers: $${cash}.`, 3); AU.ok && AU.ok(); });
}
function bankTick(dt) {
  if (BANK.heist && !BANK.alarmT && !BANK.drill && G.time - BANK.heistT > 900) { BANK.heist = false; BANK.alarmed = false; if (BANK.opened) bankRestock(); } /* fifteen minutes on, the bank restocks */
  if (BANK.heist && BANK.alarmT && G.time > BANK.alarmT && !BANK.alarmed) { BANK.alarmT = null; BANK.alarmed = true; crime(Math.max(WANTED.stars, 4), 'robbing First City Bank'); say('Dispatch', 'All units: 211 in progress at First City Bank, Civic District. Armed suspect inside.', true, 5); }
  const D = BANK.door; if (!D || !D.piv.parent) return;
  if (BANK.drill) { const R = BANK.drill; if (Math.hypot(P.x - D.x, P.z - D.z) > 4 || !P.alive) { BANK.drill = null; $('prog').classList.remove('on'); toast('You left the drill.', 2); }
    else { R.t += dt; $('prog').classList.add('on'); $('progl').textContent = 'Drilling the vault door…'; $('progb').style.width = clamp(R.t / 60, 0, 1) * 100 + '%'; if (Math.random() < dt * 8) puff(D.x + rand(-.4, .4), 1.3, D.z + .5, 0xffd27a, 1, 2);
      if (Math.random() < dt * 4) AU.tone(rand(700, 1100), .08, 'sawtooth', .04); if (R.t > 8 && !BANK.heist) { BANK.heist = true; BANK.heistT = G.time; BANK.alarmT = G.time; } if (R.t >= 60) { BANK.drill = null; $('prog').classList.remove('on'); bankOpen(); } } }
  if (BANK.openT != null) { BANK.open = Math.min(1, BANK.open + dt / 3); D.piv.rotation.y = -BANK.open * 1.75; if (BANK.open >= 1) BANK.openT = null; }
}
function bankDoorUse() { if (BANK.open > .05 || BANK.drill) return; if (hasVaultCard()) { handAct && handAct('push'); AU.tone(1500, .1, 'square', .06); later(.4, bankOpen); return; } BANK.drill = { t: 0 }; toast('You set up the thermal drill. Stay close — about a minute.', 3); }
function bankOpen() { BANK.openT = 0; BANK.opened = true; if (typeof INV !== 'undefined') { const i = INV.slots.findIndex(x => x && x.vaultCard); if (i >= 0) INV.slots[i] = null; } /* the card is spent */ D_col_off(); AU.tone(90, 1.2, 'sawtooth', .2); sfx && sfx('metal_fall', BANK.door.x, BANK.door.z, 1, 60); crime(5, 'breaking into the First City Bank vault'); toast('The vault door swings open.', 3); }
function D_col_off() { if (BANK.door && BANK.door.col) BANK.door.col.off = true; }
function bankTake(it) {
  if (it.taken) return; if (it.gold) { if (!INV.add({ t: 'loot', name: 'Gold bars', value: 9000, wt: 12 })) { toast('Too heavy — make room first.', 2); return; } }
  else { const cash = Math.round(rand(4000, 7000)); G.money += cash; toast(`$${cash} in the bag.`, 2); handAct && handAct('reach'); }
  it.taken = true; BANK.taken.add(it.key); it.m.visible = false; AU.ok && AU.ok();
}

/* the vault shut and stocked again */
function bankRestock() { BANK.opened = false; BANK.taken.clear(); BANK.open = 0; BANK.openT = null; const D = BANK.door; if (D) { D.piv.rotation.y = 0; if (D.col) D.col.off = false; } for (const it of BANK.cash.concat(BANK.gold)) { it.taken = false; it.m.visible = true; } }
