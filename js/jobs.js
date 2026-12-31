'use strict';
// ======================================================================
//  Odd jobs (phone: J), the garage, car upgrades.
//  - Food delivery: a restaurant has an order waiting. Give the worker the customer's name, take the brown bag,
//    carry it to their apartment or hotel door. Pay on delivery, plus a tip if they feel like it (none if late).
//    Lose the bag or give up and you get nothing.
//  - Taxi: drive to a passenger, they get in, take them to their door. A tip if the ride was smooth.
//  - Cashier: a shift on a BEH checkout. Customers bring their shopping: scan each item (E), say the total.
//    Some customers are rude. Robberies happen (20%/min, 4 min apart); there's a shotgun under the counter.
//  - Garage: an empty lot downtown you can buy and build on. Park and keep a car there (it stays yours),
//    save your game, upgrade the car (armor, nitro, speed, bulletproof tyres). Continuing a save starts you there.
// ======================================================================
const JOB = { cur: null, earned: 0, done: 0 };
const GARAGE = { owned: false, car: null, x: 585, z: 855, price: 15000, meshes: [] };
const UPGRADES = [['armor', 'Armor plating', 4000, 'Dents less, and crashes hurt you half as much.'], ['nitro', 'Nitro', 3000, 'Hold X for a burst of speed (recharges).'], ['speed', 'Engine tune', 5000, '+18% top speed, quicker acceleration.'], ['tyres', 'Bulletproof tyres', 2500, 'Spike strips and bullets can\'t flatten them.']];
const CUSTOMERS = ['Maya Torres', 'Daniel Brooks', 'Priya Shah', 'Marcus Lee', 'Hannah Kim', 'Luis Romero', 'Olivia Chen', 'Jamal Wright', 'Sofia Rossi', 'Ethan Park', 'Grace Miller', 'Omar Haddad', 'Chloe Martin', 'Noah Fischer', 'Ava Nguyen'];
const nearestBuilt = (list, x, z, min, max) => list.filter(e => (!e.uid || DIST.built[e.uid]) && Math.hypot(e.x - x, e.z - z) > min && Math.hypot(e.x - x, e.z - z) < max).sort(() => Math.random() - .5)[0];
/* ---------------------------------------------------------------- the phone */
function jobsMenu() {
  if (!G || G.ui || G.ended) return; const C = JOB.cur;
  const opts = [];
  if (C) opts.push([`Cancel the current job (${C.label})`, () => { jobEnd(false, 'You cancelled the job.'); closeUI(); }]);
  else { opts.push(['Food delivery — pick up an order, take it to the customer', () => { closeUI(); startDelivery(); }]);
    opts.push(['Taxi fare — needs a car', () => { closeUI(); startTaxi(); }]);
    opts.push(['Cashier shift at BEH — scan, say the total (8 customers)', () => { closeUI(); startCashier(); }]); }
  opts.push(['Close', closeUI]);
  dlg('Odd jobs', C ? `Current job: ${C.label}. ${C.hint || ''}` : `Earned so far: ${money(JOB.earned)} from ${JOB.done} job${JOB.done === 1 ? '' : 's'}. Pick something:`, opts);
}
addEventListener('keydown', e => { if (e.code === 'KeyJ' && G && !G.ended && !G.ui && !G.paused && !(e.target && e.target.tagName === 'INPUT')) jobsMenu(); });
function jobEnd(ok, msg, pay) { const C = JOB.cur; if (!C) return; if (C.type === 'cashier') { if (C.cust) { const A = C.cust.a; C.cust = null; later(2, () => { if (!A.gone) removeActor(A); }); } if (C.rob) regrobFinish(C, null); regrobGunShow(C, false); } if (C.bagSlot != null && typeof INV !== 'undefined') { const i = INV.slots.findIndex(s => s && s.jobBag); if (i >= 0) INV.slots[i] = null; }
  if (C.npc && !C.npc.gone) later(6, () => { if (C.npc && !C.npc.gone && C.npc.alive) removeActor(C.npc); });
  JOB.cur = null; if (ok) { G.money += pay; JOB.earned += pay; JOB.done++; AU.tone(988, .08, 'sine', .08); later(.1, () => AU.tone(1318, .1, 'sine', .08)); } toast(msg, 4.5); setObj(''); }
{ const _om = objectiveMarks; objectiveMarks = function () { const m = _om(); const C = JOB.cur; if (C && C.mark) m.push(C.mark); if (!GARAGE.owned && Math.hypot(P.x - GARAGE.x, P.z - GARAGE.z) < 300) m.push([GARAGE.x, GARAGE.z - 30, 'Lot for sale']); else if (GARAGE.owned) m.push([GARAGE.x, GARAGE.z - 30, 'Garage']); return m; }; }

/* ---------------------------------------------------------------- food delivery */
function startDelivery() {
  const shops = SHOPLIST.filter(s => s.type === 'fastfood' && (!s.dist || DIST.built[s.dist])), [px, pz] = playerXZ();
  const shop = shops.sort((a, b) => Math.hypot(a.cx - px, a.cz - pz) - Math.hypot(b.cx - px, b.cz - pz))[0];
  if (!shop) { toast('No restaurant nearby has orders right now — try downtown or the Market District.', 3.5); return; }
  const door = nearestBuilt(ENTRANCES, shop.cx, shop.cz, 120, 650) || nearestBuilt(ENTRANCES, shop.cx, shop.cz, 40, 900);
  if (!door) { toast('No delivery address in range right now. Try again in a moment.', 3); return; }
  const name = pick(CUSTOMERS), dist = Math.hypot(door.x - shop.cx, door.z - shop.cz);
  JOB.cur = { type: 'delivery', label: `delivery for ${name}`, stage: 'pickup', shop, door, name, pay: Math.round(9 + dist * .025), t0: G.time, mark: [shop.cx, shop.z0 - 2, shop.name], hint: `Pick up at ${shop.name}.` };
  setObj(`Delivery: pick up the order for ${name} at ${shop.name}.`); say('Dispatch app', `New order. Pick up at ${shop.name}, for ${name}.`, true, 4);
}
{ const _sc = shopCounter; shopCounter = function (s) { const C = JOB.cur;
  if (C && C.type === 'delivery' && C.stage === 'pickup' && s === C.shop && !(G.cur !== 'none' && curW())) {
    const names = [C.name, ...CUSTOMERS.filter(n => n !== C.name).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
    dlg(s.clerk && s.clerk.name || 'Worker', 'Pickup? What name is the order under?', names.map(n => [`"${n}."`, () => { closeUI();
      if (n !== C.name) { say(s.clerk && s.clerk.name || 'Worker', 'Sorry, nothing under that name.', false, 2.5); return; }
      say(s.clerk && s.clerk.name || 'Worker', `${C.name}? Here you go. Still hot.`, false, 2.5); if (typeof handAct === 'function') handAct('reach');
      const bag = { t: 'loot', name: `Brown bag — ${C.name}'s order`, value: 0, wt: .6, jobBag: true }; C.bagSlot = INV.add(bag) ? 1 : null; C.bagInHand = true;
      C.stage = 'deliver'; C.mark = [C.door.x, C.door.z, C.name]; C.hint = `Deliver to ${C.door.name}.`; C.tDeliver = G.time; setObj(`Delivery: take ${C.name}'s order to ${C.door.name}.`); }]).concat([['Never mind.', closeUI]]));
    return; }
  return _sc(s); }; }
function deliveryTick() { const C = JOB.cur; if (!C || C.type !== 'delivery' || C.stage !== 'deliver') return;
  if (C.bagSlot != null && !INV.slots.some(s => s && s.jobBag)) { jobEnd(false, 'You lost the order. No delivery, no pay.'); return; }
  if (!P.inCar && Math.hypot(P.x - C.door.x, P.z - C.door.z) < 2.6) {
    const late = G.time - C.tDeliver > 360, tip = !late && Math.random() < .6 ? Math.round(rand(2, 15)) : 0, total = C.pay + tip;
    const a = spawnActor({ look: 'civilian', name: C.name, team: 'civ', role: 'idle', x: C.door.x, z: C.door.z, h: Math.atan2(P.x - C.door.x, P.z - C.door.z), app: {} }); a.home = null; C.npc = a;
    say(C.name, late ? 'Finally. It\'s cold, you know.' : pick(['Oh, perfect, thank you!', 'Great, thanks so much.', 'That smells amazing. Thanks!']), false, 3);
    if (typeof handAct === 'function') handAct('reach');
    jobEnd(true, `Delivered. ${money(C.pay)}${tip ? ` + ${money(tip)} tip` : late ? ' (late — no tip)' : ' (no tip this time)'}.`, total); } }

/* ---------------------------------------------------------------- taxi */
function startTaxi() {
  if (!P.inCar || !PCAR) { toast('You need to be in a car to take taxi fares.', 3); return; }
  const [px, pz] = playerXZ(), from = nearestBuilt(ENTRANCES, px, pz, 60, 260);
  if (!from) { toast('No fares around here. Try somewhere busier.', 3); return; }
  JOB.cur = { type: 'taxi', label: 'taxi fare', stage: 'pickup', from, mark: [from.x, from.z, 'Passenger'], hint: 'Pick up your passenger.', dmg0: 0, outT: 0 };
  setObj('Taxi: pick up the passenger (marked).'); say('Dispatch app', 'Fare waiting nearby. Pick them up.', true, 3);
}
function taxiTick(dt) { const C = JOB.cur; if (!C || C.type !== 'taxi') return;
  if (!P.inCar) { C.outT += dt; if (C.outT > 25) { jobEnd(false, C.stage === 'ride' ? 'Your passenger got out and walked. No fare.' : 'You left your car — fare cancelled.'); return; } } else C.outT = 0;
  const V = PCAR; if (!V) return;
  if (C.stage === 'pickup') {
    if (!C.npc && Math.hypot(V.x - C.from.x, V.z - C.from.z) < 70) { C.npc = spawnActor({ look: 'civilian', name: 'Passenger', team: 'civ', role: 'idle', x: C.from.x, z: C.from.z, h: 0, app: {} }); C.npc.home = null; C.npc.pose = 'talk'; }
    if (C.npc && Math.hypot(V.x - C.npc.x, V.z - C.npc.z) < 9 && Math.abs(V.v) < 1.5 && P.inCar) {
      const to = nearestBuilt(ENTRANCES, V.x, V.z, 280, 900) || nearestBuilt(ENTRANCES, V.x, V.z, 120, 1200); if (!to) return;
      C.npc.m.g.visible = false; C.npc.gone = true; removeActor(C.npc); C.npc = null; C.to = to; C.stage = 'ride'; C.dmg0 = V.dmg || 0; C.t0 = G.time; C.fare = Math.round(6 + Math.hypot(to.x - V.x, to.z - V.z) * .035);
      C.mark = [to.x, to.z, 'Drop-off']; C.hint = `Take them to ${to.name}.`; setObj(`Taxi: drive your passenger to ${to.name}.`);
      say('Passenger', pick([`Hi! ${to.short || 'This address'}, please.`, `Can you take me to ${to.short || 'this place'}? Thanks.`, `Hey. ${to.short || 'Here'}, and if you can hurry, that'd be great.`]), false, 3.5); } }
  else if (C.stage === 'ride' && Math.hypot(V.x - C.to.x, V.z - C.to.z) < 14 && Math.abs(V.v) < 1.5) {
    const rough = (V.dmg || 0) - C.dmg0 > 5, tip = !rough && Math.random() < .65 ? Math.round(rand(2, 12)) : 0;
    const c = Math.cos(V.h), s = Math.sin(V.h), a = spawnActor({ look: 'civilian', name: 'Passenger', team: 'civ', role: 'civ', x: V.x + c * 1.6, z: V.z - s * 1.6, h: V.h, app: {} }); C.npc = a; a.fleeing = false;
    say('Passenger', rough ? 'Jesus. Remind me never to call you again.' : pick(['Thanks, have a good one.', 'Perfect, thank you.', 'Appreciate it!']), false, 3);
    jobEnd(true, `Fare paid: ${money(C.fare)}${tip ? ` + ${money(tip)} tip` : rough ? ' (rough ride — no tip)' : ''}.`, C.fare + tip); } }

/* ---------------------------------------------------------------- cashier at BEH */
function startCashier() {
  const s = typeof BEH !== 'undefined' && BEH.shops[0]; if (!s) { toast('BEH (Market District) isn\'t nearby — head there first, then take the shift.', 3.5); return; }
  const lane = s.lanes[s.lanes.length - 1];
  JOB.cur = { type: 'cashier', label: 'cashier shift at BEH', stage: 'go', s, lane, mark: [lane[0] - .9, lane[1] + .6, 'Your checkout'], hint: 'Go to the last checkout at BEH.', served: 0, wage: 0, cust: null };
  setObj('Cashier: go to the marked checkout at BEH to start your shift.');
}
function cashierTick(dt) { const C = JOB.cur; if (!C || C.type !== 'cashier') return; const [lx, lz] = C.lane, at = Math.hypot(P.x - (lx - .9), P.z - (lz + .6)) < 2.2 && !P.inCar;
  if (C.stage === 'go') { if (at) { C.stage = 'shift'; C.mark = null; C.robCheckT = G.time + 60; regrobGunShow(C, true); setObj('Cashier: serve 8 customers. E scans an item; then say the total.'); toast('Shift started. Customers are coming to your lane.', 3); C.nextT = G.time + 2; } return; }
  if (C.rob) { regrobTick(C, dt); return; }
  if (G.time > C.robCheckT) { C.robCheckT = G.time + 60; /* once a minute: a 20% chance, never within 4 minutes of the last one */
    if (G.time - (JOB.lastRob == null ? -1e9 : JOB.lastRob) >= 240 && !['assault', 'escape', 'raid', 'suv'].includes(G.phase) && Math.random() < (JOB.robChance != null ? JOB.robChance : .2)) { regrobStart(C); return; } }
  if (!at && Math.hypot(P.x - lx, P.z - lz) > 7) { jobEnd(true, `You left your register. Paid for ${C.served} customer${C.served === 1 ? '' : 's'}: ${money(C.wage)}.`, C.wage); return; }
  if (!C.cust && G.time > C.nextT) { /* a customer walks up from the aisles with a few things */
    const a = spawnActor({ look: 'civilian', name: 'Customer', team: 'civ', role: 'idle', x: lx - 2, z: lz + 7, h: Math.PI, app: {} }); a.home = null;
    const items = Array.from({ length: 2 + Math.floor(Math.random() * 4) }, () => { const k = pick(Object.keys(BEH_GOODS).filter(k => k !== 'household' || Math.random() < .3)); const [n, p] = pick(BEH_GOODS[k]); return { n, p }; });
    C.cust = { a, items, scanned: 0, arrived: false, rude: Math.random() < (JOB.rudeChance != null ? JOB.rudeChance : .25) }; }
  const Q = C.cust; if (!Q) return; const a = Q.a;
  if (!Q.arrived) { const tx = lx - 1.9, tz = lz + .8, d = Math.hypot(tx - a.x, tz - a.z); if (d > .3) { a.x += (tx - a.x) / d * Math.min(d, 1.2 * dt); a.z += (tz - a.z) / d * Math.min(d, 1.2 * dt); a.h = Math.atan2(tx - a.x, tz - a.z); a.extSpd = 1.2; a.extT = G.time + .2; } else { Q.arrived = true; a.h = Math.atan2(P.x - a.x, P.z - a.z); say('Customer', Q.rude ? pick(RUDE_LINES.hello) : pick(['Hi. Just these, please.', 'Hey, how\'s it going?', 'Hi there.']), false, 2.5); toast(`E: scan item (0/${Q.items.length})`, 3); } }
}
addEventListener('keydown', e => { const C = JOB.cur; if (e.code !== 'KeyE' || !C || C.type !== 'cashier' || C.stage !== 'shift' || C.rob || !C.cust || !C.cust.arrived || G.ui) return;
  const Q = C.cust; e.stopImmediatePropagation(); e.preventDefault();
  if (Q.scanned < Q.items.length) { const it = Q.items[Q.scanned++]; AU.tone(1660, .07, 'square', .07); if (typeof handAct === 'function') handAct('reach'); toast(`Scanned ${it.n} — ${money(it.p)} (${Q.scanned}/${Q.items.length})`, 1.6);
    if (Q.rude && Q.scanned === 2 && Q.items.length > 2) say('Customer', pick(RUDE_LINES.scan), false, 2.6);
    if (Q.scanned === Q.items.length) later(.4, () => cashAsk(C, Q)); } else cashAsk(C, Q); /* closed the question with Esc: E asks again */ }, true);
function cashAsk(C, Q) { if (JOB.cur !== C || C.cust !== Q || G.ui) return; if (Q.rude && Q.told != null) { rudePay(C, Q, Q.told); return; } const tot = Q.items.reduce((t, i) => t + i.p, 0), wrong = [tot + pick([1, 2, 3, 5]), Math.max(1, tot - pick([1, 2, 3]))];
      dlg('Customer', 'How much do I owe you?', [tot, ...wrong].sort(() => Math.random() - .5).map(v => [`"That'll be ${money(v)}."`, () => { closeUI(); const ok = v === tot, tip = ok && Math.random() < .35 ? Math.round(rand(1, 5)) : 0;
        if (Q.rude) { Q.told = ok; rudePay(C, Q, ok); return; }
        say('Customer', ok ? pick(['Here you go. Have a good one.', 'Thanks!', 'Great, thank you.']) : 'Hm, that doesn\'t sound right… whatever.', false, 2.5);
        C.wage += ok ? 6 + tip : 2; C.served++; Q.a.extT = 0; const A = Q.a; later(1.5, () => { if (!A.gone) removeActor(A); }); C.cust = null; C.nextT = G.time + rand(2, 5);
        toast(ok ? `Correct. +${money(6)}${tip ? ` +${money(tip)} tip` : ''}` : 'Wrong total. +$2.', 2.2);
        if (C.served >= 8) jobEnd(true, `Shift over: 8 customers. ${money(C.wage)} + ${money(25)} bonus.`, C.wage + 25); }])); }

/* ---------------------------------------------------------------- rude customers */
const RUDE_LINES = {
  hello: ['Finally. Do you know how long I\'ve been standing in that line?', 'Is this the only register open? Unbelievable.', 'Can we make this quick? I don\'t have all day.', 'Hi. Don\'t talk to me, just scan.'],
  scan: ['Can you go any slower?', 'You scanned that twice. I\'m watching you.', 'Careful with the eggs. God.', 'Are you new or something?'],
  pay: ['There. Keep the receipt, I don\'t want it.', 'Whatever. Worst service in this city.', 'I\'m telling your manager about this.'],
  wrong: ['That\'s wrong. Can you even count? Get me your manager.', 'Are you trying to rip me off? Unbelievable.'],
};
function rudePay(C, Q, ok) {
  say('Customer', ok ? pick(RUDE_LINES.pay) : pick(RUDE_LINES.wrong), false, 3);
  later(.8, () => { if (JOB.cur !== C || C.cust !== Q || G.ui) return; dlg('Customer', ok ? 'They slap the money on the belt and glare at you.' : 'They\'re not paying until you fix it.', [
    ['"Thanks for shopping at BEH. Have a nice day."', () => { closeUI(); C.wage += ok ? 8 : 2; say('Customer', 'Hmph.', false, 1.5); toast(ok ? 'You kept your cool. +$8 (the manager noticed).' : 'Fixed the total. +$2.', 2.6); custDone(C, Q); }],
    ['"Maybe shop somewhere else, then."', () => { closeUI(); C.wage = Math.max(0, C.wage - 5); say('Customer', 'Excuse me?! MANAGER!', false, 2.2); later(2.4, () => say('Manager', 'Hey — whatever they said, we don\'t talk to customers like that. That comes out of your pay.', false, 3.5)); toast('The customer complained. -$5.', 2.6); custDone(C, Q); }],
  ]); });
}
function custDone(C, Q) { C.served++; Q.a.extT = 0; const A = Q.a; later(1.5, () => { if (!A.gone) removeActor(A); }); C.cust = null; C.nextT = G.time + rand(2, 5);
  if (C.served >= 8) jobEnd(true, `Shift over: 8 customers. ${money(C.wage)} + ${money(25)} bonus.`, C.wage + 25); }

/* ---------------------------------------------------------------- robberies at the register
   Once a minute on shift, a 20% chance — never sooner than 4 minutes after the last one. A masked man comes in,
   points a gun at you and wants the register. Hand it over, or reach for the shotgun under the counter.
   If he gets out the door with the cash, the till comes up short and it comes out of your money.
   Stop him (dead, down or cuffed) and the manager gives you $300. */
const regROB_LINES = {
  in: ['Nobody move! You — open the register. NOW!', 'Hands where I can see them! Empty the drawer!', 'Don\'t be a hero. Open the register and nobody gets hurt.'],
  wait: ['I\'m not asking twice!', 'Hurry up! Move!', 'Do it! Now!'],
  take: ['Don\'t follow me. Don\'t call anyone.', 'Smart. Stay right there.', 'Pleasure doing business.'],
  gun: ['Whoa — whoa! Put it down!', 'Are you crazy?! Drop it!', 'Bad idea, man. Bad idea!'],
};
function regrobGunShow(C, on) { const [lx, lz] = C.lane;
  if (on && !C.gunM && typeof gunModel === 'function') { try { const g = gunModel('r870').group; g.position.set(lx + .15, .62, lz - .45); g.rotation.set(0, Math.PI / 2, 0); scene.add(g); C.gunM = g; } catch (e) {} }
  if (!on && C.gunM) { scene.remove(C.gunM); C.gunM = null; } }
function regrobStart(C) {
  const [lx, lz] = C.lane, s = C.s; JOB.lastRob = G.time;
  if (C.cust) { const A = C.cust.a; A.fleeing = true; A.scaredT = 6; A.extT = 0; say('Customer', 'Oh my God…', false, 1.6); later(4, () => { if (!A.gone) removeActor(A); }); C.cust = null; } /* the customer bolts */
  const ex = lx - 1.9, a = spawnActor({ look: 'robber', name: 'Masked robber', team: 'robber', role: 'hold', x: ex, z: s.z0 - 3, h: 0, weapon: 'pistol', hp: 100, speed: 3.6, storeRob: true });
  a.holdPt = [a.x, a.z]; a.aiming = true; a.drawn = true; a.fireCd = 99;
  C.rob = { a, st: 'enter', t: G.time, cash: Math.round(rand(180, 650)), stop: [ex, lz - .3], exit: [ex, s.z0 - 18], hp0: a.hp };
  if (typeof panicAround === 'function') panicAround(lx, lz, 25);
  toast('Someone in a mask just walked in…', 2.5);
}
function regrobMove(a, tx, tz, spd, dt) { const d = Math.hypot(tx - a.x, tz - a.z); if (d < .25) return true;
  a.x += (tx - a.x) / d * Math.min(d, spd * dt); a.z += (tz - a.z) / d * Math.min(d, spd * dt); a.holdPt[0] = a.x; a.holdPt[1] = a.z; a.path.length = 0; a.extSpd = spd; a.extT = G.time + .2; return false; }
function regrobAsk(C) { const R = C.rob; if (!R || R.st !== 'demand' || G.ui || !P.alive) return;
  dlg('Masked robber', 'He has a pistol pointed at your chest. The register is right there — and the store keeps a shotgun under the counter.', [
        ['Open the register and hand over the cash', () => { closeUI(); if (!C.rob || C.rob.st !== 'demand') return; R.st = 'grab'; R.t = G.time; if (typeof handAct === 'function') handAct('reach'); AU.tone(520, .12, 'square', .08); }],
        ['Reach under the counter for the shotgun', () => { closeUI(); if (!C.rob || C.rob.st !== 'demand') return; regrobGrabGun(C); }],
  ]); }
function regrobTick(C, dt) {
  const R = C.rob, a = R.a;
  if (!P.alive) { regrobFinish(C, null); return; }
  if (!a.alive || a.downed || a.arrested || a.surrendered || a.gone) { regrobFinish(C, 'stopped'); return; }
  const shotAt = a.hp < R.hp0; R.hp0 = a.hp;
  if (R.st === 'enter') { a.fireCd = 99; a.aiming = true;
    if (regrobMove(a, R.stop[0], R.stop[1], 2.6, dt)) { R.st = 'demand'; R.t = G.time; a.h = Math.atan2(P.x - a.x, P.z - a.z); say('Masked robber', pick(regROB_LINES.in), false, 3);
      later(.6, () => regrobAsk(C)); }
    else if (shotAt) { R.st = 'fight'; R.t = G.time; R.cash = Math.round(R.cash * .5); a.fireCd = rand(.3, .7); }
    return; }
  if (R.st === 'demand') { a.fireCd = 99; a.h = Math.atan2(P.x - a.x, P.z - a.z);
    if (G.time - R.t > 9 && !G.ui) { R.t = G.time; say('Masked robber', pick(regROB_LINES.wait), false, 2); later(.6, () => regrobAsk(C)); } /* asks again if you closed it */
    if (shotAt || (G.cur !== 'none' && curId() && G.time - R.t > .1 && P.ads > .5)) { R.st = 'fight'; R.t = G.time; R.cash = Math.round(R.cash * .5); a.fireCd = rand(.4, .8); say('Masked robber', pick(regROB_LINES.gun), false, 2); }
    return; }
  if (R.st === 'grab') { a.fireCd = 99; if (G.time - R.t > 2.5) { R.st = 'flee'; R.t = G.time; say('Masked robber', pick(regROB_LINES.take), false, 2.5); toast(`He grabbed ${money(R.cash)} from the till. If he gets away, it comes out of your pay.`, 3.5); } return; }
  if (R.st === 'fight') { /* shoots it out for a few seconds, then runs for it with whatever he grabbed */
    a.h = Math.atan2(P.x - a.x, P.z - a.z); if (G.time - R.t > 4 + Math.random() * 2) { R.st = 'flee'; R.t = G.time; } return; }
  if (R.st === 'flee') { a.fireCd = shotAt ? rand(.3, .6) : Math.max(a.fireCd, .8); /* fires back if you shoot at him */
    const mid = [R.stop[0], C.s.z0 - 2], tgt = a.z > C.s.z0 - 1.5 ? mid : R.exit;
    if (regrobMove(a, tgt[0], tgt[1], 4.4, dt) && tgt === R.exit) regrobFinish(C, 'escaped');
    else a.h = Math.atan2(tgt[0] - a.x, tgt[1] - a.z); }
}
function regrobGrabGun(C) { const R = C.rob;
  C.prevGun = { prim: G.prim, cur: G.cur, mags: G.mags.r870, ammo: G.ammo.r870, owned: G.owned && G.owned.has('r870') };
  if (C.gunM) C.gunM.visible = false; G.mags.r870 = 2; equip('r870'); if (typeof handAct === 'function') handAct('reach'); AU.tone(180, .15, 'square', .1);
  say('Masked robber', pick(regROB_LINES.gun), false, 2); toast('Shotgun in hand — 6 shells. Left click to fire.', 2.8);
  R.st = 'fight'; R.t = G.time; R.cash = Math.round(R.cash * .5); R.a.fireCd = Math.random() < .5 ? rand(.25, .5) : rand(1.2, 2); }
function regrobGunBack(C) { const g = C.prevGun; if (!g) return; C.prevGun = null;
  if (g.mags == null) delete G.mags.r870; else G.mags.r870 = g.mags; if (g.ammo == null) delete G.ammo.r870; else G.ammo.r870 = g.ammo;
  G.prim = g.prim; G.cur = g.cur === 'prim' && !g.prim ? (G.side ? 'side' : 'none') : g.cur; if (typeof setViewWeapon === 'function') setViewWeapon(curId());
  if (C.gunM) C.gunM.visible = true; }
function regrobFinish(C, how) { const R = C.rob; if (!R) return; C.rob = null; JOB.lastRob = G.time; const a = R.a;
  if (how === 'stopped') { G.money += 300; JOB.earned += 300; AU.tone(988, .08, 'sine', .08); later(.1, () => AU.tone(1318, .1, 'sine', .08));
    later(1.2, () => say('Manager', pick(['Are you okay? That was… I don\'t even know what to say. Here — three hundred, from the store. You earned it.', 'Jesus. You stopped him. Here\'s three hundred for your trouble — take a breather.']), false, 4.5));
    toast('Robber stopped. The manager gives you $300.', 4); }
  else if (how === 'escaped') { const lost = Math.min(G.money, R.cash); G.money -= lost;
    later(.6, () => say('Manager', 'He got away with the till? That\'s coming out of your pay. Store policy.', false, 3.5));
    toast(`He got away. The till is ${money(R.cash)} short — -${money(lost)}.`, 4); if (!a.gone) removeActor(a); }
  else if (a && !a.gone && a.alive) removeActor(a);
  if (how) later(2.2, () => say('Dispatch', 'All units, armed robbery reported at the BEH supermarket, Market District. Officers en route.', true, 4));
  later(how === 'stopped' ? 3 : .5, () => { regrobGunBack(C); if (how === 'stopped') toast('You put the shotgun back under the counter.', 2.4); });
  C.nextT = G.time + 6;
}
/* shots at a store robber are self-defence, not a crime */
{ const _wc = witnessCrime; witnessCrime = function (level, desc, r) { const C = JOB.cur; if (C && C.type === 'cashier' && (C.rob || G.time - (JOB.lastRob || -99) < 8) && /firing a gun/.test(desc)) return true; return _wc(level, desc, r); }; }

/* ---------------------------------------------------------------- the garage lot downtown */
DISTRICT_SPECIALS.downtown[GARAGE.x + ',' + GARAGE.z] = (bx, bz, rec) => garageLot(bx, bz, rec);
function garageLot(bx, bz, rec) {
  sbox(bx, -.1, bz, 72, .14, 72, MAT.lot || MAT.concrete, false, 6); /* gravel and old asphalt */
  for (const [x0, z0, x1, z1] of [[-36, -36, 36, -36], [36, -36, 36, 36], [-36, 36, 36, 36], [-36, -36, -36, 36]]) { if (z0 === -36 && z1 === -36) { sbox(bx - 21, 0, bz - 36, 30, 2, .05, MAT.fence, { noRay: true }, 2.4); sbox(bx + 21, 0, bz - 36, 30, 2, .05, MAT.fence, { noRay: true }, 2.4); continue; } sbox(bx + (x0 + x1) / 2, 0, bz + (z0 + z1) / 2, Math.abs(x1 - x0) || .05, 2, Math.abs(z1 - z0) || .05, MAT.fence, { noRay: true }, 2.4); }
  /* the for-sale sign, and the garage itself (shown once you own it) */
  const sale = new THREE.Group(); sale.position.set(bx + 8, 0, bz - 37); scene.add(sale);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: signTex('LOT FOR SALE · $15,000', '#1e5f8a', '#ffffff', 512, 160, 'GARAGE PERMIT INCLUDED'), side: THREE.DoubleSide })); board.position.y = 2.2; board.rotation.y = Math.PI; sale.add(board);
  for (const e of [-1.4, 1.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.2, .1), MAT.dark); p.position.set(e, 1.1, 0); sale.add(p); }
  const gar = new THREE.Group(); gar.position.set(bx, 0, bz - 18); scene.add(gar); const wall = MAT.brick || MAT.f1, roof = MAT.roof || MAT.dark;
  const B = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = true; b.receiveShadow = true; gar.add(b); return b; };
  B(14, 5, .3, wall, 0, 0, 8); B(.3, 5, 16, wall, -7, 0, 0); B(.3, 5, 16, wall, 7, 0, 0); B(14.6, .3, 16.6, roof, 0, 5, 0); B(4, 5, .3, wall, -5, 0, -8); B(4, 5, .3, wall, 5, 0, -8); B(6, 1.2, .3, wall, 0, 3.8, -8);
  const door = B(6, 3.8, .12, MAT.galv || MAT.steel, 0, 0, -8.05); door.userData.roll = true; GARAGE.door = door;
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(5, .8), new THREE.MeshBasicMaterial({ map: signTex(`${(G && G.name ? G.name : 'YOUR').toUpperCase()}'S GARAGE`, '#2b2e33', '#f2c230', 512, 80) })); nm.position.set(0, 4.5, -8.25); nm.rotation.y = Math.PI; gar.add(nm);
  const lamp = new THREE.PointLight(0xfff2d8, 1.2, 14); lamp.position.set(0, 4.4, 0); gar.add(lamp);
  GARAGE.sale = sale; GARAGE.gar = gar; GARAGE.bx = bx; GARAGE.bz = bz; garageShow();
  addInteract(bx + 8, 1.4, bz - 38.5, '', () => garageBuy(), { r: 3, dyn: () => GARAGE.owned ? '' : `Buy this lot and build a garage (${money(GARAGE.price)})` });
  addInteract(bx, 1.4, bz - 26.5, '', () => garageMenu(), { r: 4.5, dyn: () => GARAGE.owned ? 'Garage' : '' });
  if (rec) { rec.cleanup = rec.cleanup || []; rec.cleanup.push(() => { scene.remove(sale); scene.remove(gar); }); }
  MAPR.push([bx - 36, bz - 36, bx + 36, bz + 36, '#6a6a60']);
}
function garageShow() { if (GARAGE.sale) GARAGE.sale.visible = !GARAGE.owned; if (GARAGE.gar) { GARAGE.gar.visible = GARAGE.owned; } }
function garageBuy() {
  if (GARAGE.owned) return; if (G.money < GARAGE.price) { toast(`You need ${money(GARAGE.price)}. Try odd jobs (J) — or the bank.`, 3); return; }
  dlg('Lot for sale', `Buy the lot and have a garage built on it for ${money(GARAGE.price)}? Park and keep a car there, upgrade it, save your game. It's where you'll start when you continue.`, [[`Buy it — ${money(GARAGE.price)}`, () => { closeUI(); G.money -= GARAGE.price; GARAGE.owned = true; $('fade').style.opacity = 1; later(1.4, () => { garageShow(); $('fade').style.opacity = 0; toast('The garage is yours. Drive a car in front of the door and open the Garage menu (E).', 5); if (typeof saveGame === 'function') saveGame(); }); }], ['Not now.', closeUI]]);
}
function garageMenu() {
  if (!GARAGE.owned) return; const V = P.inCar ? PCAR : null, near = V || VEH.find(U => !U.gone && U.owned && Math.hypot(U.x - GARAGE.bx, U.z - (GARAGE.bz - 27)) < 9), C = GARAGE.car;
  const opts = [];
  if (near && !C) opts.push([`Park the ${near.type} inside (keep it)`, () => { closeUI(); garagePark(near); }]);
  if (C) { opts.push([`Take out your ${C.type}`, () => { closeUI(); garageTakeOut(); }]); opts.push(['Upgrades…', () => upgradeMenu()]); }
  opts.push(['Save the game', () => { closeUI(); if (typeof saveGame === 'function') saveGame(); }]); opts.push(['Close', closeUI]);
  dlg('Your garage', C ? `Inside: your ${C.type}${C.upg && Object.keys(C.upg).length ? ' — ' + Object.keys(C.upg).map(k => UPGRADES.find(u => u[0] === k)[1]).join(', ') : ''}.` : near ? 'The bay is empty.' : 'The bay is empty. Bring a car to the door to park it.', opts);
}
function vehRecord(V) { return { type: V.type, hex: V.hex != null ? V.hex : V.paintHex, model: V.model && V.model.name, upg: Object.assign({}, V.upg || {}) }; }
function garagePark(V) {
  if (P.inCar) { P.inCar = null; AU.engineSet(false); AU.sirenSet(false); }
  GARAGE.car = vehRecord(V); V.gone = true; scene.remove(V.g); const i = VEH.indexOf(V); if (i >= 0) VEH.splice(i, 1); if (V === PCAR) PCAR = null;
  P.x = GARAGE.bx + 3; P.z = GARAGE.bz - 28; P.y = 0; P.yaw = 0; $('fade').style.opacity = 1; later(.8, () => { $('fade').style.opacity = 0; toast('Parked. It\'s safe in here.', 2.5); });
  if (typeof saveGame === 'function') later(1, () => saveGame());
}
function garageTakeOut() {
  const C = GARAGE.car; if (!C) return; if (P.inCar) { PCAR.v = 0; exitCar(); } if (typeof pickVehicleModel === 'function' && C.model) pickVehicleModel.force = C.model;
  const V = makeVehicle(C.type || 'sedan', C.hex != null ? C.hex : undefined); if (typeof pickVehicleModel === 'function') pickVehicleModel.force = null;
  V.owned = true; V.upg = Object.assign({}, C.upg || {}); V.x = GARAGE.bx; V.z = GARAGE.bz - 30; V.h = Math.PI; placeVehicle(V); VEH.push(V); GARAGE.car = null;
  PCAR = V; toast('Your car is out front. E to get in.', 3);
}
function upgradeMenu() {
  const C = GARAGE.car; if (!C) return; C.upg = C.upg || {};
  dlg('Upgrades', `Money: ${money(G.money)}. Upgrades stay with this car.`, UPGRADES.map(([k, n, price, d]) => C.upg[k] ? [`${n} — installed`, () => upgradeMenu()] : [`${n} — ${money(price)}: ${d}`, () => { if (G.money < price) { toast('Not enough money.', 2); return; } G.money -= price; C.upg[k] = true; AU.tone(660, .1, 'square', .08); toast(`${n} installed.`, 2.2); upgradeMenu(); }]).concat([['Back', () => garageMenu()]]));
}
/* ---------------------------------------------------------------- what the upgrades do */
{ const _dc = deformCar; deformCar = function (V, dx, dz, k, hy) { return _dc(V, dx, dz, V && V.upg && V.upg.armor ? k * .55 : k, hy); }; }
function upgradesTick(dt) {
  const V = P.inCar && PCAR; if (!V || !V.upg) return; const U = V.upg;
  if (U.tyres && G.spiked) G.spiked = false; /* bulletproof tyres shrug off the spike strip */
  if (U.speed && KEYS.KeyW && V.v > 0 && V.v < 54) V.v += 2.2 * dt; /* the tune: extra pull up to a higher top speed */
  if (U.nitro) { V.nitro = V.nitro == null ? 1 : V.nitro;
    if (KEYS.KeyX && V.nitro > 0 && V.v > 2) { V.nitro = Math.max(0, V.nitro - dt / 4); V.v = Math.min(V.v + 16 * dt, 62); P.kick = Math.max(P.kick || 0, .04); if (Math.random() < .5) puff(V.x - Math.sin(V.h) * (V.l / 2 + .3), .5, V.z - Math.cos(V.h) * (V.l / 2 + .3), 0x7fb6ff, 1, 2); if (!V.nitroSnd) { V.nitroSnd = true; AU.tone(90, .6, 'sawtooth', .08); } }
    else { V.nitro = Math.min(1, V.nitro + dt / 20); V.nitroSnd = false; } }
}
/* ---------------------------------------------------------------- tick, saves */
function jobsTick(dt) { if (!G || G.ended) return; deliveryTick(); taxiTick(dt); cashierTick(dt); upgradesTick(dt);
  if (GARAGE.door && GARAGE.owned) { const near = Math.hypot((P.inCar && PCAR ? PCAR.x : P.x) - GARAGE.bx, (P.inCar && PCAR ? PCAR.z : P.z) - (GARAGE.bz - 27)) < 10, want = near ? 3.6 : 0, d = GARAGE.door; d.userData.h = lerp(d.userData.h || 0, want, Math.min(1, dt * 2)); d.position.y = d.userData.h; d.scale.y = 1 - d.userData.h / 4; } }
function saveExtras(S) { S.extras = { garage: { owned: GARAGE.owned, car: GARAGE.car }, jobs: { earned: JOB.earned, done: JOB.done }, pcarUpg: PCAR && PCAR.upg ? PCAR.upg : null, clearBonus: G.clearBonus || 0, wins: G.wins || 0 }; }
function loadExtras(S) { const X = S.extras; if (!X) return; G.clearBonus = X.clearBonus || 0; G.wins = X.wins || 0; GARAGE.owned = !!(X.garage && X.garage.owned); GARAGE.car = X.garage && X.garage.car || null; JOB.earned = X.jobs ? X.jobs.earned : 0; JOB.done = X.jobs ? X.jobs.done : 0; if (PCAR && X.pcarUpg) PCAR.upg = X.pcarUpg; garageShow();
  if (GARAGE.owned && !(S.after) && !(typeof AFTER !== 'undefined' && AFTER.phase)) { P.x = GARAGE.x + 3; P.z = GARAGE.z - 46; P.y = 0; P.yaw = 0; toast('You\'re at your garage.', 2.5); } }
