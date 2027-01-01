'use strict';
// ======================================================================
//  Real models (Sketchfab — see assets/CREDITS.txt) for the things you touch:
//  - Doors: street entrances (a vintage wooden double door for flats, a glass entry door for offices),
//    interior doors in flats and offices. Leaves are cut out of the model so they swing on real hinges.
//  - Shops: snack aisle shelving you can buy from, glass-door drinks fridges you open, a hardware rack,
//    a payphone (police, ambulance, the Helix lab, a cab) and a real cash register.
//  - Construction sites at the edge of downtown: half-built concrete frames, tower cranes, scaffolding,
//    excavators, concrete mixers, brick pallets and site hoarding.
// ======================================================================
const KITS = { doors: {}, fridge: null };
const DOOR_KIT_DEF = {
  ext: { file: 'door_vintage_double', leaf: /Left[ _]Door/i, open: /(Left|Right)[ _]Door/i, frame: /Frame/i }, /* three.js turns spaces in node names into _ */
  glass: { file: 'door_glass_entry', leaf: /RightDoor_/i, open: /RightDoor_/i, frame: /DoorWindow/i },
  int: { file: 'door_interior_pack', leaf: /D1-Door/i, open: /D1-Door/i, frame: /D1-Frame/i, skip: /Preview|D2-/i, rotY: -Math.PI / 2 },
};
function bakeNamed(root) {
  root.updateMatrixWorld(true); const out = [];
  root.traverse(o => { if (!o.isMesh) return; let nm = o.name || '', q = o.parent; while (q) { nm += ' ' + (q.name || ''); q = q.parent; }
    const src = o.geometry.attributes.normal ? o.geometry : (() => { const q = o.geometry.clone(); q.computeVertexNormals(); return q; })();
    out.push({ g: mergeGeos([[src, o.matrixWorld]]), m: o.material, name: nm }); });
  return out;
}
const kitBox = list => { const b = new THREE.Box3(); for (const p of list) { p.g.computeBoundingBox(); b.union(p.g.boundingBox); } return b; };
function kitMat(m) {
  m.side = THREE.DoubleSide; m.envMapIntensity = .6; m.vertexColors = false; m.vertexTangents = false; /* baked geometry has no tangents: with them on, normal-mapped models shade black */ /* merged geometry carries no vertex colours: the shader would read black */
  if (m.metalness != null && (m.metalnessMap || m.metalness > .5)) { m.metalness = Math.min(m.metalness, .35); m.roughness = Math.max(m.roughness, .35); } // fully metallic surfaces read black without reflections
  if (m.transparent && !(m.opacity < .6 || /glass/i.test(m.name || ''))) { m.transparent = false; m.alphaTest = .4; } // cut-outs stay crisp; real glass (low opacity) stays see-through
  if (m.transparent) { m.depthWrite = false; m.opacity = Math.max(m.opacity, .18); }
  m.needsUpdate = true; return m;
}
// door kit in "door space": the leaf has its hinge on x = 0 and runs to x = 1, bottom y = 0, height 1 (thickness in units of height);
// the frame is centred on the opening, in units of the opening width (x) and leaf height (y, z)
function prepDoorKit(def, root) {
  let parts = bakeNamed(root).filter(p => !(def.skip && def.skip.test(p.name)));
  if (def.rotY) { const R = new THREE.Matrix4().makeRotationY(def.rotY); for (const p of parts) p.g.applyMatrix4(R); }
  const leaf = parts.filter(p => def.leaf.test(p.name)), open = parts.filter(p => def.open.test(p.name)), frame = parts.filter(p => def.frame.test(p.name) && !def.leaf.test(p.name));
  if (!leaf.length) return null;
  const L = kitBox(leaf), O = kitBox(open), Lw = L.max.x - L.min.x, Lh = L.max.y - L.min.y, Ow = O.max.x - O.min.x, oc = (O.min.x + O.max.x) / 2, zc = (L.min.z + L.max.z) / 2;
  const hingeMin = Math.abs(L.min.x - oc) >= Math.abs(L.max.x - oc);
  const Ml = new THREE.Matrix4().makeScale((hingeMin ? 1 : -1) / Lw, 1 / Lh, 1 / Lh).multiply(new THREE.Matrix4().makeTranslation(hingeMin ? -L.min.x : -L.max.x, -L.min.y, -zc));
  const Mf = new THREE.Matrix4().makeScale(1 / Ow, 1 / Lh, 1 / Lh).multiply(new THREE.Matrix4().makeTranslation(-oc, -L.min.y, -zc));
  const K = { leaf: leaf.map(p => ({ geo: fixWinding(p.g.applyMatrix4(Ml), Ml), mat: kitMat(p.m) })), frame: frame.map(p => ({ geo: fixWinding(p.g.applyMatrix4(Mf), Mf), mat: kitMat(p.m) })), double: Ow > Lw * 1.5, leafAspect: Lh / Lw };
  /* the handle belongs at the edge away from the hinge: some models come the other way round */
  { let zm = 0, sx = 0, n = 0; for (const p of K.leaf) { const q = p.geo.attributes.position; for (let i = 0; i < q.count; i++) zm = Math.max(zm, Math.abs(q.getZ(i))); } for (const p of K.leaf) { const q = p.geo.attributes.position; for (let i = 0; i < q.count; i++) if (Math.abs(q.getZ(i)) > zm * .8) { sx += q.getX(i); n++; } } if (n && sx / n < .4) { const X = new THREE.Matrix4().makeTranslation(1, 0, 0).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); for (const p of K.leaf) p.geo = fixWinding(p.geo.applyMatrix4(X), X); K.turned = true; } }
  const F = kitBox(K.frame.map(p => ({ g: p.geo }))); K.frameTop = K.frame.length ? F.max.y : 1; K.frameHalf = K.frame.length ? Math.max(-F.min.x, F.max.x) : .5;
  for (const p of K.leaf) p.geo.computeBoundingSphere();
  return K;
}
function loadKits(gl, start, done) {
  for (const k in DOOR_KIT_DEF) { start(); gl.load('assets/props/' + DOOR_KIT_DEF[k].file + '.glb', g => { try { KITS.doors[k] = prepDoorKit(DOOR_KIT_DEF[k], g.scene); } catch (e) { console.warn('door kit', k, e); } done(); }, undefined, () => done()); }
  start(); gl.load('assets/props/commercial_fridge.glb', g => { try { KITS.fridge = prepFridge(g.scene); } catch (e) { console.warn('fridge', e); } done(); }, undefined, () => done());
}
// a swinging leaf (meshes) of width pw and height H
function kitLeaf(K, pw, H) { const g = new THREE.Group(); for (const p of K.leaf) { const m = new THREE.Mesh(p.geo, p.mat); m.scale.set(pw, H, H); m.castShadow = true; g.add(m); } return g; }
// the same leaf drawn into the unit's static batches (hinge at x,z; sd = +1 opens to the right, -1 mirrored)
function kitLeafStatic(K, pw, H, x, z, ry, sd) { for (const p of K.leaf) sgeo(p.geo, p.mat, x, 0, z, 0, ry, 0, pw * sd, H, H); }
function kitFrameStatic(K, w, H, x, z, ry) { for (const p of K.frame) sgeo(p.geo, p.mat, x, 0, z, 0, ry, 0, w, H, H); }

// ---------------------------------------------------------------- shops
// glass-door drinks fridge: the door is cut out of the model and hinged
function prepFridge(root) {
  const parts = bakeNamed(root), B = kitBox(parts), front = B.min.z;
  const isDoor = p => { p.g.computeBoundingBox(); const b = p.g.boundingBox; return b.min.z < front + .1 && b.max.z - b.min.z < .16 && b.max.y - b.min.y > .3; };
  const isHandle = p => { const b = p.g.boundingBox; return b.max.z < front + .12 && b.max.x - b.min.x < .12 && b.max.y - b.min.y < 1.2 && b.max.z - b.min.z < .1; };
  for (const p of parts) p.g.computeBoundingBox();
  const door = parts.filter(p => isDoor(p) || isHandle(p)), body = parts.filter(p => !door.includes(p)), D = kitBox(door);
  const T = new THREE.Matrix4().makeTranslation(-(B.min.x + B.max.x) / 2, -B.min.y, -(B.min.z + B.max.z) / 2); // body centred, on the floor, front toward -z
  const hx = D.min.x - (B.min.x + B.max.x) / 2, hz = front - (B.min.z + B.max.z) / 2, Td = new THREE.Matrix4().makeTranslation(-D.min.x, -B.min.y, -front);
  const mk = (list, M) => { const by = new Map(); for (const p of list) (by.get(p.m) || by.set(p.m, []).get(p.m)).push([p.g, M]); return [...by].map(([m, l]) => ({ geo: mergeGeos(l), mat: kitMat(m) })); }; /* one geometry per material */
  return { body: mk(body, T), door: mk(door, Td), w: B.max.x - B.min.x, h: B.max.y - B.min.y, d: B.max.z - B.min.z, hinge: [hx, hz] };
}
const SHOP_FOOD = { chips: ['Bag of chips', 3, 4], candy: ['Candy bar', 2, 4], jerky: ['Beef jerky', 6, 8], cookies: ['Cookies', 4, 5], nuts: ['Trail mix', 5, 6] };
const SHOP_DRINKS = { soda: ['Fizz cola', 3, 6], water: ['Bottled water', 2, 3], energy: ['Energy drink', 4, 4], icedtea: ['Iced tea', 3, 4], milk: ['Chocolate milk', 3, 5] };
const TOOLS = {
  crowbar: { name: 'Crowbar', price: 28, wt: 1.6, note: 'Pry open locked or jammed doors (faster than picking, quieter than kicking).' },
  lockpicks: { name: 'Lock-pick set', price: 45, wt: .1, note: 'Picking locks takes half the time.' },
  flashlight: { name: 'Flashlight', price: 18, wt: .3, note: 'Press L to switch it on or off.' },
  tape: { name: 'Duct tape', price: 6, wt: .25, note: 'Tie up a hostage so they stay put.' },
  bandage: { name: 'Bandage roll', price: 8, wt: .1, note: 'Stops bleeding and gives back 12 health.' },
};
const hasTool = id => INV.slots.some(it => it && it.t === 'tool' && it.id === id);
// one fridge: static body (batched), a hinged door you open with E, and drinks to buy while it's open
function shopFridge(x, z, ry, shop, rec) {
  const F = KITS.fridge; if (!F) return false;
  for (const p of F.body) sgeo(p.geo, p.mat, x, 0, z, 0, ry, 0, 1, 1, 1);
  const c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const piv = new THREE.Group(), [hx, hz] = W(F.hinge[0], F.hinge[1]); piv.position.set(hx, 0, hz); piv.rotation.y = ry;
  for (const p of F.door) { const m = new THREE.Mesh(p.geo, p.mat); piv.add(m); } /* door parts are merged per material in prepFridge */
  scene.add(piv); const fr = { piv, ry, open: 0, target: 0, hold: 0 }; (KITS.fridges = KITS.fridges || []).push(fr);
  solid(...(() => { const [a, b] = W(-F.w / 2, -F.d / 2), [e, f] = W(F.w / 2, F.d / 2); return [Math.min(a, e), 0, Math.min(b, f), Math.max(a, e), F.h, Math.max(b, f)]; })());
  const [ix, iz] = W(0, -F.d / 2 - .45);
  addInteract(ix, 1.2, iz, '', () => { if (fr.open < .5) { fr.target = 1; fr.hold = 9; AU.tone(140, .2, 'sine', .04); later(.4, () => drinksMenu(shop, fr)); } else drinksMenu(shop, fr); }, { r: 1.6, dyn: () => fr.open < .5 ? 'Open the fridge' : 'Take a drink' });
  return true;
}
function fridgeTick(dt) {
  if (!KITS.fridges) return;
  for (let i = KITS.fridges.length - 1; i >= 0; i--) { const f = KITS.fridges[i]; if (!f.piv.parent) { KITS.fridges.splice(i, 1); continue; }
    if (f.target) { f.hold -= dt; if (f.hold <= 0) { f.target = 0; AU.tone(90, .08, 'square', .03); } }
    const want = f.target ? 1 : 0; if (Math.abs(f.open - want) > .001) { f.open += clamp(want - f.open, -dt * 1.6, dt * 1.6); f.piv.rotation.y = f.ry + f.open * 1.75; } }
}
// pay at the counter for what you take (or walk out with it…)
function takeGoods(shop, name, price, item) {
  if (!INV.add(item)) return false;
  if (shop && shop.clerk && shop.clerk.alive && !shop.clerk.gone && G.money >= price) { G.money -= price; AU.tone(1320, .06, 'sine', .08); toast(`${name} — ${money(price)} (paid at the till).`, 1.8); }
  else { toast(`You pocket the ${name.toLowerCase()} without paying.`, 2); if (shop && typeof witnessCrime === 'function') witnessCrime(1, 'shoplifting', 14); }
  return true;
}
function drinksMenu(shop, fr) {
  if (fr) fr.hold = 9;
  const opts = Object.entries(SHOP_DRINKS).map(([k, [n, p]]) => [`${n} — ${money(p)}`, () => { closeUI(); takeGoods(shop, n, p, { t: 'food', id: 'shop_' + k }); }]);
  opts.push(['Close the fridge', () => { closeUI(); if (fr) { fr.hold = 0; } }]); dlg('Drinks fridge', `Cold drinks behind the glass. You have ${money(G.money)}.`, opts);
}
function snackMenu(shop) {
  const opts = Object.entries(SHOP_FOOD).map(([k, [n, p]]) => [`${n} — ${money(p)}`, () => { closeUI(); takeGoods(shop, n, p, { t: 'food', id: 'shop_' + k }); }]);
  opts.push(['Keep browsing', closeUI]); dlg('Snack aisle', `Chips, candy, jerky and cookies. You have ${money(G.money)}.`, opts);
}
function toolMenu(shop) {
  const opts = Object.entries(TOOLS).map(([k, T]) => [`${T.name} — ${money(T.price)}  (${T.note})`, () => { closeUI(); takeGoods(shop, T.name, T.price, { t: 'tool', id: k }); }]);
  opts.push(['Keep browsing', closeUI]); dlg('Hardware & essentials', `Tools on pegboard hooks. You have ${money(G.money)}.`, opts);
}
// FOOD entries for what the shops sell (eaten from the inventory like the café's)
for (const [k, [n, , hp]] of Object.entries(SHOP_FOOD)) FOOD['shop_' + k] = { name: n, price: 0, hp, t: 1.6, msg: `${n}. +${hp} health.`, snd: 'eat', model: 'plate' };
for (const [k, [n, , hp]] of Object.entries(SHOP_DRINKS)) FOOD['shop_' + k] = { name: n, price: 0, hp, t: 1.4, msg: `${n}. +${hp} health.`, snd: 'can', model: 'can' };
// the shop's fittings: called by makeShop for grocery-type shops in place of the old box shelves and fridges
function furnishGroceryShop(shop, x0, z0, x1, z1, regX, counterZ) {
  const w = x1 - x0, d = z1 - z0; let placed = false;
  // snack aisles: pairs of shelf units back to back, each pair an aisle you can buy from
  const S = ASSETS.props.snackshelf;
  if (S) {
    const sz = S.size, len = sz.z, rows = Math.max(1, Math.floor((w - 5) / 3.4)), z0a = z0 + 2.6, aisleLen = Math.min(d - 7.5, 8), n = Math.max(1, Math.floor(aisleLen / len));
    for (let i = 0; i < rows; i++) { const sx = x0 + 2.8 + i * 3.4; if (sx + 1 > regX - 1.2 && sx - 1 < regX + 3.6 && counterZ < z0a + aisleLen + 1) continue;
      for (let k = 0; k < n; k++) { const pz = z0a + len / 2 + k * len; for (const s of [-1, 1]) placeProp('snackshelf', sx + s * (sz.x / 2 + .02), 0, pz, s > 0 ? 0 : Math.PI); }
      solid(sx - sz.x - .05, 0, z0a, sx + sz.x + .05, sz.y, z0a + n * len, { cover: true });
      const tool = i === rows - 1 && rows > 1; // the last aisle is hardware
      if (tool) sign('HARDWARE', sx, sz.y + .35, z0a + n * len / 2, Math.PI / 2, 1.6, .3, '#1d2a36', '#ffd36a');
      for (const s of [-1, 1]) addInteract(sx + s * (sz.x + .5), 1.2, z0a + n * len / 2, '', () => tool ? toolMenu(shop) : snackMenu(shop), { r: Math.max(2, n * len / 2), dyn: () => tool ? 'Browse tools' : 'Browse snacks' });
      placed = true; }
  }
  // drinks fridges along the back wall (doors open)
  if (KITS.fridge) { const fw = KITS.fridge.w + .04, n = Math.min(5, Math.floor((w - 1.5) / fw)); /* a bank of up to 5 fridges, not a whole wall */ for (let i = 0; i < n; i++) { const fx = x0 + .8 + fw / 2 + i * fw; if (fx > regX - 1.2 && fx < regX + 3.8) continue; shopFridge(fx, z1 - KITS.fridge.d / 2 - .08, 0, shop); } placed = true; }
  return placed;
}
// a payphone on the wall by the door: police, ambulance, the Helix lab, a cab
function payphone(x, y, z, ry) {
  placeProp('payphone', x, y, z, ry); if (!y) solid(x - .3, 0, z - .3, x + .3, 2, z + .3);
  addInteract(x - Math.sin(ry) * -.4, 1.4, z - Math.cos(ry) * -.4, '', phoneMenu, { r: 1.6, dyn: () => 'Use the payphone' });
}
function phoneMenu() {
  const cost = .5, pay = () => { if (G.money < cost) { toast('You need 50¢ for the phone.', 2); return false; } G.money -= cost; AU.tone(700, .05, 'sine', .05); return true; };
  dlg('Payphone', 'Drop 50¢ in. Who do you call?', [
    ['911 — Police (report a crime or turn yourself in)', () => { closeUI(); call911(); }],
    ['911 — Ambulance (send paramedics here)', () => { closeUI(); callAmbulance(); }],
    ['Helix Institute front desk', () => { closeUI(); if (!pay()) return; callLab(); }],
    ['City Cab Co. (a cab to anywhere, $20)', () => { closeUI(); if (!pay()) return; callCab(); }],
    ['Hang up', closeUI]]);
}
function call911() {
  AU.tone(440, .3, 'sine', .04);
  if (WANTED.hot || WANTED.cold) { dlg('911 — Police', `"911, what's your emergency?"`, [
    ['"This is ' + G.name + '. I want to turn myself in."', () => { closeUI(); say('Dispatch', `Stay where you are, ${G.name}. Units are on the way. Keep your hands where we can see them.`, true, 4); const p = playerWorldPos(); dispatchCar(p[0], p[1], { crew: 2 }); G.turnIn = G.time; }],
    ['Hang up', closeUI]]); return; }
  dlg('911 — Police', `"911, what's your emergency?"`, [
    ['"There\'s been a crime here."', () => { closeUI(); say('Dispatch', 'We\'re sending a patrol car to your location.', true, 3); const p = playerWorldPos(); dispatchCar(p[0], p[1], { crew: 2 }); }],
    ['Prank call', () => { closeUI(); say('Dispatch', 'Calling 911 for no reason is a crime, caller. This line is recorded.', true, 3); if (Math.random() < .3) crime(1, 'a hoax 911 call'); }],
    ['Hang up', closeUI]]);
}
function callAmbulance() {
  say('Dispatch', 'Paramedics are on their way. Stay on the line if you can.', true, 3);
  const p = playerWorldPos(), g0 = G;
  later(rand(25, 40), () => { if (G !== g0 || G.ended || !P.alive) return;
    const near = Math.hypot(P.x - p[0], P.z - p[1]) < 30;
    if (!near) { say('Paramedic', 'Dispatch, nobody at the scene. Returning to Mercy General.', true, 3); return; }
    const cost = P.hp < 60 ? 450 : 180; P.hp = Math.min(100, P.hp + 50); P.legInjured = false; if (P.wounds) for (const z in P.wounds) P.wounds[z] = []; P.armWound = 0; G.money = Math.max(0, G.money - cost);
    toast(`Paramedics patched you up (+50 health). The bill: ${money(cost)}.`, 4); say('Paramedic', 'Hold still… okay, you\'re good to walk. Take it easy.', false, 3); });
}
function callLab() {
  const lines = WANTED.hot ? [`"Helix Institute… ${G.name}? Security has been told not to talk to you. Hand yourself in."`] : G.raidDone ? ['"Helix Institute. All visits are suspended pending the investigation. Please hold… *click*"'] : [`"Helix front desk. Oh — ${G.name}, your shift's on the board. Whitfield wants you on your rounds."`, '"Helix Institute, how can I direct your call? …I\'m sorry, Dr. Ramirez is in the containment wing."'];
  dlg('Helix Institute', pick(lines), [['Hang up', closeUI]]);
}
function callCab() {
  const dest = TP_SPOTS && TP_SPOTS.length ? TP_SPOTS.filter(t => !/lab|vault|reactor/i.test(t[0])).slice(0, 8) : [];
  if (!dest.length) { toast('No cabs are running.', 2); return; }
  dlg('City Cab Co.', '"City Cab, where to? Flat fare $20."', dest.map(t => [t[0], () => { closeUI(); if (G.money < 20) { toast('Not enough money for the cab.', 2); return; } if (WANTED.hot) { toast('"Sorry, we don\'t pick up near police activity." *click*', 3); return; }
    G.money -= 20; $('fade').style.opacity = 1; later(1.2, () => { exitInteriorNow(); P.x = t[1]; P.z = t[2]; P.y = t[3]; P.vy = 0; freeSpot(P); $('fade').style.opacity = 0; toast(`The cab drops you at ${t[0]}.`, 2.5); }); }]).concat([['Never mind', closeUI]]));
}

// ---------------------------------------------------------------- construction sites
// a half-built concrete-frame tower with a tower crane, scaffolding, plant and materials, behind site hoarding
function constructionSite(x0, z0, x1, z1, faceNx, faceNz) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  sbox(cx, -.12, cz, w, .14, d, MAT.lot, false, 6); MAPR.push([x0, z0, x1, z1, '#6a6458']);
  // the frame: slabs and columns; the top floors are still bare columns with rebar
  const fx0 = x0 + 6, fx1 = x1 - 6, fz0 = z0 + 6, fz1 = z1 - 6, fw = fx1 - fx0, fd = fz1 - fz0; if (fw < 10 || fd < 10) return;
  const floors = Math.floor(rand(8, 26)), FH = 3.7, slabs = floors - Math.floor(rand(1, 3)), clad = Math.floor(rand(0, slabs * .45));
  const cols = Math.max(2, Math.round(fw / 6.5)), rows = Math.max(2, Math.round(fd / 6.5)), conc = MAT.concrete;
  for (let f = 0; f < floors; f++) {
    const y = f * FH;
    if (f > 0 && f <= slabs) sbox((fx0 + fx1) / 2, y - .3, (fz0 + fz1) / 2, fw + .6, .3, fd + .6, conc, false, 4);
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) { const px = fx0 + fw * i / cols, pz = fz0 + fd * j / rows; sbox(px, y, pz, .55, FH - .3, .55, conc, f === 0 ? true : false, 2);
      if (f === floors - 1) for (const [ox, oz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) sbox(px + ox, y + FH - .3, pz + oz, .03, 1.1, .03, MAT.dark, false); }
    if (f > 0 && f <= clad) { // finished floors: curtain-wall glass on the street side
      const m = MAT.glass; if (faceNz) sbox((fx0 + fx1) / 2, y, faceNz < 0 ? fz0 - .32 : fz1 + .32, fw + .6, FH - .3, .06, m, false, 4); else sbox(faceNx < 0 ? fx0 - .32 : fx1 + .32, y, (fz0 + fz1) / 2, .06, FH - .3, fd + .6, m, false, 4); }
    if (f > 0 && f <= slabs && f % 2 === 0) for (const s of [-1, 1]) sbox(s < 0 ? fx0 : fx1, y + .9, (fz0 + fz1) / 2, .05, .05, fd, MAT.yellow, false); // edge-protection rails
  }
  sbox((fx0 + fx1) / 2, 0, (fz0 + fz1) / 2, fw * .3, slabs * FH, fd * .25, conc, true, 4); // the lift/stair core goes up first
  solid(fx0 - .3, FH - .3, fz0 - .3, fx1 + .3, slabs * FH, fz1 + .3); // upper floors: off-limits
  const topH = floors * FH;
  if (LOD_REC) LOD_REC.push([+((fx0 + fx1) / 2).toFixed(1), 0, +((fz0 + fz1) / 2).toFixed(1), +fw.toFixed(1), +(slabs * FH).toFixed(1), +fd.toFixed(1), 'concrete', 4, 0]);
  // tower crane beside the frame, jib over the site
  const C = ASSETS.props.crane;
  if (C) { const s = (topH + 18) / C.size.y, crx = faceNx ? (faceNx < 0 ? fx1 + 3.5 : fx0 - 3.5) : rand(fx0, fx1), crz = faceNz ? (faceNz < 0 ? fz1 + 3.5 : fz0 - 3.5) : rand(fz0, fz1);
    placeProp('crane', crx, 0, crz, rand(0, TAU), s); solid(crx - 1.4, 0, crz - 1.4, crx + 1.4, topH + 18, crz + 1.4); }
  // scaffolding up the street face
  const SC = ASSETS.props.scaffold;
  if (SC) { const sw = SC.size.x, sh = SC.size.y, along = faceNz ? fw : fd, n = Math.max(1, Math.floor(along / sw)), lv = Math.min(4, Math.max(1, Math.floor(clad * FH / sh) || 2));
    for (let i = 0; i < n; i++) for (let l = 0; l < lv; l++) { const u = (i + .5) * sw - along / 2;
      if (faceNz) placeProp('scaffold', (fx0 + fx1) / 2 + u, l * sh, faceNz < 0 ? fz0 - SC.size.z / 2 - .5 : fz1 + SC.size.z / 2 + .5, faceNz < 0 ? 0 : Math.PI);
      else placeProp('scaffold', faceNx < 0 ? fx0 - SC.size.z / 2 - .5 : fx1 + SC.size.z / 2 + .5, l * sh, (fz0 + fz1) / 2 + u, faceNx < 0 ? -Math.PI / 2 : Math.PI / 2); } }
  // plant and materials in the yard between the hoarding and the frame
  const yard = (k) => faceNz ? [rand(x0 + 4, x1 - 4), faceNz < 0 ? z0 + 3 + k : z1 - 3 - k] : [faceNx < 0 ? x0 + 3 + k : x1 - 3 - k, rand(z0 + 4, z1 - 4)];
  const ry = Math.atan2(faceNx, faceNz) + Math.PI / 2;
  if (ASSETS.props.excavator) { const [ex, ez] = yard(1.5); placeProp('excavator', ex, 0, ez, ry + rand(-.6, .6)); solid(ex - 2.2, 0, ez - 2.2, ex + 2.2, 3, ez + 2.2, { cover: true }); }
  if (ASSETS.props.mixer && Math.random() < .7) { const [mx, mz] = yard(1.8); placeProp('mixer', mx, 0, mz, ry); solid(mx - 2, 0, mz - 2, mx + 2, 3.4, mz + 2, { cover: true }); }
  if (ASSETS.props.bricks) for (let i = 0; i < 3; i++) { const [bx, bz] = yard(.8); placeProp('bricks', bx, 0, bz, rand(0, 3)); solid(bx - .7, 0, bz - .7, bx + .7, 1, bz + .7, { cover: true }); }
  // hoarding along the street (plywood with a site sign), with a gate
  const hz = faceNz ? (faceNz < 0 ? z0 + .3 : z1 - .3) : null, hx = faceNx ? (faceNx < 0 ? x0 + .3 : x1 - .3) : null, len = faceNz ? w : d;
  for (let u = -len / 2 + 1.2; u < len / 2 - 1; u += 2.44) { if (Math.abs(u) < 3) continue; // gate gap
    if (faceNz) sbox(cx + u, 0, hz, 2.42, 2.4, .05, MAT.wood, true, 1); else sbox(hx, 0, cz + u, .05, 2.4, 2.42, MAT.wood, true, 1); }
  const ryS = Math.atan2(faceNx, faceNz);
  sign('SITE SAFETY — HARD HATS MUST BE WORN', faceNz ? cx - 6 : hx + faceNx * .05, 1.6, faceNz ? hz + faceNz * .05 : cz - 6, ryS, 3.2, .5, '#1f4a8a', '#ffffff');
  sign(pick(['MERIDIAN TOWER II — NOW LEASING 2027', 'THE HALCYON — 42 LUXURY RESIDENCES', 'HARBOR POINT PHASE 3', 'ASTER CENTRAL — OFFICES & RETAIL']), faceNz ? cx + 6 : hx + faceNx * .05, 1.5, faceNz ? hz + faceNz * .05 : cz + 6, ryS, 4, .7, '#13202b', '#e8c15a');
}

// ---------------------------------------------------------------- tools in use
function startPry(d) { if (G.doorPick || G.kickDoor || G.pry) return; G.pry = { d, t: 0 }; AU.tone(180, .1, 'square', .05); }
function pryTick(dt) {
  const R = G.pry; if (!R) return; const d = R.d;
  if (Math.hypot(d.x - P.x, d.z - P.z) > 2.6 || !P.alive || P.inCar || KEYS.KeyW || KEYS.KeyS) { G.pry = null; $('prog').classList.remove('on'); return; }
  R.t += dt; lookToward(doorHandle(d), dt, 5); P.kick = (P.kick || 0) + Math.sin(R.t * 9) * .002;
  $('prog').classList.add('on'); $('progl').textContent = 'Prying the door with the crowbar…'; $('progb').style.width = clamp(R.t / 3, 0, 1) * 100 + '%';
  if (Math.random() < dt * 3) AU.tone(rand(90, 160), .06, 'sawtooth', .05);
  if (R.t >= 3) { G.pry = null; $('prog').classList.remove('on'); AU.tone(300, .08, 'square', .2); AU.tone(90, .25, 'square', .25, .05); if (d.room && typeof breakIn === 'function') breakIn(d, true); else { d.locked = false; openDoor(d, P.x, P.z, 999); } }
}
let FLASH = null;
function toggleFlashlight() {
  if (!FLASH) { FLASH = new THREE.SpotLight(0xfff1d8, 0, 28, .42, .45, 1.6); FLASH.target = new THREE.Object3D(); scene.add(FLASH); scene.add(FLASH.target); }
  FLASH.on = !FLASH.on; FLASH.intensity = FLASH.on ? 2.4 : 0; AU.tone(FLASH.on ? 1800 : 1200, .03, 'square', .04); toast(FLASH.on ? 'Flashlight on.' : 'Flashlight off.', 1);
}
addEventListener('keydown', e => { if (e.code === 'KeyL' && typeof playing === 'function' && playing() && hasTool('flashlight')) toggleFlashlight(); });
function kitsTick(dt) {
  /* talk prompts that belong to a person (the super, the doorman) go where that person is; none if they're gone */
  for (const it of INTERACTS) if (it.follow) { const a = it.follow; if (a.gone || a.dead || a.hp <= 0) { it.x = 1e6; continue; } const d = Math.hypot(a.x - it.x, a.z - it.z); if (d > .05) { it.x = a.x; it.z = a.z; it.y = (a.y || 0) + 1.3; } }
  fridgeTick(dt); pryTick(dt);
  if (FLASH && FLASH.on) { if (FLASH.parent !== scene) scene.add(FLASH, FLASH.target); FLASH.position.copy(camera.position); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); FLASH.target.position.copy(camera.position).addScaledVector(f, 10); }
}
