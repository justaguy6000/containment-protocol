'use strict';
// ======================================================================
//  Phase 2: 6-slot inventory with weight, equipment slots (primary,
//  sidearm, vest, helmet, outfit, mask), world pickups, the office
//  wardrobe, disguises, talking to anyone, radio reports of the SUV.
// ======================================================================
const OUTFITS = {
  uniform: { name: 'Security uniform', sleeve: 0x1f2a44, wt: 1.2 },
  civ: { name: 'Jeans & bomber jacket', sleeve: 0x5a4632, wt: 1.3, price: 120 },
  hoodie: { name: 'Grey hoodie & cargo pants', sleeve: 0x55585e, wt: 1.1, price: 90 },
  suit: { name: 'Dark suit', sleeve: 0x22252b, wt: 1.4, price: 340 },
  hazmat: { name: 'Hazmat suit', sleeve: 0xc8b22e, wt: 2.2 },
};
const LOOT_ITEMS = { phone: ['Smartphone', 120, .2], laptop: ['Laptop', 260, 1.6], watch: ['Watch', 90, .1], cash: ['Cash bundle', 0, .05], jewelry: ['Jewellery', 180, .1] };
const INV = {
  slots: [null, null, null, null, null, null],
  free() { return this.slots.indexOf(null); },
  add(it) { const i = this.free(); if (i < 0) { toast('Your inventory is full (6 slots). Drop something first.', 2.5); return false; } this.slots[i] = it; return true; },
  weight() { return this.slots.reduce((s, it) => s + (it ? itemWt(it) : 0), 0) + (P.mask ? .15 : 0); },
  save() { return { slots: this.slots, outfit: P.outfit, mask: P.mask }; },
  load(o) { this.slots = (o.slots || []).concat([null, null, null, null, null, null]).slice(0, 6); P.outfit = o.outfit || 'uniform'; P.mask = !!o.mask; refreshLook(); },
};
function itemName(it) {
  if (!it) return '';
  if (it.t === 'gun') return WMAP[it.id].name; if (it.t === 'armor') return AMAP[it.id].name; if (it.t === 'helmet') return HMAP[it.id].name;
  if (it.t === 'outfit') return OUTFITS[it.id].name; if (it.t === 'mask') return 'Balaclava face mask'; if (it.t === 'ifak') return 'IFAK trauma kit';
  if (it.t === 'loot') return it.name; if (it.t === 'food') return FOOD[it.id].name; if (it.t === 'tool') return TOOLS[it.id].name; return '?';
}
function itemWt(it) {
  if (it.t === 'gun') { const w = WMAP[it.id]; return w.wt + ((it.mags != null ? it.mags : 1) + 1) * w.mag * w.rw; }
  if (it.t === 'armor') return AMAP[it.id].wt; if (it.t === 'helmet') return HMAP[it.id].wt; if (it.t === 'outfit') return OUTFITS[it.id].wt;
  if (it.t === 'mask') return .15; if (it.t === 'ifak') return .45; if (it.t === 'loot') return it.wt || .2; if (it.t === 'food') return .3; if (it.t === 'tool') return TOOLS[it.id].wt; return .5;
}
// ---------- look / disguise ----------
const currentLook = () => (P.outfit || 'uniform') + (P.mask ? '+mask' : '');
function isDisguised() { return !!(WANTED.knownLook && WANTED.knownLook !== currentLook()); }
function refreshLook() {
  const m = $('maskov'); if (m) m.hidden = !P.mask;
  if (typeof setViewWeapon === 'function' && G) setViewWeapon(curId());
}
function changeLook(fn) {
  const seenNow = WANTED.stars ? huntersSeeRaw() : false;
  fn(); refreshLook(); AU.tone(220, .3, 'sine', .04);
  if (WANTED.stars) {
    if (seenNow) { WANTED.knownLook = currentLook(); toast('They watched you change. That disguise is blown.', 3); }
    else if (isDisguised()) toast('New look. Nobody saw you change — they won\'t recognise you unless they get right up close.', 4);
  }
}
// ---------- inventory panel ( I ) ----------
let invSel = null;
function openInv() { if (!G || G.ended) return; openUI('inv'); let el = $('inv'); if (!el) { el = document.createElement('div'); el.id = 'inv'; el.className = 'panel'; document.body.appendChild(el); el.addEventListener('click', invClick); } el.hidden = false; invSel = null; drawInv(); }
function drawInv() {
  const el = $('inv'); if (!el) return;
  const eq = [['prim', 'Primary', G.prim ? WMAP[G.prim].name : '—'], ['side', 'Sidearm', G.side ? WMAP[G.side].name : '—'], ['armor', 'Vest', G.armor !== 'none' ? AMAP[G.armor].name : '—'], ['helmet', 'Helmet', G.helmet !== 'none' ? HMAP[G.helmet].name : '—'], ['outfit', 'Outfit', OUTFITS[P.outfit || 'uniform'].name], ['mask', 'Mask', P.mask ? 'Balaclava (on)' : '—']];
  const sel = invSel;
  let acts = '';
  if (sel && sel[0] === 's') { const it = INV.slots[+sel.slice(1)]; if (it) { acts = [['use', it.t === 'gun' || it.t === 'armor' || it.t === 'helmet' ? 'Equip' : it.t === 'outfit' ? 'Change into it' : it.t === 'mask' ? 'Put it on' : it.t === 'ifak' ? 'Clip to belt (H to use)' : it.t === 'food' ? 'Eat / drink' : it.t === 'tool' ? (it.id === 'bandage' ? 'Use it' : it.id === 'flashlight' ? 'Switch on / off' : 'What is it for?') : ''], ['drop', 'Drop']].filter(a => a[1]).map(a => `<button data-a="${a[0]}">${a[1]}</button>`).join(''); } }
  if (sel && sel[0] === 'e') { const k = sel.slice(1); const can = { prim: !!G.prim, side: !!G.side, armor: G.armor !== 'none', helmet: G.helmet !== 'none', outfit: false, mask: P.mask }[k]; if (can) acts = `<button data-a="unequip">Take off / put in a slot</button>`; }
  el.innerHTML = `<h2>Inventory <small>I or Esc to close</small></h2>
   <div class="ivw"><div><h3>Equipped</h3><button class="ivs eq" data-ph="1"><small>Phone (J)</small>Jobs, garage, ambulance, taxi</button>${eq.map(([k, l, n]) => `<button class="ivs eq ${sel === 'e' + k ? 'sel' : ''}" data-sel="e${k}"><small>${l}</small>${esc(n)}</button>`).join('')}</div>
   <div><h3>Carried — 6 slots</h3><div class="ivg">${INV.slots.map((it, i) => `<button class="ivs ${sel === 's' + i ? 'sel' : ''}" data-sel="s${i}">${it ? `${esc(itemName(it))}<small>${itemWt(it).toFixed(2)} kg${it.t === 'loot' && it.value ? ' · worth ~' + money(it.value) : ''}</small>` : '<em>empty</em>'}</button>`).join('')}</div>
   <div class="ivacts">${acts || '<small>Select an item.</small>'}</div></div></div>
   <p class="ivfoot">Total gear ${gearWeight().toFixed(1)} kg · move speed ${Math.round(mobility() * 100)}% · ${isDisguised() ? '<b>Disguised</b> — police will not recognise you from a distance' : WANTED.stars ? 'Police know what you look like' : 'Not wanted'}</p>`;
}
function invClick(e) {
  const b = e.target.closest('button'); if (!b) return; AU.click(); if (b.dataset.ph) { closeUI(); openPhone(); return; }
  if (b.dataset.sel) { invSel = invSel === b.dataset.sel ? null : b.dataset.sel; drawInv(); return; }
  const a = b.dataset.a; if (!a || !invSel) return;
  if (invSel[0] === 's') {
    const i = +invSel.slice(1), it = INV.slots[i]; if (!it) return;
    if (a === 'drop') { INV.slots[i] = null; spawnPickup(it, P.x - Math.sin(P.yaw) * .7, P.z - Math.cos(P.yaw) * .7, P.y || 0); invSel = null; }
    if (a === 'use') useItem(i, it);
  } else {
    const k = invSel.slice(1); if (a === 'unequip') unequipSlot(k);
  }
  drawInv();
}
function useItem(i, it) {
  if (it.t === 'gun') { const w = WMAP[it.id], slot = w.slot, cur = slot === 'prim' ? G.prim : G.side; INV.slots[i] = cur ? gunItem(cur) : null; G.owned.add(it.id); if (it.ammo) G.ammo[it.id] = it.ammo; else refill(it.id); G.mags[it.id] = it.mags != null ? it.mags : 1; if (slot === 'prim') { G.prim = it.id; G.cur = 'prim'; } else { G.side = it.id; G.cur = 'side'; } setViewWeapon(curId()); toast(`Equipped ${w.name}.`, 1.5); }
  if (it.t === 'armor') { INV.slots[i] = G.armor !== 'none' ? { t: 'armor', id: G.armor } : null; G.ownedArmor.add(it.id); G.armor = it.id; toast(`Wearing ${AMAP[it.id].name}.`, 1.5); }
  if (it.t === 'helmet') { INV.slots[i] = G.helmet !== 'none' ? { t: 'helmet', id: G.helmet } : null; G.ownedHelm.add(it.id); G.helmet = it.id; toast(`Wearing ${HMAP[it.id].name}.`, 1.5); }
  if (it.t === 'outfit') changeLook(() => { INV.slots[i] = { t: 'outfit', id: P.outfit || 'uniform' }; P.outfit = it.id; toast(`Changed into: ${OUTFITS[it.id].name}.`, 2); });
  if (it.t === 'mask') changeLook(() => { INV.slots[i] = null; P.mask = true; toast('Mask on.', 1.5); });
  if (it.t === 'ifak') { if (G.ifak >= 4) { toast('Your belt already holds 4 kits.', 2); return; } INV.slots[i] = null; G.ifak++; }
  if (it.t === 'tool') { if (it.id === 'bandage') { INV.slots[i] = null; P.hp = Math.min(100, P.hp + 12); if (P.wounds) { const w = Object.values(P.wounds).sort((a, b) => b.length - a.length)[0]; if (w) w.pop(); if (P.wounds.legL.length + P.wounds.legR.length < 5) P.legInjured = false; P.armWound = P.wounds.armL.length + P.wounds.armR.length; } /* dresses the worst spot */ toast('Bandaged up: +12 health.', 2); } else if (it.id === 'flashlight') toggleFlashlight(); else toast(TOOLS[it.id].note, 3); return; }
  if (it.t === 'food') { INV.slots[i] = null; const f = FOOD[it.id]; P.hp = Math.min(100, P.hp + f.hp); toast(`${f.name}: +${f.hp} health.`, 2); }
}
const gunItem = id => ({ t: 'gun', id, ammo: G.ammo[id] ? { mag: G.ammo[id].mag, res: G.ammo[id].res } : null, mags: G.mags[id] != null ? G.mags[id] : 1 });
function unequipSlot(k) {
  if (INV.free() < 0) { toast('No free slot — drop something first.', 2); return; }
  if (k === 'prim' && G.prim) { INV.add(gunItem(G.prim)); G.prim = null; if (G.cur === 'prim') G.cur = 'none'; setViewWeapon(curId()); }
  if (k === 'side' && G.side) { INV.add(gunItem(G.side)); G.side = null; if (G.cur === 'side') G.cur = 'none'; setViewWeapon(curId()); }
  if (k === 'armor' && G.armor !== 'none') { INV.add({ t: 'armor', id: G.armor }); G.armor = 'none'; }
  if (k === 'helmet' && G.helmet !== 'none') { INV.add({ t: 'helmet', id: G.helmet }); G.helmet = 'none'; }
  if (k === 'mask' && P.mask) changeLook(() => { INV.add({ t: 'mask' }); P.mask = false; });
  invSel = null;
}
// ---------- pickups lying in the world ----------
const PICKUPS = [];
function spawnPickup(it, x, z, y) {
  let mesh;
  if (it.t === 'gun') { mesh = gunModel(it.id).group; mesh.rotation.set(0, rand(0, TAU), Math.PI / 2); }
  else { const col = it.t === 'armor' || it.t === 'helmet' ? 0x2c3a2a : it.t === 'outfit' ? OUTFITS[it.id].sleeve : it.t === 'loot' ? 0x333333 : 0x7a1c18; mesh = new THREE.Mesh(new THREE.BoxGeometry(.35, .12, .28), lam(col)); }
  const fy = floorY(x, z, y || 0); mesh.position.set(x, fy + .06, z); scene.add(mesh);
  const p = { it, mesh, x, z, y: fy }; PICKUPS.push(p);
  if (PICKUPS.length > 40) { const o = PICKUPS.shift(); scene.remove(o.mesh); }
  return p;
}
function takePickup(p) { if (!INV.add(p.it)) return; scene.remove(p.mesh); PICKUPS.splice(PICKUPS.indexOf(p), 1); AU.click(); toast(`Picked up: ${itemName(p.it)} (${itemWt(p.it).toFixed(2)} kg)`, 2); }
// dead or disarmed gunmen and officers drop their weapons
function dropNpcGun(a) {
  if (a.droppedGun || !a.weapon) return; a.droppedGun = true;
  const id = { akm: 'akm', rifle: 'm4', pistol: 'g17' }[a.weapon] || 'g17', w = WMAP[id];
  spawnPickup({ t: 'gun', id, ammo: { mag: Math.floor(w.mag * rand(.2, 1)), res: w.mag }, mags: 1 }, a.x + rand(-.5, .5), a.z + rand(-.5, .5), a.y || 0);
}
// ---------- the office wardrobe ----------
function buildWardrobe() {
  const x = 20.45, z = 14.6;
  sbox(x, 0, z, .6, 2.1, 1.3, MAT.wood, true); sbox(x + .31, .1, z - .33, .02, 1.9, .62, MAT.desk, false); sbox(x + .31, .1, z + .33, .02, 1.9, .62, MAT.desk, false);
  for (const s of [-1, 1]) sbox(x + .33, 1.0, z + s * .06, .03, .25, .03, MAT.chrome, false);
  sign('STAFF WARDROBE', x + .32, 2.25, z, Math.PI / 2, 1.2, .18, '#13202b', '#f2c230');
  addInteract(x + .35, 1.2, z, 'Open the wardrobe', openWardrobe, { r: 2 });
}
function openWardrobe() {
  const opts = Object.entries(OUTFITS).filter(([k, o]) => o.price).map(([k, o]) => [`Buy: ${o.name} — ${money(o.price)}`, () => buyOutfit(k)]);
  opts.push(['Buy: balaclava face mask — $15', () => { if (G.money < 15) { toast('Not enough money.', 2); return; } if (INV.add({ t: 'mask' })) { G.money -= 15; AU.ok(); toast('Face mask added to your inventory.', 2); } openWardrobe(); }]);
  if (P.outfit !== 'uniform' && !INV.slots.some(it => it && it.t === 'outfit' && it.id === 'uniform')) opts.push(['Take a spare security uniform (free)', () => { if (INV.add({ t: 'outfit', id: 'uniform' })) toast('Spare uniform added.', 2); openWardrobe(); }]);
  opts.push(['Close.', closeUI]);
  dlg('Staff wardrobe', `Spare clothes for off-shift. Anything you buy goes into your inventory — change into it from there (I). You have ${money(G.money)}.`, opts);
}
function buyOutfit(k) { const o = OUTFITS[k]; if (G.money < o.price) { toast('Not enough money.', 2); openWardrobe(); return; } if (INV.add({ t: 'outfit', id: k })) { G.money -= o.price; G.spent += o.price; AU.ok(); toast(`${o.name} added to your inventory.`, 2); } openWardrobe(); }
// ---------- talking to anyone ----------
function canChat(a) {
  if (!a.alive || a.gone || a.fleeing || a.team === 'robber' || G.phase === 'assault') return false;
  if ((a.team === 'police' || a.team === 'guard') && a.role === 'hunt' && WANTED.hot) return false;
  return true;
}
function genericTalk(a) {
  G.talkTo = a; a.moveSpd = 0; a.path.length = 0; a.talkHold = 3; if (!(a.sitK > .5)) a.h = Math.atan2(P.x - a.x, P.z - a.z);
  const N = G.name, nm = a.role === 'ped' ? 'Passer-by' : a.name || 'Stranger', cop = a.team === 'police' || a.team === 'guard';
  const bye = ['Goodbye.', closeUI];
  if (a.downed) { dlg(nm, pick(['Please… help me…', 'I can\'t feel my leg… help…', 'Call an ambulance… please…']), [[`Apply first aid${G.ifak ? '' : ' (you have no IFAK)'}`, () => { if (!G.ifak) { toast('You need an IFAK on your belt.', 2); return; } G.ifak--; a.downed = false; a.hp = Math.max(a.hp, 50); a.bleeding = 0; a.legHits = 0; a.ncHits = 0; a.legHurt = true; dlg(nm, 'Thank you… thank you.', [bye]); }], bye]); return; }
  if (cop && WANTED.stars && !isDisguised()) { WANTED.lastSeen = G.time; WANTED.seen = true; if (!WANTED.hot) { WANTED.hot = true; WANTED.cold = false; goRogue('wanted'); } closeUI(); say(nm, `Wait — you're ${N}! Hands where I can see them!`, false, 3); return; }
  const small = a.role === 'ped' ? ['Lovely day for it.', 'Can\'t stop, I\'m late for a meeting.', 'Is it true there\'s a virus lab around here? Creepy.', 'You look like you need a coffee.'] : cop ? ['Stay sharp out there.', 'Quiet so far. I like quiet.', 'Keep your radio on.'] : ['Busy day.', 'Don\'t mind me.', 'Hi there.', 'Have you tried the waffles at the café?'];
  const hint = !G.suvSent ? ['I keep seeing a black SUV circling the block. Same plates every time.', 'Some guys in a black SUV were taking photos of the gate earlier.', 'Nothing unusual. Well, a black SUV parked across the street for a while.'] : ['After what happened today? I\'m staying indoors.', 'They say the gunmen got away in black SUVs.'];
  const opts = () => [['How\'s it going?', () => dlg(nm, pick(small), opts())], ['Seen anything unusual?', () => dlg(nm, pick(hint), opts())]].concat(cop && !WANTED.stars ? [['Anything I should know?', () => dlg(nm, G.suvSent ? 'Everyone\'s on edge. Watch your back.' : 'Dispatch flagged a black SUV in the area. If you see it, call it in.', opts())]] : []).concat([bye]);
  if (!cop && typeof talkLines === 'function') { const L = talkLines(a), o2 = () => [['How\'s it going?', () => dlg(nm, L.small(), o2())], ['Seen anything unusual?', () => dlg(nm, L.news(), o2())], ['What time is it?', () => dlg(nm, (L.time ? L.time() : todStr()) + (SKY.rain > .3 ? (L.reg === 'casual' ? ' Still raining, ugh.' : ' And still raining.') : ''), o2())]].concat((L.extra || []).map(([q, f]) => [q, () => dlg(nm, f(), o2())])).concat([[L.bye ? 'Bye.' : 'Goodbye.', () => { closeUI(); if (L.bye) say(nm, L.bye(), false, 2); }]]); dlg(nm, L.open, o2()); return; }
  dlg(nm, pick(a.role === 'ped' ? ['Hm? Yes?', 'Oh — hello.', 'Can I help you?'] : cop ? [`${N}.`, 'Officer.', 'What do you need?'] : ['Hi.', 'Yes?', 'Oh, hello.']), opts());
}
// ---------- radio: someone else spots the black SUV ----------
function suvRadio() {
  if (!G || G.phase !== 'shift' || G.suvSent) return;
  const nearFront = dist2(P.x, P.z, 0, 28) < 25;
  for (const [t, line] of [[G.raidAt - 60, 'Bishop to all posts: black SUV just rolled past the gate. Tinted windows, no front plate. Probably nothing.'], [G.raidAt - 25, 'Bishop again — that black SUV is circling back. Third time. Keep an eye on the lot.']]) {
    const k = 'suvr' + t; if (!G[k] && G.time >= t) { G[k] = true; if (!nearFront) say('Bishop', line, true, 6); }
  }
}
function suvArrivedRadio() { if (dist2(P.x, P.z, 0, 28) > 25 || !los(P.x, 1.6, P.z, 0, 1.5, 30)) say('Gate post', 'Black SUV stopping out front — doors are opening — masked men with rifles! They\'re coming for the entrance!', true, 6); }
