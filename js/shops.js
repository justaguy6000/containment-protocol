'use strict';
// ======================================================================
//  Phase 3: enterable shops (staff, customers, buying, robbery), the
//  Civic District services (police station, hospital, gun store, pawn
//  shop, car rental, clothing), downtown towers, and car theft.
// ======================================================================
const SHOPLIST = [];
const SHOP_TYPES = {
  convenience: { names: ['QuikStop', 'Corner Mart 24/7', 'Sunny Mart', 'Go-Go Market'], col: '#c4221c', cash: [100, 600], items: [['Fizz cola', 4, 'food', 'soda'], ['Bottled water', 2, 'food', 'water'], ['Candy bar', 3, 'eat', 4], ['Sandwich', 7, 'eat', 10], ['IFAK trauma kit', 95, 'ifak']] },
  fastfood: { names: ['Still Shack', 'Notaburger', 'Burger Peasant', 'McLol', 'Wiconalds', 'CFK', 'Grill Seeker', 'Patty Wagon', 'Bun Intended', 'Cluck Shack', 'Taco Loco', 'Slice House'], col: '#e0a020', cash: [150, 700], items: [['Burger meal', 9, 'eat', 16], ['Double stack', 12, 'eat', 22], ['Chicken sandwich', 8, 'eat', 14], ['Fries', 4, 'eat', 5], ['Onion rings', 4, 'eat', 5], ['Milkshake', 5, 'eat', 6], ['Large soda', 3, 'food', 'soda']], seats: true },
  coffee: { names: ['Bean There', 'Daily Grind', 'Copper Kettle'], col: '#5a3a22', cash: [100, 400], items: [['Coffee', 3, 'food', 'coffee'], ['Muffin', 4, 'eat', 6], ['Bagel', 5, 'eat', 7]], seats: true },
  pharmacy: { names: ['Corner Pharmacy', 'MediPlus'], col: '#12a350', cash: [200, 800], items: [['Painkillers', 18, 'eat', 15], ['Bandages', 12, 'eat', 8], ['IFAK trauma kit', 85, 'ifak']] },
  electronics: { names: ['Volt Electronics', 'ByteBox'], col: '#1e5f8a', cash: [300, 1000], items: [['Smartphone', 450, 'loot', 'phone'], ['Laptop', 900, 'loot', 'laptop']] },
  jeweler: { names: ['Gemstone Jewelers', 'Aurum & Co.'], col: '#b08a2a', cash: [400, 1000], items: [['Watch', 380, 'loot', 'watch'], ['Necklace', 650, 'loot', 'jewelry']] },
  liquor: { names: ['Bottle Shop', 'Top Shelf Liquors'], col: '#6a2a4a', cash: [200, 700], items: [['Energy drink', 4, 'food', 'coffee'], ['Chips', 3, 'eat', 3]] },
  clothing: { names: ['Threadline Apparel', 'Urban Fit'], col: '#2a2a2a', cash: [200, 800], clothes: true },
};
/* a backlit menu board: items and prices in two columns */
const _menuTex = {};
function menuBoardTex(items) { const k = items.map(i => i[0]).join('|'); return _menuTex[k] || (_menuTex[k] = ctex(512, 112, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1e1a16'); g.addColorStop(1, '#0d0b09'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.font = '600 15px Barlow, Arial'; items.forEach((it, i) => { const col = i % 2, row = Math.floor(i / 2), tx = 14 + col * 256, ty = 22 + row * 24; x.fillStyle = '#f4e7c8'; x.fillText(it[0], tx, ty); x.fillStyle = '#ffcc4d'; x.textAlign = 'right'; x.fillText('$' + it[1], tx + 230, ty); x.textAlign = 'left'; }); })); }
const CLERK_NAMES = ['Sam', 'Priya', 'Luis', 'Dana', 'Kofi', 'Mei', 'Ivan', 'Rosa', 'Tom', 'Aisha', 'Ben', 'Nina'];
let SHOP_ID = 0;
function makeShop(type, x0, z0, x1, z1, face, rec, opts) {
  const T = SHOP_TYPES[type] || {}, o = opts || {}, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const name = o.name || pick(T.names || ['Shop']), up = o.upper != null ? o.upper : rand(3, 9);
  // shell: storefront glass + automatic door on the street side, solid walls elsewhere
  const door = { double: true, glass: true, auto: true, name, noReader: true, noSign: true };
  wall('x', z0, x0, x1, [{ c: cx, w: 2.6, door }].concat(o.windows || [{ c: cx - w * .3, w: Math.min(4, w * .25), win: true }, { c: cx + w * .3, w: Math.min(4, w * .25), win: true }]), o.front || MAT.facade);
  wall('x', z1, x0, x1, [], MAT.wall); wall('z', x0, z0, z1, [], MAT.wall); wall('z', x1, z0, z1, [], MAT.wall);
  sbox(cx, -.072, cz, w, .1, d, o.floor || MAT.tile, false, 2.4); /* its top just above the pavement slab the block stands on (it used to be under it: paving stones indoors) */ sbox(cx, H - .14, cz, w - .02, .12, d - .02, MAT.ceil, false, 1.2); /* the ceiling sits just under the building block above: their faces used to share y = H and flicker (z-fighting) */
  sbox(cx, H, cz, w + .4, up, d + .4, o.upperMat || pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6]), true, 6);
  if (!o.upperMat && face === 's' && BUILD_DIST && unitDistrict(BUILD_DIST) !== 'lab' && typeof shopRoofBoard === 'function') shopRoofBoard(cx, H + up, z0, w, d);
  ceilingLights(x0 + .5, z0 + .5, x1 - .5, z1 - .5, 4);
  if (!o.noSign) sign(name.toUpperCase(), cx, H + .55, z0 - .25, Math.PI, Math.min(w - 1, 7), .7, T.col || '#13202b', '#ffffff');
  sbox(cx, H - .02, z0 - 1.4, w, .12, 2.6, o.awning || MAT.dark, false); // awning
  MAPR.push([x0, z0, x1, z1, '#8a7a6a']);
  // interior
  const back = z1 - 1.2, counterZ = z1 - 3.2, regX = x0 + Math.min(4, w * .3);
  if (!o.noCounter) { sbox(regX + 1.2, 0, counterZ, 3.6, 1.0, .8, MAT.wood, { cover: true }); sbox(regX + 1.2, 1.0, counterZ, 3.7, .05, .9, MAT.black, false); placeProp('register', regX, 1.05, counterZ, Math.PI); }
  if (type === 'fastfood' || type === 'coffee') {
    sbox(cx, 0, back - .4, w - 1, .95, .7, MAT.steel, true); sign('MENU', cx, 2.6, z1 - .2, Math.PI, Math.min(4, w * .5), .6, '#1d1d1d', T.col || '#fff');
    if (type === 'fastfood' && T.items) { const mw = Math.min(5.5, w * .7), mb = new THREE.Mesh(new THREE.PlaneGeometry(mw, 1.2), new THREE.MeshBasicMaterial({ map: menuBoardTex(T.items), toneMapped: false })); mb.position.set(cx, 1.85, z1 - .21); mb.rotation.y = Math.PI; scene.add(mb); } /* a lit menu board with the prices */
    for (let i = 0; i < Math.floor((w - 4) / 3.2); i++) for (let j = 0; j < 2; j++) { const tx = x0 + 2.6 + i * 3.2, tz = z0 + 2.6 + j * 3; if (!placeProp('cafetable', tx, 0, tz, 0, .8)) sbox(tx, .72, tz, .9, .05, .9, MAT.desk, false); solid(tx - .35, 0, tz - .35, tx + .35, .75, tz + .35, { cover: true }); for (const s of [-1, 1]) placeProp('cafechair', tx + s * .8, 0, tz, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
  } else if (type === 'clothing') {
    for (let i = 0; i < Math.floor((w - 3) / 3); i++) for (let j = 0; j < 2; j++) { const rx = x0 + 2.2 + i * 3, rz = z0 + 2.6 + j * 3.2; sbox(rx, 1.5, rz, 2, .04, .04, MAT.chrome, false); for (const s of [-.9, .9]) sbox(rx + s, 0, rz, .04, 1.5, .04, MAT.chrome, false); for (let k = 0; k < 7; k++) sbox(rx - .8 + k * .27, .75, rz, .06, .7, .5, pick([MAT.red, MAT.blue, MAT.green, MAT.dark, MAT.offwhite, MAT.navy]), false); solid(rx - 1, 0, rz - .3, rx + 1, 1.5, rz + .3); }
    sbox(x1 - .2, .2, cz, .04, 1.8, 1, MAT.chrome, false);
  } else if (type === 'jeweler') {
    for (let i = 0; i < Math.floor((w - 3) / 3); i++) { const ex = x0 + 2.4 + i * 3; sbox(ex, 0, cz, 2.2, .9, .8, MAT.dark, { cover: true }); sbox(ex, .9, cz, 2.2, .4, .8, MAT.glass, false); for (let k = 0; k < 5; k++) sgeo(new THREE.SphereGeometry(.03, 8, 6), MAT.yellow, ex - .8 + k * .4, .95, cz); }
  } else if (!o.noShelves && typeof furnishGroceryShop === 'function' && (KITS.fridge || ASSETS.props.snackshelf)) { o._grocery = true;
  } else if (!o.noShelves) {
    const rows = Math.max(1, Math.floor((w - 4) / 3.2));
    for (let i = 0; i < rows; i++) { const sx = x0 + 2.6 + i * 3.2; if (sx + 1 > regX - 1 && sx - 1 < regX + 3.4 && counterZ < z0 + 2.4 + d * .55) continue; retailShelf(sx, z0 + 2.4 + (d - 6) * .3, Math.min(d - 6.5, 7)); }
    for (let i = 0; i < Math.floor(w / 1.4); i++) { const fx = x0 + .8 + i * 1.4; if (fx > regX - 1 && fx < regX + 3.6) continue; sbox(fx, 0, z1 - .45, 1.3, 2, .7, MAT.white, true); sbox(fx, .2, z1 - .8, 1.2, 1.7, .02, MAT.glass, false); }
  }
  const shop = { id: SHOP_ID++, type, name, x0, z0, x1, z1, cx, cz, reg: [regX, counterZ], clerkPos: [regX + 1.2, counterZ + 1.1], dist: BUILD_DIST, armed: Math.random() < .2, active: false, npcs: [], robbedAt: -1e9, svc: o.svc || null };
  SHOPLIST.push(shop); if (rec) rec.shops.push(shop);
  if (o._grocery) furnishGroceryShop(shop, x0, z0, x1, z1, regX, counterZ);
  if (typeof payphone === 'function' && ASSETS.props.payphone && type !== 'jeweler' && type !== 'clothing' && w > 7) payphone(x0 + 1.1, 1.05, z0 + .14, 0);
  if (!o.noCounter) addInteract(regX, 1.2, counterZ - .2, '', () => shopCounter(shop), { r: 2.2, dyn: () => shopLabel(shop) });
  return shop;
}
function shopLabel(shop) { if (shop.svc) return SERVICE_LABEL[shop.svc] || shop.name; return G.cur !== 'none' && curW() ? `Rob ${shop.name}` : `${shop.name} — buy something`; }
// ---------- staff and customers appear when you are near ----------
function shopTick(dt) {
  shopTick.t = (shopTick.t || 0) - dt; if (shopTick.t > 0) return; shopTick.t = .5;
  for (const s of SHOPLIST) {
    if (s.dist && !DIST.built[s.dist]) continue;
    const d = Math.hypot(s.cx - P.x, s.cz - P.z);
    if (!s.active && d < 60) shopSpawn(s); else if (s.active && d > 85 && !s.robbing) shopDespawn(s);
  }
  if (G.robbing) robTick(.5);
}
function shopSpawn(s) { if (typeof AFTER !== 'undefined' && AFTER.dead) { s.active = true; return; } // nobody works here any more
  s.active = true; s.npcs = [];
  const c = spawnActor({ look: s.svc === 'police' ? 'police' : s.svc === 'hospital' ? 'sci' : 'civilian', name: (s.svc === 'police' ? 'Desk Sgt. ' : '') + pick(CLERK_NAMES), title: s.svc ? SERVICE_LABEL[s.svc] : 'Clerk', team: s.svc === 'police' ? 'police' : 'civ', role: s.svc === 'police' ? 'staff' : 'civ', x: s.clerkPos[0], z: s.clerkPos[1], h: Math.PI, hp: 60, speed: 3, pose: 'cross', weapon: s.svc === 'police' ? 'pistol' : null });
  c.home = [s.clerkPos[0], s.clerkPos[1], Math.PI]; c.shop = s; c.clerk = true; s.clerk = c; s.npcs.push(c);
  if (!s.svc || s.svc === 'clothing') for (let i = 0; i < (Math.random() * 4 | 0); i++) { const x = rand(s.x0 + 1.5, s.x1 - 1.5), z = rand(s.z0 + 1.5, s.z0 + (s.z1 - s.z0) * .6); const a = spawnActor({ look: 'civilian', name: 'Shopper', team: 'civ', role: 'civ', x, z, h: rand(0, TAU), hp: 60, speed: 2.6, pose: Math.random() < .5 ? 'cross' : null, app: { fem: Math.random() < .5 } }); a.home = [x, z, a.h]; a.shopper = true; s.npcs.push(a); }
  const rec = DIST.built[s.dist || 'lab']; if (rec) rec.actors.push(...s.npcs);
}
function shopDespawn(s) { s.active = false; for (const a of s.npcs) if (!a.gone && (a.alive || !a.killedByPlayer)) removeActor(a); s.npcs = []; s.clerk = null; }
// ---------- buying ----------
function shopCounter(s) {
  if (s.svc) { SERVICES[s.svc](s); return; }
  const c = s.clerk; if (!c || !c.alive || c.gone) { toast('Nobody is behind the counter.', 2); return; }
  if (G.cur !== 'none' && curW()) { startRobbery(s); return; }
  const T = SHOP_TYPES[s.type];
  if (T.clothes) { clothesMenu(s); return; }
  const opts = T.items.map(([n, price, kind, v]) => [`${n} — ${money(price)}`, () => buyItem(s, n, price, kind, v)]); opts.push(['Nothing, thanks.', closeUI]);
  dlg(`${s.name} — ${c.name}`, pick(['What can I get you?', 'Hi! Anything else?', 'Card or cash?']) + ` You have ${money(G.money)}.`, opts);
}
function buyItem(s, n, price, kind, v) {
  if (G.money < price) { toast('Not enough money.', 2); shopCounter(s); return; }
  let ok = true;
  if (kind === 'food') ok = INV.add({ t: 'food', id: v });
  else if (kind === 'eat') { P.hp = Math.min(100, P.hp + v); toast(`${n}: +${v} health.`, 2); }
  else if (kind === 'ifak') { if (G.ifak < 4) G.ifak++; else ok = INV.add({ t: 'ifak' }); }
  else if (kind === 'loot') { const L = LOOT_ITEMS[v]; ok = INV.add({ t: 'loot', name: L[0], value: L[1], wt: L[2] }); }
  if (ok) { G.money -= price; AU.tone(1320, .06, 'sine', .08); toast(`Bought ${n} — ${money(price)}.`, 1.8); }
  shopCounter(s);
}
function clothesMenu(s) {
  const extra = { tracksuit: { name: 'Black tracksuit', sleeve: 0x18191b, wt: 1, price: 70 }, workwear: { name: 'Hi-vis workwear', sleeve: 0xd6c21e, wt: 1.5, price: 85 }, coat: { name: 'Long wool coat', sleeve: 0x3a3330, wt: 1.8, price: 260 } };
  Object.assign(OUTFITS, extra);
  const opts = Object.entries(OUTFITS).filter(([k, o]) => o.price).map(([k, o]) => [`${o.name} — ${money(o.price)}`, () => { if (G.money < o.price) { toast('Not enough money.', 2); return; } if (INV.add({ t: 'outfit', id: k })) { G.money -= o.price; AU.ok(); toast(`${o.name} bagged.`, 2); } clothesMenu(s); }]);
  opts.push(['Face mask — $15', () => { if (G.money >= 15 && INV.add({ t: 'mask' })) { G.money -= 15; AU.ok(); } clothesMenu(s); }], ['Just looking.', closeUI]);
  dlg(s.name, `Everything goes into your inventory — change from there (I). You have ${money(G.money)}.`, opts);
}
// ---------- robbery ----------
function startRobbery(s) {
  closeUI();
  if (G.time - s.robbedAt < 600) { toast('The register is empty — this place was robbed recently.', 3); return; }
  const c = s.clerk; G.robbing = { s, t: 0 }; s.robbing = true;
  crime(3, 'armed robbery');
  for (const a of s.npcs) if (a !== c && a.alive) { a.fleeing = true; a.path.length = 0; }
  if (s.armed && c && c.alive) { // 20% of owners keep a gun under the counter
    c.team = 'owner'; c.weapon = 'pistol'; c.wpn = NPCW.pistol; c.mag = c.wpn.mag; c.role = 'hold'; c.holdPt = [c.x, c.z]; c.pose = null; c.drawn = true; c.fireCd = rand(.4, .9);
    say(c.name, pick(['Not in my store!', 'Get out! I\'m armed!', 'You picked the wrong shop!']), false, 2.5); G.robbing.fight = true;
  } else if (c) { c.pose = 'cower'; c.scaredT = 60; say(c.name, pick(['Okay, okay! Take it!', 'Please don\'t shoot!', 'It\'s all yours, just go!']), false, 2.5); }
  toast('Stay at the counter with your gun up while they empty the register…', 3);
}
function robTick(dt) {
  const R = G.robbing, s = R.s, c = s.clerk;
  const near = Math.hypot(P.x - s.reg[0], P.z - s.reg[1]) < 3.2 && G.cur !== 'none';
  if (!near) { $('prog').classList.remove('on'); if (Math.hypot(P.x - s.reg[0], P.z - s.reg[1]) > 8) { G.robbing = null; s.robbing = false; toast('You left without the money.', 2); } return; }
  if (R.fight && c && c.alive && !c.downed) { $('prog').classList.remove('on'); return; } // deal with the owner first
  R.t += dt; $('prog').classList.add('on'); $('progl').textContent = 'Emptying the register…'; $('progb').style.width = clamp(R.t / 4, 0, 1) * 100 + '%';
  if (R.t >= 4) {
    $('prog').classList.remove('on'); const [lo, hi] = (SHOP_TYPES[s.type] || {}).cash || [100, 1000], cash = Math.round(rand(Math.max(100, lo), Math.min(1000, hi)));
    G.money += cash; s.robbedAt = G.time; s.robbing = false; G.robbing = null; AU.ok(); toast(`You got ${money(cash)} from the register. Now get out of here.`, 3.5);
  }
}
// ---------- services in the Civic District ----------
const SERVICE_LABEL = { gunstore: 'Liberty Arms — gun counter (+20%)', pawn: 'Lucky Pawn — sell your stuff', rental: 'DriveEasy Rentals — rent a car', police: 'Police front desk', hospital: 'Mercy General — reception', clothing: 'Clothing counter' };
const SERVICES = {
  gunstore(s) { /* sells to anyone, wanted or not */ G.shopMul = 1.2; openArmory(); },
  pawn(s) {
    const offers = INV.slots.map((it, i) => it ? [i, it, Math.round(it.t === 'loot' ? it.value * rand(.45, .6) : it.t === 'gun' ? WMAP[it.id].price * .4 : it.t === 'armor' ? AMAP[it.id].price * .35 : it.t === 'helmet' ? HMAP[it.id].price * .35 : 5)] : null).filter(Boolean);
    const opts = offers.map(([i, it, v]) => [`Sell ${itemName(it)} — ${money(v)}`, () => { INV.slots[i] = null; G.money += v; AU.ok(); SERVICES.pawn(s); }]); opts.push(['Nothing today.', closeUI]);
    dlg('Lucky Pawn', offers.length ? 'Let\'s see what you\'ve got. No questions asked… mostly.' : 'You\'ve got nothing I want. Come back with phones, laptops, jewellery, guns.', opts);
  },
  rental(s) {
    const cars = [['sedan', 'Compact sedan', 90], ['suv', 'SUV', 160], ['van', 'Cargo van', 120], ['interceptor', 'Sports coupe', 420]];
    const opts = cars.map(([t, n, p]) => [`${n} — ${money(p)}/day`, () => { if (G.money < p) { toast('Not enough money.', 2); return; } G.money -= p; closeUI(); const V = makeVehicle(t, pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0xc9a227])); V.hudName = n; V.x = s.cx; V.z = s.z0 - 12; V.h = 0; placeVehicle(V); VEH.push(V); takeCar(V, true); toast(`Your ${n} is ready out front. Old car swapped out.`, 3); }]);
    opts.push(['Just browsing.', closeUI]); dlg('DriveEasy Rentals', `Swap your ride for one of ours. You have ${money(G.money)}.`, opts);
  },
  police(s) {
    const stars = WANTED.stars, recog = stars && !isDisguised();
    if (recog) { closeUI(); say('Desk Sgt.', `That's ${G.name}! Hands up — you're under arrest!`, false, 3); WANTED.lastSeen = G.time; if (!WANTED.hot) { WANTED.hot = true; WANTED.cold = false; goRogue('wanted'); } return; }
    const opts = [];
    if (!G.suvSent && !G.reportedSUV) opts.push(['Report the suspicious black SUV near Helix', () => { G.reportedSUV = true; dlg('Desk Sgt.', 'Noted. We\'ll keep a car closer to the institute — if anything happens, backup will be faster.', [['Thanks.', closeUI]]); }]);
    opts.push(['Report a crime you witnessed', () => dlg('Desk Sgt.', 'Fill in this form and someone will call you. Probably.', [['Okay.', closeUI]])]);
    if (stars && stars <= 2 && !WANTED.hot) opts.push([`Pay your outstanding fines — ${money(750 * stars)}`, () => { if (G.money < 750 * stars) { toast('Not enough money.', 2); return; } G.money -= 750 * stars; Object.assign(WANTED, { stars: 0, hot: false, cold: false, knownLook: null }); toast('Fines paid. Your record is clear.', 3); closeUI(); }]);
    if (stars) opts.push(['Turn yourself in', () => { closeUI(); endGame('lose', { mode: 'arrested', reason: `You walked into the station and turned yourself in for ${WANTED.crime}.` }, 1); }]);
    opts.push(['Ask for directions', () => dlg('Desk Sgt.', 'Hospital\'s two blocks east, gun store\'s next door west. Downtown is north-east.', [['Thanks.', closeUI]])], ['Goodbye.', closeUI]);
    dlg('Police front desk', 'Civic District precinct. How can I help?', opts);
  },
  hospital(s) {
    const wounds = P.wounds ? Object.values(P.wounds).reduce((n, a) => n + a.length, 0) : 0, cost = Math.max(150, Math.round((100 - P.hp) * 12 + wounds * 150 + (P.legInjured ? 400 : 0)));
    if (P.hp >= 100 && !wounds && !P.legInjured) { dlg('Mercy General — reception', 'You look fine to me. Next!', [['Okay.', closeUI]]); return; }
    dlg('Mercy General — reception', `The doctor can patch you up: stitches, X-rays, a splint if needed. That'll be ${money(cost)}.`, [[`Pay ${money(cost)} and get treated`, () => { if (G.money < cost) { toast('Not enough money.', 2); return; } G.money -= cost; P.hp = 100; P.legInjured = false; if (P.wounds) for (const z in P.wounds) P.wounds[z] = []; $('fade').style.opacity = 1; later(1.2, () => { $('fade').style.opacity = 0; toast('Treated. Good as new.', 2.5); }); closeUI(); if (WANTED.stars && !isDisguised()) later(1.5, () => crime(WANTED.stars, WANTED.crime)); }], ['Not now.', closeUI]]);
  },
  clothing(s) { clothesMenu(s); },
};
// ---------- Civic District landmarks ----------
const DISTRICT_SPECIALS = {
  commerce: {
    '0,495': (bx, bz, rec) => { // the big police station: lobby you can enter, garage and lot full of cruisers and SWAT trucks
      const s = makeShop(null, bx - 30, bz - 33, bx + 30, bz - 18, 's', rec, { name: 'CIVIC DISTRICT POLICE — PRECINCT 1', svc: 'police', upper: 14, noShelves: true });
      building(bx - 30, bz - 16, bx + 30, bz + 6, 18, MAT.precast || MAT.f2);
      sbox(bx, -.1, bz + 21, 66, .14, 28, MAT.lot, false, 6); for (let i = 0; i < 9; i++) streetCar(bx - 28 + i * 7, bz + 16, 0, MAT.navy, true); for (let i = 0; i < 4; i++) streetCar(bx - 24 + i * 12, bz + 28, Math.PI, MAT.navy, true);
      sbox(bx, H + 14.2, bz - 10, 14, .2, 14, MAT.concrete, false); sign('H', bx, H + 14.31, bz - 10, 0, 6, 6, '#f2c230', '#141414'); // roof helipad
      DEPOTS.station.x = bx + 34; DEPOTS.station.z = bz - 37;
      sign('POLICE', bx, 10.5, bz - 33.35, Math.PI, 12, 2.2, '#1e3a8a', '#ffffff'); sbox(bx, H + .1, bz - 33.3, 60, .5, .1, MAT.blue, false);
      for (const s2 of [-1, 1]) sgeo(new THREE.BoxGeometry(.5, .25, .25), MAT.blueglow || MAT.blue, bx + s2 * 2.2, 3.3, bz - 33.5);
      sgeo(new THREE.CylinderGeometry(.06, .08, 10, 8), MAT.chrome, bx - 26, 5, bz - 36); { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshStandardMaterial({ map: ctex(128, 80, (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fff' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * .42, h * 7 / 13); }), side: THREE.DoubleSide })); f.position.set(bx - 25.05, 9.3, bz - 36); scene.add(f); }
    },
    '180,495': (bx, bz, rec) => { makeShop(null, bx - 30, bz - 33, bx + 30, bz - 16, 's', rec, { name: 'MERCY GENERAL HOSPITAL', svc: 'hospital', upper: 26, noShelves: true, floor: MAT.tile }); building(bx - 30, bz - 14, bx + 30, bz + 30, 30, MAT.offwhite || MAT.f1); sign('EMERGENCY', bx + 24, 2.8, bz - 33.3, Math.PI, 4, .6, '#c4221c', '#fff'); sign('HOSPITAL', bx, 12, bz - 33.35, Math.PI, 12, 2.2, '#ffffff', '#c4221c'); plane(ctex(128, 128, (x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#c4221c'; x.fillRect(w * .38, w * .12, w * .24, w * .76); x.fillRect(w * .12, w * .38, w * .76, w * .24); }), bx - 9, 12, bz - 33.36, Math.PI, 2.4, 2.4, true); },
    '-90,495': (bx, bz, rec) => { const s = makeShop(null, bx - 16, bz - 33, bx + 6, bz - 18, 's', rec, { name: 'LIBERTY ARMS — GUNS & AMMO', svc: 'gunstore', noShelves: true }); for (let i = 0; i < 6; i++) { const g = gunModel(['akm', 'm4', 'mp5', 'r870', 'hk416', 'vector'][i]).group; g.position.set(bx - 14 + i * 3, 2.2, bz - 18.4); g.rotation.set(0, 0, 0); scene.add(g); } makeShop('clothing', bx + 8, bz - 33, bx + 30, bz - 18, 's', rec, { name: 'Threadline Apparel', svc: 'clothing' }); building(bx - 33, bz - 15, bx + 33, bz + 33, rand(12, 22), MAT.f2); },
    '90,495': (bx, bz, rec) => { makeShop(null, bx - 30, bz - 33, bx - 6, bz - 18, 's', rec, { name: 'LUCKY PAWN', svc: 'pawn' }); makeShop('convenience', bx - 4, bz - 33, bx + 30, bz - 18, 's', rec); building(bx - 33, bz - 15, bx + 33, bz + 33, rand(12, 24), MAT.f4); },
    '-180,495': (bx, bz, rec) => { makeShop(null, bx - 30, bz - 33, bx - 6, bz - 20, 's', rec, { name: 'DRIVEEASY RENTALS', svc: 'rental', noShelves: true }); sbox(bx + 10, -.1, bz, 44, .14, 66, MAT.lot, false, 6); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) parkedCar(bx - 8 + c * 6.4, bz - 22 + r * 14, r % 2 ? Math.PI : 0, rec, false); },
  },
  downtown: {},
  stores: {},
};
for (const [d, x, z] of [['stores', 495, -180], ['commerce', 270, 675]]) DISTRICT_SPECIALS[d][x + ',' + z] = (bx, bz, rec) => { gasStation(bx, bz, rec); building(bx - 33, bz - 33, bx + 33, bz + 4, rand(12, 26), pick([MAT.f1, MAT.f2, MAT.f4, MAT.f6])); };
// six downtown towers (interiors arrive in Phase 4)
const TOWERS = [[495, 495, 'Grand Helix Hotel', 210], [675, 495, 'Meridian Tower', 260], [585, 585, 'Harbor Point Apartments', 180], [765, 675, 'Aster Residences', 230], [495, 765, 'One Kessler Plaza', 240], [855, 855, 'Skyline Lofts', 170]];
// the named tower's entrance: glass doors in a granite surround on the real wall it faces the avenue with, a canopy and its name
function towerEntrance(bx, bz, n, ti) {
  const fz = LIB_LAST ? LIB_LAST[1] : bz - 26, K = typeof KITS !== 'undefined' && KITS.doors.glass, ry = Math.PI; // the door faces -z (TOWER_DEF door is on the south side)
  sbox(bx, 0, fz - .25, 9.4, 3.4, .5, MAT.granite || MAT.precast, false, 2); sbox(bx, 0, fz - .3, 8.2, 2.9, .5, MAT.dark, false); // surround and reveal
  if (K) for (const [hx, sd] of [[-4, 1], [-2, -1], [0, 1], [2, -1]]) { kitLeafStatic(K, 1.98, 2.7, bx + hx + (sd < 0 ? 2 : 0) - (sd < 0 ? 0 : 0), fz - .56, 0, sd); }
  else sbox(bx, 0, fz - .58, 8, 2.8, .06, MAT.glass, false);
  sbox(bx, 3.9, fz - 3, 14, .35, 6, MAT.dark, false); for (const e of [-1, 1]) sbox(bx + e * 6.6, 0, fz - 5.6, .25, 3.9, .25, MAT.steel || MAT.dark, false); // canopy on two posts
  sign(n.toUpperCase(), bx, 4.6, fz - .7, Math.PI, 12, 1, '#13202b', '#f1efe6');
  TOWER_DEF_FRONT[ti] = fz; addInteract(bx, 1.4, fz - 1.8, `Enter ${n}`, () => enterTower(ti), { r: 3.2 });
}
const TOWER_DEF_FRONT = {};
TOWERS.forEach(([x, z, n, h], ti) => DISTRICT_SPECIALS.downtown[x + ',' + z] = (bx, bz, rec) => {
  sbox(bx, -.1, bz, 66, .14, 66, MAT.granite || MAT.concrete, false, 6); LIB_LAST = null; LIB_NAMED = ti; try { building(bx - 26, bz - 26, bx + 26, bz + 26, h, MAT.towers && MAT.towers.length ? MAT.towers[ti % MAT.towers.length] : pick([MAT.f3, MAT.f5])); } finally { LIB_NAMED = null; }
  towerEntrance(bx, bz, n, ti);
  for (let i = 0; i < 4; i++) tree(bx - 30 + i * 20, bz - 34);
});
// ---------- parked cars: some are real vehicles you can steal ----------
function parkedCar(x, z, h, rec, stealable) {
  if (!stealable) { streetCar(x, z, h, pick(MAT.paint), true); return; }
  const V = makeVehicle(pick(['sedan', 'sedan', 'suv', 'van']), pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0x2e5d3b, 0xc9a227, 0xe8e8e6]));
  V.x = x; V.z = z; V.h = h; V.parked = true; placeVehicle(V); if (V.g.parent !== scene) { if (V.g.parent) V.g.parent.remove(V.g); scene.add(V.g); }
  const ax = Math.abs(Math.sin(h)) > .7, hw = ax ? 2.4 : 1.1, hd = ax ? 1.1 : 2.4; V.col = solid(x - hw, 0, z - hd, x + hw, 1.5, z + hd, { car: true, cover: true }); VEH.push(V); if (rec) rec.vehicles.push(V); /* the box follows the way the car is parked */
}
// ---------- car theft: pick the lock, smash the window, or drag the driver out ----------
// any car can be taken: parked cars, cars stopped in traffic, police cars, the robbers' SUV once it's parked, and every
// static parked car in the city (those are swapped for a real car when you act)
const COP_CARS = ['police', 'swat', 'interceptor'];
function carNear() {
  let best = null, bd = 3.4; const scripted = ['suv', 'escape', 'chase', 'jam'].includes(G.phase);
  for (const V of VEH) {
    if (V === PCAR || V.gone || !V.g.visible || ARRIVALS.includes(V) || V === G.heli) continue;
    if (SUVS.includes(V) && (scripted || Math.abs(V.v || 0) > 1)) continue;
    if (V.traffic ? !(V.cur != null && V.cur < 4) : Math.abs(V.v || 0) > 1.5) continue;
    const d = Math.hypot(V.x - P.x, V.z - P.z); if (d < bd) { bd = d; best = V; }
  }
  for (const s of STATIC_CARS) { if (s.taken) continue; const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < bd) { bd = d; best = s; } }
  return best;
}
// swap a static parked car for a real one in the same spot
function realizeCar(s) {
  if (!s.isStatic) return s; s.taken = true; hideTagged(s); const i = STATIC_CARS.indexOf(s); if (i >= 0) STATIC_CARS.splice(i, 1);
  const same = typeof pickVehicleModelSeeded === 'function' && ASSETS.veh ? pickVehicleModelSeeded(s) : null; pickVehicleModel.force = same ? same.name : null; /* the same model you saw parked there */
  const V = makeVehicle(s.type, COP_CARS.includes(s.type) && s.type !== 'interceptor' ? null : s.hex); pickVehicleModel.force = null; V.x = s.x; V.z = s.z; V.h = s.h; V.parked = true; placeVehicle(V);
  if (V.g.parent !== scene) { if (V.g.parent) V.g.parent.remove(V.g); scene.add(V.g); }
  V.cols = s.cols; VEH.push(V); if (s.dist && DIST.built[s.dist]) DIST.built[s.dist].vehicles.push(V);
  return V;
}
function carLabel(V) { if (V.golf) return 'Drive the golf cart'; if (V.owned) return 'Get in'; if (V.traffic) return 'Carjack — drag the driver out'; return COP_CARS.includes(V.type) ? 'Steal the police car' : SUVS.includes(V) ? 'Take the black SUV' : 'Break into this car'; }
function carMenu(V0) {
  if (V0.owned) { takeCar(V0, false, true); return; }
  const V = V0.isStatic ? realizeCar(V0) : V0, opts = [], cop = COP_CARS.includes(V.type);
  if (cop && !V.traffic) { takeCar(V); witnessCrime(3, 'stealing a police car', 30); say('Radio', 'All units, a marked unit has been stolen!', false, 3); return; }
  if (SUVS.includes(V)) { takeCar(V); return; }
  if (V.traffic) opts.push(['Drag the driver out', () => { closeUI(); if (typeof carjackAnim === 'function') carjackAnim(V); else carjack(V); }]);
  else { opts.push(['Pick the lock (quiet, 5 s)', () => { closeUI(); G.picking = { V, t: 0 }; }]); opts.push(['Smash the window (fast, loud)', () => { closeUI(); if (typeof smashWindow === 'function') smashWindow(V); else { witnessCrime(2, 'car theft'); takeCar(V); } }]); }
  opts.push(['Leave it.', closeUI]); dlg('Vehicle', V.traffic ? 'Someone is behind the wheel.' : 'Locked. Nobody around… probably.', opts);
}
function pickTick(dt) {
  const R = G.picking; if (!R) return; const V = R.V;
  if (Math.hypot(V.x - P.x, V.z - P.z) > 3.5 || !P.alive || P.inCar || G.arrest || V.gone) { G.picking = null; $('prog').classList.remove('on'); return; }
  R.t += dt; $('prog').classList.add('on'); $('progl').textContent = 'Picking the lock…'; $('progb').style.width = clamp(R.t / 5, 0, 1) * 100 + '%';
  if (R.t >= 5) { $('prog').classList.remove('on'); G.picking = null; witnessCrime(2, 'car theft', 12); takeCar(V); }
}
function carjack(V) {
  const i = TRAFFIC.indexOf(V); if (i >= 0) TRAFFIC.splice(i, 1); V.traffic = false;
  const a = spawnActor({ look: 'civilian', name: 'Driver', team: 'civ', role: 'civ', y: V.y || 0, x: V.x + Math.cos(V.h) * 1.4, z: V.z - Math.sin(V.h) * 1.4, h: V.h + Math.PI / 2, hp: 60, speed: 3.4, app: { fem: Math.random() < .4 } });
  a.fleeing = true; a.home = null; say('Driver', pick(['Hey! That\'s my car!', 'Help! Somebody help!', 'Take it, just don\'t hurt me!']), false, 2.5);
  crime(4, 'carjacking'); takeCar(V);
}
function takeCar(V, rented, quiet) {
  if (V.col) V.col.off = true; if (V.cols) for (const b of V.cols) b.off = true; V.parked = false; V.traffic = false; const j = TRAFFIC.indexOf(V); if (j >= 0) TRAFFIC.splice(j, 1);
  for (const arr of [PURSUERS, BACKUP_CARS, CONVOY]) { const k = arr.indexOf(V); if (k >= 0) arr.splice(k, 1); }
  V.owned = true; V.lightsOn = false;
  const old = PCAR; if (old && old !== V) { old.player = false; old.parked = true; old.col = solid(old.x - 1.1, 0, old.z - 2.4, old.x + 1.1, 1.5, old.z + 2.4, { car: true, cover: true }); if (rented) { scene.remove(old.g); old.gone = true; const k = VEH.indexOf(old); if (k >= 0) VEH.splice(k, 1); } }
  PCAR = V; V.player = true; V.steer = 0; V.v = 0; V.stolen = V.stolen || (!rented && !quiet);
  if (!rented) { P.x = V.x; P.z = V.z; enterCar(); }
}
// a crime only registers if someone sees it
function witnessCrime(level, desc, radius) {
  const R = radius || 30;
  if (typeof copWitness === 'function') { const cw = copWitness(P.x, P.z, R * 2); if (cw) { crime(level, desc); if (cw.patrol) patrolEngage(cw, `Patrol unit witnessed ${desc}. Pursuing!`); return true; } }
  /* ordinary people who saw it: some of them pull out a phone and call it in; the police hear about it a few seconds later (unless you stop them) */
  const saw = []; for (const a of ACTORS) { if (!a.alive || a.gone || a.team === 'robber' || a.downed || a.hostage) continue; const d = Math.hypot(a.x - P.x, a.z - P.z); if (d < R && los(a.x, (a.y || 0) + 1.6, a.z, P.x, (P.y || 0) + 1.4, P.z)) saw.push(a); }
  if (!saw.length) return false;
  if (saw.some(a => a.team === 'guard' || a.team === 'owner' || a.clerk)) { crime(level, desc); return true; } /* staff and guards hit the alarm straight away */
  let calling = 0; for (const a of saw.slice(0, 5)) if (Math.random() < .6 && typeof phoneCall === 'function') { phoneCall(a, level, desc); calling++; }
  if (!calling && typeof phoneCall === 'function' && saw.length >= 3) { phoneCall(saw[0], level, desc); calling++; } /* in a crowd, someone always calls */
  if (typeof phoneCall !== 'function') { crime(level, desc); return true; }
  return calling > 0;
  return false;
}

// store shelving: a gondola unit with rows of brightly packaged products on both faces
const PRODUCT_MATS = [];
function retailShelf(x, z, len) {
  if (!PRODUCT_MATS.length) for (const c of [0xc4221c, 0xf2c230, 0x2a4f8f, 0x12a350, 0xe8e8e6, 0xe07020, 0x6a2a8a, 0x1d1d1d, 0x7ac0e0]) PRODUCT_MATS.push(lam(c, { roughness: .5 }));
  const z0 = z - len / 2;
  sbox(x, 0, z0 + len / 2, .5, 1.75, len, MAT.offwhite, true); sbox(x, 1.75, z0 + len / 2, .9, .06, len, MAT.dark, false);
  for (const lv of [.12, .55, .98, 1.4]) { sbox(x, lv - .03, z0 + len / 2, .95, .03, len, MAT.steel, false);
    for (let p = z0 + .2; p < z0 + len - .2; p += rand(.22, .36)) { const h = rand(.14, .3), m = pick(PRODUCT_MATS); for (const s of [-1, 1]) sbox(x + s * .34, lv, p, .2, h, rand(.12, .22), m, false); } }
}
