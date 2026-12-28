'use strict';
// ======================================================================
//  Gas stations and fuel. Cars burn fuel as you drive (the gauge is next to the speedometer) and stop
//  pulling when the tank is empty. Two stations — one in the Market District, one in the Civic District —
//  are the real Sketchfab "Gas station Props" set: canopy, pumps and a convenience store you walk into,
//  with a clerk to talk to, drinks fridges, a snack aisle and hot dogs on the roller grill.
// ======================================================================
const GAS = { stations: [], warned: false };
const GAS_SPOTS = [['stores', 495, -180], ['commerce', 270, 675]];
const GAS_NAMES = ['QuikFuel', 'Corner Gas', 'Liberty Gas & Go', 'Gas-N-Go', 'Sunrise Fuel'];
const TANK_GAL = 14;
// the model, with the loose display props that sit outside the set in the file left out
function prepGasStation(root) {
  const parts = bakeNamed(root), keep = [], v = new THREE.Vector3();
  for (const p of parts) { p.g.computeBoundingBox(); p.g.boundingBox.getCenter(v); if (v.z > 3.5 && !/Asphalt|Sidewalk|Tree|Bush|Lamp/i.test(p.name)) continue; keep.push(p); }
  const by = new Map(); for (const p of keep) (by.get(p.m) || by.set(p.m, []).get(p.m)).push([p.g, new THREE.Matrix4()]);
  return [...by].map(([m, l]) => ({ mat: kitMat(m), geo: mergeGeos(l) }));
}
function loadGasStation(gl, start, done) { start(); gl.load('assets/props/gas_station.glb', g => { try { KITS.gas = prepGasStation(g.scene); } catch (e) { console.warn('gas station', e); } done(); }, undefined, () => done()); }
// one station on a city block (the forecourt faces the road on the block's +z side; a row of buildings behind)
function gasStation(bx, bz, rec) {
  const ox = bx, oz = bz + 30, L = (lx, lz) => [ox + lx, oz + lz], r = seeded(Math.round(bx * 31 + bz * 17));
  const name = GAS_NAMES[Math.floor(r() * GAS_NAMES.length)], base = 3.29 + Math.round(r() * 40) / 100, prices = [base, base + .3, base + .6].map(p => +p.toFixed(2));
  sbox(bx, -.1, oz - 7, 64, .14, 40, MAT.lot, false, 6); MAPR.push([bx - 32, oz - 27, bx + 32, oz + 13, '#5d6166']);
  if (KITS.gas) for (const p of KITS.gas) sgeo(p.geo, p.mat, ox, 0, oz, 0, 0, 0, 1, 1, 1);
  else { sbox(ox - 21.7, 0, oz - 6.7, 13.6, 4.6, 15.6, MAT.f1, false, 4); sbox(ox + 8.3, 6.5, oz - 5.6, 21.7, .9, 16.7, MAT.white, false, 2); }
  // the store's walls (door gap at the front), the counter, the pumps
  const w = (x0, z0, x1, z1, h) => { const [a, b] = L(x0, z0), [c, d] = L(x1, z1); solid(Math.min(a, c), 0, Math.min(b, d), Math.max(a, c), h || 4.4, Math.max(b, d)); };
  w(-28.6, -14.6, -14.9, -14.1); w(-28.6, -14.6, -28.2, .8); w(-15.3, -14.6, -14.9, .8); w(-28.6, .2, -20.35, .8); w(-19.25, .2, -14.9, .8);
  w(-18.36, -4.1, -17.44, .2, 1.15);
  const pumps = [[1.4, -2.9], [1.4, -8.3], [15.4, -2.9], [15.4, -8.3], [-10, -.2], [-12.4, -.1]];
  for (const [px, pz] of pumps) w(px - .42, pz - .65, px + .42, pz + .65, 2.8);
  // prices on a pylon by the road, and over the pumps
  const [sx, sz] = L(27, 9); sbox(sx, 0, sz, .35, 6.2, .35, MAT.dark, true);
  sign(name.toUpperCase(), sx, 6.6, sz + .2, 0, 3.6, .7, '#b3261e', '#ffffff');
  [['REGULAR', 0], ['PLUS', 1], ['PREMIUM', 2]].forEach(([g, i]) => sign(`${g}  $${prices[i].toFixed(2)}`, sx, 5.6 - i * .65, sz + .2, 0, 3.6, .55, '#14181c', '#ffd34a'));
  // inside: hot dogs on the counter, a snack aisle
  const [hx, hz] = L(-17.9, -3.4); placeProp('hotdog', hx, 1.2, hz, Math.PI / 2);
  for (let k = 0; k < 3; k++) { const [ax, az] = L(-23.2, -9.2 + k * 1.42); placeProp('snackshelf', ax, 0, az, 0); const [bx2, bz2] = L(-23.75, -9.2 + k * 1.42); placeProp('snackshelf', bx2, 0, bz2, Math.PI); }
  w(-24.05, -9.95, -22.9, -4.9, 1.9); ceilingLights(...L(-28, -14), ...L(-15.5, 0), 4);
  const st = { name, prices, x: ox, z: oz, clerk: null };
  if (!(typeof AFTER !== 'undefined' && AFTER.dead)) {
    const [cx, cz] = L(-16.6, -1.9); const c = spawnActor({ look: 'civilian', name: pick(CLERK_NAMES), team: 'civ', role: 'civ', x: cx, z: cz, h: -Math.PI / 2, hp: 60, app: { fem: r() < .45 } }); c.home = [cx, cz, -Math.PI / 2]; c.gasClerk = st; rec.actors.push(c); st.clerk = c;
  }
  const I = (lx, lz, label, fn, rr) => { const [x, z] = L(lx, lz); addInteract(x, 1.3, z, '', fn, { r: rr || 1.8, dyn: () => label }); };
  I(-19, -1.9, 'Talk to the clerk', () => gasClerk(st), 2);
  I(-26.3, -3.9, 'Open the drinks fridge', () => drinksMenu(st, null), 2.2);
  I(-22.1, -7, 'Browse the snack aisle', () => snackMenu(st), 2.2); I(-24.9, -7, 'Browse the snack aisle', () => snackMenu(st), 2.2);
  I(-19, -3.6, 'Hot dogs on the roller grill', () => hotdogMenu(st), 1.6);
  for (const [px, pz] of pumps.slice(0, 4)) for (const s of [-1, 1]) I(px + s * 1.1, pz, 'Use the pump', () => pumpMenu(st), 1.6);
  GAS.stations.push(st); return st;
}
// ---------- fuel ----------
function fuelTick(V, dt, thr) {
  if (V.fuel == null) V.fuel = V.owned && !V.stolen ? 1 : rand(.3, .9);
  if (CHEAT.ammo || (typeof AFTER !== 'undefined' && AFTER.phase === 'blast')) return true;
  V.fuel = Math.max(0, V.fuel - (Math.abs(V.v) * dt / 6500) * (thr ? 1.25 : .7) - dt * .00003);
  if (V.fuel < .12 && !V.lowWarn) { V.lowWarn = true; toast(`Low fuel — ${Math.round(V.fuel * TANK_GAL * 10) / 10} gallons left. ${nearestGasHint()}`, 4); }
  if (V.fuel <= 0) { if (!V.emptyWarn) { V.emptyWarn = true; toast('Out of gas! The engine sputters and dies.', 3); AU.tone(90, .4, 'square', .1); } return false; }
  return true;
}
function nearestGasHint(x, z) {
  x = x != null ? x : playerXZ()[0]; z = z != null ? z : playerXZ()[1];
  let best = null, bd = 1e9; for (const [, gx, gz] of GAS_SPOTS) { const d = Math.hypot(gx - x, gz + 30 - z); if (d < bd) { bd = d; best = [gx, gz + 30]; } }
  if (!best) return ''; const a = Math.atan2(best[0] - x, best[1] - z), dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const k = (Math.round(a / (Math.PI / 4)) + 8) % 8; return `The nearest gas station is about ${Math.round(bd / 50) * 50} m ${dirs[k]}.`;
}
function pumpMenu(st) {
  const dead = typeof AFTER !== 'undefined' && AFTER.dead, V = PCAR && !P.inCar && Math.hypot(PCAR.x - P.x, PCAR.z - P.z) < 7 ? PCAR : null;
  if (!V) { dlg(`${st.name} — pump`, 'Pull your car up next to the pump first.', [['Okay.', closeUI]]); return; }
  if (V.fuel == null) V.fuel = .5; const need = (1 - V.fuel) * TANK_GAL;
  if (need < .1) { dlg(`${st.name} — pump`, 'The tank is already full.', [['Okay.', closeUI]]); return; }
  const fill = (gal, price) => { closeUI(); if (!dead) { const can = Math.min(gal, G.money / price); if (can < .05) { toast('Card declined — not enough money.', 2); return; } gal = can; G.money -= gal * price; }
    V.fuel = Math.min(1, V.fuel + gal / TANK_GAL); V.lowWarn = V.emptyWarn = false; AU.tone(700, .05, 'sine', .05); later(.5, () => AU.tone(900, .05, 'sine', .05));
    toast(dead ? `Nobody's here to pay. You pump ${gal.toFixed(1)} gallons on the backup generator.` : `Pumped ${gal.toFixed(1)} gal for ${money(Math.round(gal * price * 100) / 100)}. Tank ${Math.round(V.fuel * 100)}%.`, 3); };
  const g = ['Regular', 'Plus', 'Premium'];
  dlg(`${st.name} — pump`, `Tank ${Math.round(V.fuel * 100)}% (${need.toFixed(1)} gal to fill). ${dead ? 'The screen is dark, but the nozzle still works.' : `Regular $${st.prices[0].toFixed(2)} · Plus $${st.prices[1].toFixed(2)} · Premium $${st.prices[2].toFixed(2)} a gallon. You have ${money(G.money)}.`}`,
    g.map((n, i) => [`Fill up — ${n} (${money(Math.ceil(need * st.prices[i] * 100) / 100)})`, () => fill(need, st.prices[i])])
      .concat([[`$10 of Regular`, () => fill(Math.min(need, 10 / st.prices[0]), st.prices[0])], [`$20 of Regular`, () => fill(Math.min(need, 20 / st.prices[0]), st.prices[0])], ['Cancel', closeUI]]));
}
// ---------- the store: clerk, hot dogs ----------
FOOD.shop_hotdog = { name: 'Hot dog', price: 0, hp: 14, t: 2.4, msg: 'A gas-station hot dog, mustard and onions. +14 health.', snd: 'eat', model: 'plate' };
FOOD.shop_nachos = { name: 'Nachos', price: 0, hp: 10, t: 2.4, msg: 'Nachos with fake cheese. +10 health.', snd: 'eat', model: 'plate' };
FOOD.shop_coffee = { name: 'Gas station coffee', price: 0, hp: 3, t: 2, msg: 'Burnt, but hot.', snd: 'sip', model: 'cup' };
function eatNow(n, hp) { P.hp = Math.min(100, P.hp + hp); AU.tone(220, .08, 'triangle', .05); toast(`You eat the ${n.toLowerCase()} right there. +${hp} health.`, 2.2); }
function hotdogMenu(st) {
  const c = st.clerk, here = c && c.alive && !c.gone, pay = p => { if (!here) return true; if (G.money < p) { toast('Not enough money.', 2); return false; } G.money -= p; AU.tone(1320, .06, 'sine', .08); return true; };
  dlg('Roller grill', `Hot dogs turning under the lamp. ${here ? `$2.49 each. You have ${money(G.money)}.` : 'Nobody is at the till.'}`, [
    ['Hot dog — eat it now ($2.49)', () => { closeUI(); if (pay(2.49)) eatNow('hot dog', 14); }],
    ['Hot dog — wrap it to go ($2.49)', () => { closeUI(); takeGoods(st, 'Hot dog', 2.49, { t: 'food', id: 'shop_hotdog' }); }],
    ['Nachos — to go ($3.29)', () => { closeUI(); takeGoods(st, 'Nachos', 3.29, { t: 'food', id: 'shop_nachos' }); }],
    ['Leave it', closeUI]]);
}
const GAS_CLERK = {
  casual: { hi: ['Hey. Which pump?', 'Yo, what\'s up?', 'Hey hey. Just the gas?', 'Sup. Need anything else?'], biz: ['Slow night. Just me and the hot dogs.', 'Gas went up again. People yell at ME like I set the price.', 'Some guy tried to pay with a coupon from 2009 earlier.', 'Eh, it\'s a job. Free coffee though.'], odd: ['Nah, nothing weird. Well, a black SUV filled up earlier and paid cash, all four guys in sunglasses.', 'Yeah, the gas prices, man.', 'Nah.', 'Some dude bought forty bags of ice. Forty.'], bye: ['Ight, have a good one.', 'Later.', 'Drive safe, man.'] },
  formal: { hi: ['Good evening. Pump number?', 'Hello, welcome in. Will that be everything?', 'Good afternoon. How can I help you?'], biz: ['Steady, thank you. The morning rush is the worst of it.', 'We\'ve had a lot of complaints about the price of fuel this week.', 'Quiet today. I\'m not complaining.'], odd: ['Not really, no. Although a black SUV did fill up earlier — the gentlemen paid in cash.', 'Only the fuel prices, I\'m afraid.', 'No, it\'s been an ordinary day.'], bye: ['Thank you, have a good day.', 'Drive safely.', 'Thank you for stopping by.'] },
};
function gasClerk(st) {
  const c = st.clerk; if (!c || !c.alive || c.gone) { dlg(st.name, 'Nobody is behind the counter.', [['Okay.', closeUI]]); return; }
  G.talkTo = c; const reg = talkRegister(c), L = GAS_CLERK[reg], nm = `${c.name} (${st.name})`;
  if (G.cur !== 'none' && typeof curW === 'function' && curW()) { dlg(nm, reg === 'casual' ? 'Whoa whoa whoa — put that away, man!' : 'Please — put that away. I don\'t want any trouble.', [['Holster it.', closeUI]]); return; }
  const opts = () => [
    ['Hot dogs and food', () => hotdogMenu(st)],
    ['Coffee ($1.49)', () => { closeUI(); takeGoods(st, 'Gas station coffee', 1.49, { t: 'food', id: 'shop_coffee' }); }],
    ['How\'s business?', () => dlg(nm, pick(L.biz), opts())],
    ['Seen anything unusual?', () => dlg(nm, G.raidDone ? (reg === 'casual' ? 'You heard about the lab, right? Cops been in here all day buying coffee.' : 'Only the news about the Helix Institute. The police have been in all day.') : pick(L.odd), opts())],
    ['What are your gas prices?', () => dlg(nm, `Regular's $${st.prices[0].toFixed(2)}, plus is $${st.prices[1].toFixed(2)}, premium $${st.prices[2].toFixed(2)}. ${reg === 'casual' ? 'Don\'t shoot the messenger.' : 'Pay at the pump, or in here.'}`, opts())],
    [pick(['Thanks.', 'See you.']), () => { closeUI(); say(c.name, pick(L.bye), false, 2); }]];
  dlg(nm, pick(L.hi), opts());
}
