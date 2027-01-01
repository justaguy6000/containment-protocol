'use strict';
// ======================================================================
//  BEH — the Market District's supermarket (about half the size of a real one: 50 × 40 m).
//  Bright, clean store in blue branding: produce up front, numbered aisles under big hanging
//  category signs, fridges and freezers along the back wall, deli/meat counter at the back corner,
//  a row of checkouts by the doors. You can buy snacks and drinks at any open checkout and eat them.
//  The fresh meat and produce are taped off (supplier recall), and so are the shopping carts.
//  Shoppers wander the aisles, stop at the shelves, and go on.
//  Shelf stock is painted onto the shelf faces (rows of boxes, cans and bottles) — a full store's
//  worth of products as real boxes would be a million triangles.
// ======================================================================
const BEH = { blue: '#1f4fa8', dark: '#173a7a', light: '#e9f0fb', shops: [] };
SHOP_TYPES.supermarket = { names: ['BEH'], col: BEH.blue, cash: [400, 1400], items: [
  ['Potato chips', 3, 'eat', 3], ['Chocolate bar', 2, 'eat', 3], ['Granola bar', 2, 'eat', 4], ['Trail mix', 5, 'eat', 6], ['Chocolate chip cookies', 4, 'eat', 5],
  ['Crackers', 3, 'eat', 4], ['Fruit cup', 3, 'eat', 5], ['Yogurt', 2, 'eat', 4], ['Bagged pretzels', 3, 'eat', 3], ['Peanut butter crackers', 2, 'eat', 4],
  ['Bottled water', 1, 'food', 'water'], ['Fizz cola', 2, 'food', 'soda'], ['Orange juice', 4, 'food', 'water'], ['Energy drink', 3, 'food', 'coffee'], ['Iced coffee', 3, 'food', 'coffee']] };

/* what the supermarket and the bank are clad in; in MAT so that their far-away versions can use the same */
function landmarkMats() {
  if (MAT.behW) return; MAT.behW = new THREE.MeshStandardMaterial({ color: 0xeef0ee, roughness: .55, metalness: .1 }); MAT.behB = new THREE.MeshStandardMaterial({ color: 0x1f4fa8, roughness: .5 }); MAT.bankStone = new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: .8 });
}
{ const _k = lodMatKey, _m = lodMat; lodMatKey = function (m) { landmarkMats(); return _k(m); }; lodMat = function (k) { landmarkMats(); return _m(k); }; }

/* stock painted on canvas: rows of packaging, different per category */
const _behTex = {};
function behStockTex(kind) {
  if (_behTex[kind]) return _behTex[kind];
  const pal = { snacks: ['#e8c21c', '#d63a2a', '#1b7f3a', '#2a5ab5', '#f07a1a', '#7a2aa0'], cereal: ['#f2c230', '#c4221c', '#2a4f8f', '#e07020', '#12a350', '#fff4d6'], drinks: ['#c4221c', '#1d1d1d', '#2a7fd0', '#f2f2f2', '#12a350', '#f0a000'],
    candy: ['#e0307a', '#7a2aa0', '#f2c230', '#2aa0d0', '#c4221c', '#2a2a2a'], canned: ['#b9b9b9', '#c4221c', '#2a4f8f', '#e0a020', '#12a350', '#f2f2f2'], household: ['#2a7fd0', '#12a350', '#f2f2f2', '#e8c21c', '#7a2aa0', '#1d1d1d'] }[kind] || ['#888', '#aaa', '#ccc'];
  const t = ctex(512, 256, (x, w, h) => {
    x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) { const y0 = row * 64; x.fillStyle = '#c9ced4'; x.fillRect(0, y0 + 58, w, 6); /* shelf lip */
      let px = 2; while (px < w - 4) {
        const c = pal[Math.floor(Math.random() * pal.length)], tall = kind === 'drinks' || kind === 'canned' ? 0 : Math.random() < .5, pw = kind === 'drinks' ? 14 : kind === 'canned' ? 18 : rand(16, 30), ph = kind === 'drinks' ? 46 : kind === 'canned' ? 26 : tall ? rand(38, 52) : rand(24, 36);
        const n = Math.floor(rand(2, 5)); for (let k = 0; k < n && px < w - 4; k++) { const y = y0 + 58 - ph;
          if (kind === 'drinks') { x.fillStyle = c; x.fillRect(px + 3, y + 10, pw - 6, ph - 10); x.fillRect(px + 5, y, pw - 10, 12); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(px + 3, y + 22, pw - 6, 8); }
          else if (kind === 'canned') { x.fillStyle = '#9aa0a6'; x.fillRect(px, y, pw - 2, ph); x.fillStyle = c; x.fillRect(px, y + 5, pw - 2, ph - 10); }
          else { x.fillStyle = c; x.fillRect(px, y, pw - 2, ph); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(px + 3, y + ph * .3, pw - 8, ph * .22); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px + pw - 4, y, 2, ph); }
          px += pw; }
        px += 3; } }
  }); t.anisotropy = 4; return _behTex[kind] = new THREE.MeshStandardMaterial({ map: t, roughness: .6 });
}
/* a gondola shelf run along z with painted stock on both faces */
function behShelf(x, z0, z1, kind) {
  const L = z1 - z0, cz = (z0 + z1) / 2, H2 = 1.9;
  sbox(x, 0, cz, .9, .12, L, MAT.dark, false); sbox(x, 0, cz, .12, H2, L, MAT.offwhite, true); sbox(x, H2, cz, .95, .05, L, MAT.offwhite, false);
  /* real shelf boards on both sides (so it has depth from any angle) and solid end panels */
  for (const lv of [.12, .55, .98, 1.41]) for (const s of [-1, 1]) sbox(x + s * .24, lv, cz, .42, .03, L - .1, MAT.offwhite, false);
  for (const ez of [z0 + .03, z1 - .03]) sbox(x, 0, ez, .95, H2 + .05, .06, BEH.endMat || (BEH.endMat = new THREE.MeshStandardMaterial({ color: 0x1f4fa8, roughness: .5 })), false);
  /* end caps: a promo display of real boxes at each end */
  for (const [ez, sg] of [[z0 - .35, -1], [z1 + .35, 1]]) { sbox(x, 0, ez, .9, .5, .6, MAT.offwhite, false);
    for (let k = 0; k < 6; k++) { const bw = .22, col = k % 3, row = Math.floor(k / 3); sbox(x - .25 + col * .25, .5 + row * .28, ez, bw, .26, .32, pick(PRODUCT_MATS.length ? PRODUCT_MATS : [MAT.red || MAT.white]), false); } }
  if (!PRODUCT_MATS.length) for (const c of [0xc4221c, 0xf2c230, 0x2a4f8f, 0x12a350, 0xe8e8e6, 0xe07020, 0x6a2a8a, 0x1d1d1d, 0x7ac0e0]) PRODUCT_MATS.push(lam(c, { roughness: .5 }));
  const m = behStockTex(kind); for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(L - .2, H2 - .2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 3.2); sgeo(g, m, x + s * .3, .12 + (H2 - .2) / 2, cz, 0, s * Math.PI / 2, 0); } /* the stock sits back on the boards, not flush with the front */
  for (const s of [-1, 1]) for (let z = z0 + 1; z < z1; z += 1.6) sbox(x + s * .3, .12, z, .02, H2 - .2, .02, MAT.steel, false); /* uprights */
}
function behSign(text, x, y, z, ry, w, sub) { sign(text, x, y, z, ry, w, .62, BEH.blue, '#ffffff', sub); }
function cautionTape(pts, y) { /* yellow tape between posts */ for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); sgeo(new THREE.BoxGeometry(L, .08, .01), MAT.hazard || MAT.yellow, (ax + bx) / 2, y || .95, (az + bz) / 2, 0, Math.atan2(-(bz - az), bx - ax), 0); }
  for (const [px, pz] of pts) { sgeo(new THREE.CylinderGeometry(.03, .03, 1, 8), MAT.chrome || MAT.steel, px, .5, pz); sgeo(new THREE.CylinderGeometry(.16, .16, .04, 12), MAT.dark, px, .02, pz); } }
function noticeBoard(lines, x, z, ry, w) {
  const t = ctex(512, 360, (c, W, Hh) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#c4221c'; c.fillRect(0, 0, W, 56); c.fillStyle = '#fff'; c.font = '800 34px Barlow, Arial'; c.textAlign = 'center'; c.fillText(lines[0], W / 2, 40);
    c.fillStyle = '#1d1d1d'; c.font = '500 23px Barlow, Arial'; let y = 96; for (const ln of lines.slice(1)) { for (const part of wrapLine(c, ln, W - 50)) { c.fillText(part, W / 2, y); y += 31; } y += 10; }
    c.fillStyle = BEH.blue; c.font = '800 26px Barlow, Arial'; c.fillText('— BEH Store Management', W / 2, Hh - 22); });
  const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); sgeo(new THREE.PlaneGeometry(w, w * .7), m, x, 1.55, z, 0, ry, 0);
  sgeo(new THREE.BoxGeometry(w + .1, w * .7 + .1, .04), MAT.dark, x - Math.sin(ry) * .03, 1.55, z - Math.cos(ry) * .03, 0, ry, 0); for (const e of [-1, 1]) sgeo(new THREE.BoxGeometry(.05, 1.3, .05), MAT.dark, x + Math.cos(ry) * e * w * .4, .65, z - Math.sin(ry) * e * w * .4, 0, ry, 0);
}
function wrapLine(c, s, maxW) { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
/* a shopping cart (taped off) */
function behCart(x, z, ry) { const wire = MAT.chrome || MAT.steel, c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  { const [px, pz] = at(0, 0); sgeo(new THREE.BoxGeometry(.55, .45, .9), wire, px, .78, pz, 0, ry, 0); }
  { const [px, pz] = at(0, -.5); sgeo(new THREE.BoxGeometry(.55, .04, .04), MAT.blue || wire, px, 1.05, pz, 0, ry, 0); }
  for (const [lx, lz] of [[-.24, -.38], [.24, -.38], [-.24, .38], [.24, .38]]) { const [px, pz] = at(lx, lz); sgeo(new THREE.CylinderGeometry(.05, .05, .04, 10), MAT.dark, px, .06, pz, Math.PI / 2, ry, 0); sgeo(new THREE.BoxGeometry(.02, .5, .02), wire, px, .33, pz, 0, 0, 0); } }

function behStore(bx, bz, rec) {
  const x0 = bx - 25, x1 = bx + 25, z0 = bz - 33, z1 = bz + 7, cx = bx;
  landmarkMats(); const white = MAT.behW, blueM = MAT.behB;
  const shop = makeShop('supermarket', x0, z0, x1, z1, 's', rec, { name: 'BEH', noShelves: true, noCounter: true, floor: MAT.tile, upper: 2.6, upperMat: white, front: white, awning: blueM, noSign: true, /* a wide glass front: you can see the aisles from the street */
    windows: [-21.5, -16, -10.5, -5, 5, 10.5, 16, 21.5].map(x => ({ c: cx + x, w: 4.6, win: true, lo: .35, hi: 2.85 })) });
  shop.super = true; BEH.shops.push(shop);
  /* a building of its own: one storey, white cladding with a blue band, a tall blue entrance with the name over the doors, a flat roof with its machinery */
  if (typeof roofCap === 'function') { const q = () => roofCap(cx, H + 2.6, (z0 + z1) / 2, 50.4, 40.4, 0, 4, 'full'); typeof bbQuiet === 'function' ? bbQuiet(q) : q(); }
  sbox(cx, H + .25, z0 - .26, 50.5, .5, .14, blueM, false); for (const s of [-1, 1]) sbox(cx + s * 25.26, H + .25, (z0 + z1) / 2, .14, .5, 40.5, blueM, false);
  sbox(cx, H + .1, z0 - 1.1, 15, 4.9, 1.9, blueM, false); sbox(cx, H + 5, z0 - 1.1, 15.3, .18, 2.2, white, false); for (const s of [-1, 1]) sbox(cx + s * 7.1, 0, z0 - 1.5, .8, H + .1, .8, white, true);
  sign('BEH', cx, H + 3.1, z0 - 2.07, Math.PI, 11, 3, BEH.blue, '#ffffff'); sign('SUPERMARKET', cx, H + .95, z0 - 2.07, Math.PI, 9, 1, '#ffffff', BEH.blue);
  [['FRESH PRODUCE', -19], ['BAKERY', -12], ['PHARMACY', 12], ['MEAT & DELI', 19]].forEach(([t, x]) => sign(t, cx + x, H + 1.65, z0 - .24, Math.PI, 5.4, .8, '#f4f6f6', BEH.blue));
  sign('OPEN EVERY DAY · 6 AM – MIDNIGHT', cx, 2.82, z0 - .17, Math.PI, 2.6, .24, BEH.dark, '#ffffff');
  /* the tall sign on the corner, readable from both ends of the street */
  { const px = x0 - 7, pz = z0 - .6; for (const s of [-.9, .9]) sbox(px, 0, pz + s, .22, 6, .22, MAT.steel, true); sbox(px, 5.2, pz, .34, 3.6, 3.4, blueM, false); for (const s of [-1, 1]) { sign('BEH', px + s * .18, 7.5, pz, s * Math.PI / 2, 3.1, 1.7, BEH.blue, '#ffffff'); sign('SUPERMARKET', px + s * .18, 6, pz, s * Math.PI / 2, 3.1, .7, '#ffffff', BEH.blue); } }
  /* polished floor that catches the lights */
  BEH.floor = BEH.floor || new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: .18, metalness: .05, envMapIntensity: 1.2 }); sbox(cx, .03, (z0 + z1) / 2, 49.6, .01, 39.6, BEH.floor, false, 3); /* just above the shop's own tiles */
  /* checkouts by the doors: lanes with belts, a register and a lane light each */
  shop.lanes = [];
  for (let i = 0; i < 6; i++) { if (Math.abs(x0 + 7 + i * 4.4 - cx) < 2.2) continue; const lx = x0 + 7 + i * 4.4, lz = z0 + 6;
    sbox(lx, 0, lz, .9, .92, 3.2, MAT.offwhite, { cover: true }); sbox(lx, .92, lz, .5, .04, 2.6, MAT.dark, false); placeProp('register', lx, .95, lz - 1.1, Math.PI);
    sgeo(new THREE.CylinderGeometry(.04, .04, 1.4, 8), MAT.steel, lx + .4, 1.6, lz - 1.4); sign(String(shop.lanes.length + 1), lx + .4, 2.45, lz - 1.4, Math.PI, .4, .4, BEH.blue, '#fff');
    const lane = [lx + .9, lz - 1.1]; shop.lanes.push(lane); addInteract(lx - .7, 1.2, lz + .6, '', () => behCheckout(shop, lane), { r: 1.8, dyn: () => BEH.basket.length ? `Put ${BEH.basket.length} item${BEH.basket.length > 1 ? 's' : ''} on the belt and pay (${money(BEH.basket.reduce((t, i) => t + i.price, 0))})` : shopLabel(shop) }); }
  shop.clerkPos = shop.lanes[0] || shop.clerkPos; shop.reg = shop.clerkPos;
  /* numbered aisles under big hanging signs */
  const kinds = [['1', 'CHIPS & SNACKS', 'snacks'], ['2', 'CEREAL & BREAKFAST', 'cereal'], ['3', 'SODA & WATER', 'drinks'], ['4', 'CANDY & COOKIES', 'candy'], ['5', 'CANNED GOODS', 'canned'], ['6', 'HOUSEHOLD', 'household'], ['7', 'CHIPS & CRACKERS', 'snacks']];
  const az0 = z0 + 11, az1 = z1 - 8; shop.aisles = [];
  shop.shelves = []; shop.coolers = [];
  kinds.forEach(([n, label, kind], i) => { const sx = x0 + 5 + i * 3.6; behShelf(sx, az0, az1, kind); shop.shelves.push({ x: sx, z0: az0, z1: az1, kind }); if (i < kinds.length - 1) shop.aisles.push(sx + 1.8);
    if (i < kinds.length - 1) { sgeo(new THREE.BoxGeometry(.02, 1.2, .02), MAT.dark, sx + 1.8, H - .6, (az0 + az1) / 2); behSign(`${n}  ${label}`, sx + 1.8, H - 1.35, (az0 + az1) / 2, Math.PI / 2, 2.6); } });
  /* fridges and freezers along the back wall */
  const fr = BEH.fridge || (BEH.fridge = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: .1, metalness: .3, transparent: true, opacity: .5, envMapIntensity: 1.4 }));
  for (let x = x0 + 2; x < x0 + 28; x += 1.5) { if (Math.round((x - x0 - 2) / 1.5) % 2 === 0) shop.coolers.push([x + .7, z1 - 1.6, x < x0 + 16 ? 'fridge' : 'freezer']); sbox(x, 0, z1 - .55, 1.45, 2.2, .9, MAT.white, true); sgeo(new THREE.PlaneGeometry(1.3, 1.8), behStockTex('drinks'), x, 1.15, z1 - 1.0, 0, Math.PI, 0); sgeo(new THREE.PlaneGeometry(1.35, 1.95), fr, x, 1.12, z1 - 1.02, 0, Math.PI, 0); }
  behSign('DAIRY · DRINKS', x0 + 8, H - .7, z1 - 1.2, Math.PI, 4); behSign('FROZEN', x0 + 22, H - .7, z1 - 1.2, Math.PI, 3);
  /* FRESH: produce (front right) and the meat/deli counter (back right) — taped off, recall notice */
  const px0 = x1 - 14, px1 = x1 - 1.5, pz0 = z0 + 10, pz1 = z0 + 24;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const tx = px0 + 2 + c * 4, tz = pz0 + 2 + r * 4.4; sbox(tx, 0, tz, 2.6, .85, 1.6, MAT.wood || MAT.crate, true);
    BEH.fruit = BEH.fruit || [0xc4221c, 0x5aa02c, 0xf0a000, 0x8a2a8a, 0xe8d040].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); BEH.ball = BEH.ball || new THREE.SphereGeometry(.08, 8, 6);
    for (let k = 0; k < 10; k++) { const sc = rand(.75, 1.25); sgeo(BEH.ball, pick(BEH.fruit), tx + rand(-1.1, 1.1), .92, tz + rand(-.65, .65), 0, 0, 0, sc, sc, sc); } }
  behSign('PRODUCE', (px0 + px1) / 2, H - 1.1, pz0 + 6, Math.PI, 4);
  const mz0 = z1 - 9, mz1 = z1 - 1; sbox(px0 + 6, 0, z1 - 2.2, 12, 1.1, 1.1, MAT.white, true); sbox(px0 + 6, 1.1, z1 - 2.4, 12, .6, .9, fr, false);
  sgeo(new THREE.PlaneGeometry(11.5, .5), new THREE.MeshStandardMaterial({ color: 0xa03030, roughness: .7 }), px0 + 6, .95, z1 - 2.79, 0, Math.PI, 0);
  behSign('MEAT & SEAFOOD · DELI', px0 + 6, H - .7, z1 - 2.6, Math.PI, 5);
  cautionTape([[px0 - .6, pz0 - .6], [px1, pz0 - .6]], .95); cautionTape([[px0 - .6, pz0 - .6], [px0 - .6, z1 - 3.5], [px1, z1 - 3.5]], .95);
  const recall = ['RECALL NOTICE', 'Due to a local investigation into E. coli at our meat and produce suppliers, a recall has been issued.', 'Fresh meat, seafood, fruit and vegetables are not for sale until further notice.', 'Packaged foods, snacks and drinks are not affected.'];
  noticeBoard(recall, px0 + 3, pz0 - 1.2, Math.PI, 1.6); noticeBoard(recall, px0 - 1.3, z1 - 7, -Math.PI / 2, 1.6);
  /* the shopping carts: lined up inside the doors, taped off */
  const cz_ = z0 + 2.4; for (let i = 0; i < 7; i++) behCart(x1 - 9 + i * .62, cz_, Math.PI / 2 * 0);
  cautionTape([[x1 - 9.6, cz_ - 1], [x1 - 4.4, cz_ - 1], [x1 - 4.4, cz_ + 1], [x1 - 9.6, cz_ + 1], [x1 - 9.6, cz_ - 1]], .9);
  noticeBoard(['CARTS OUT OF SERVICE', 'Our shopping carts have been withdrawn after a report of viral contamination on cart handles.', 'They are unsafe to use until they have been professionally sanitised.', 'Please use a hand basket. We apologise for the inconvenience.'], x1 - 7, cz_ + 1.4, Math.PI, 1.5);
  /* hand baskets by the door, a few at a time */
  for (let i = 0; i < 4; i++) sbox(cx - 4.2, .02 + i * .12, z0 + 2.2, .5, .1, .35, MAT.blue || MAT.navy, false);
  /* parking lot behind, with the delivery bay */
  sbox(cx, -.1, bz + 22, 66, .14, 28, MAT.lot, false, 6); for (let i = 0; i < 10; i++) if (Math.random() < .7) streetCar(bx - 30 + i * 6.6, bz + 18, 0, pick(MAT.paint), true);
  behAddPickers(shop);
  return shop;
}
DISTRICT_SPECIALS.stores['675,90'] = (bx, bz, rec) => behStore(bx, bz, rec);

/* staff at the open checkouts and shoppers walking the aisles */
{ const _ss = shopSpawn; shopSpawn = function (s) { _ss(s); if (!s.super || (typeof AFTER !== 'undefined' && AFTER.dead)) return;
  for (const [lx, lz] of s.lanes.slice(1, 3)) { const c = spawnActor({ look: 'civilian', name: pick(CLERK_NAMES), title: 'Cashier', team: 'civ', role: 'idle', x: lx, z: lz, h: Math.PI, app: {} }); c.home = [lx, lz, Math.PI]; c.shop = s; c.clerk = true; s.npcs.push(c); }
  /* one snake path through every aisle; shoppers spread along it */
  const pts = []; const zF = s.z0 + 9.2, zB = s.z1 - 6.6; s.aisles.forEach((ax, i) => { if (i % 2) pts.push([ax, zB], [ax, zF]); else pts.push([ax, zF], [ax, zB]); });
  pts.push([s.x1 - 16, zB], [s.x1 - 16, zF]); s.walk = new Path(pts, 1.2, true); s.shoppers = [];
  const n = QUALITY.tier === 'low' ? 7 : 12;
  for (let i = 0; i < n; i++) { const sp = s.walk.len * i / n + rand(0, 3), q = s.walk.at(sp); const a = spawnActor({ look: 'civilian', name: 'Shopper', team: 'civ', role: 'idle', x: q.x, z: q.z, h: q.h, app: {} });
    a.home = null; a.shopWalk = { s: sp, pause: rand(0, 4), dir: Math.random() < .3 ? -1 : 1, spd: rand(.8, 1.2) }; s.npcs.push(a); s.shoppers.push(a); }
  const rec = DIST.built[s.dist]; if (rec) rec.actors.push(...s.npcs.filter(a => !rec.actors.includes(a)));
}; }
const _bq = { x: 0, z: 0, h: 0 };
function behTick(dt) {
  for (const s of BEH.shops) { if (!s.active || !s.shoppers) continue;
    for (const a of s.shoppers) { const W = a.shopWalk; if (!W || !a.alive || a.gone || a.downed || a.fleeing || a.hostage || a.call || a.brawlT > G.time) continue;
      if (W.pause > 0) { W.pause -= dt; a.moveSpd = 0; a.extSpd = 0; a.extT = G.time + .2; /* looking at the shelf beside them */ continue; }
      W.s += W.dir * W.spd * dt; s.walk.atTo(W.s, _bq); a.x = _bq.x; a.z = _bq.z; a.h = W.dir > 0 ? _bq.h : _bq.h + Math.PI; a.moveSpd = W.spd; a.extSpd = W.spd; a.extT = G.time + .2; a.path.length = 0;
      if (Math.random() < dt * .18) { W.pause = rand(2, 6); a.h += (Math.random() < .5 ? 1 : -1) * Math.PI / 2; } /* stop and browse */ } }
}

/* ---------------------------------------------------------------- shopping: take it off the shelf, pay at a checkout
   E at a shelf / fridge / freezer puts one of its products in your basket. At a checkout the items go onto the belt,
   slide to the scanner (beep, beep), you pay, and they go into your inventory to eat later.
   Walk out of the doors without paying and it's shoplifting. */
const BEH_GOODS = {
  snacks: [['Potato chips', 3, 4], ['Pretzels', 3, 4], ['Cheese crackers', 3, 5], ['Tortilla chips', 4, 5], ['Trail mix', 5, 7]],
  cereal: [['Corn flakes', 4, 8], ['Granola', 5, 9], ['Oat bars', 3, 6], ['Instant oatmeal', 3, 7]],
  drinks: [['Fizz cola (2 L)', 3, 7], ['Bottled water (6-pack)', 4, 6], ['Lemon soda', 2, 5], ['Sports drink', 2, 5]],
  candy: [['Chocolate bar', 2, 4], ['Gummy bears', 2, 3], ['Chocolate chip cookies', 4, 6], ['Peanut butter cups', 2, 4]],
  canned: [['Canned peaches', 3, 6], ['Fruit cup', 2, 5], ['Applesauce', 2, 5], ['Canned pears', 3, 6]],
  household: [['Paper towels', 4, 0], ['Dish soap', 3, 0], ['Batteries', 6, 0], ['Toothpaste', 3, 0]],
  fridge: [['Orange juice', 4, 7], ['Strawberry yogurt', 2, 5], ['Chocolate milk', 3, 6], ['Iced coffee', 3, 4], ['String cheese', 3, 5]],
  freezer: [['Ice cream (pint)', 5, 9], ['Ice cream sandwich', 2, 5], ['Frozen fruit bar', 2, 4]],
};
for (const k in BEH_GOODS) for (const [n, price, hp] of BEH_GOODS[k]) { const id = 'beh_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_'); if (!FOOD[id]) FOOD[id] = { name: n, price, hp, t: 2.2, msg: hp ? `${n}. +${hp} health.` : `${n}. Not exactly food.`, snd: k === 'drinks' || k === 'fridge' ? 'can' : 'eat', model: k === 'drinks' || k === 'fridge' ? 'can' : 'plate' }; }
BEH.basket = [];
function behPick(kind) {
  if (BEH.basket.length >= 12) { toast('Your basket is full — pay at a checkout.', 2.2); return; }
  const [n, price] = pick(BEH_GOODS[kind]); BEH.basket.push({ n, price, kind }); if (typeof handAct === 'function') handAct('reach');
  AU.tone(520, .04, 'triangle', .05); const tot = BEH.basket.reduce((t, i) => t + i.price, 0);
  toast(`${n} — ${money(price)} into your basket (${BEH.basket.length} item${BEH.basket.length > 1 ? 's' : ''}, ${money(tot)}). Pay at a checkout.`, 2.6);
}
function behAddPickers(shop) {
  /* along each aisle shelf, both faces, every few metres */
  for (const sh of shop.shelves || []) for (const s of [-1, 1]) for (let z = sh.z0 + 1.5; z < sh.z1 - .5; z += 3.5) addInteract(sh.x + s * .75, 1.1, z, '', () => behPick(sh.kind), { r: 1.5, dyn: () => `Take ${BEH_LABEL[sh.kind]}` });
  for (const [x, z, kind] of shop.coolers || []) addInteract(x, 1.2, z, '', () => behPick(kind), { r: 1.6, dyn: () => `Take ${BEH_LABEL[kind]}` });
}
const BEH_LABEL = { snacks: 'chips & snacks', cereal: 'cereal', drinks: 'a drink', candy: 'candy', canned: 'canned fruit', household: 'household goods', fridge: 'something from the fridge', freezer: 'something from the freezer' };
function behCheckout(shop, lane) {
  if (!BEH.basket.length || (G.cur !== 'none' && curW())) { shopCounter(shop); return; } /* nothing in the basket (or a gun out): the usual counter */
  const cashier = (shop.npcs || []).find(a => a.clerk && a.alive && !a.gone && Math.hypot(a.x - lane[0], a.z - lane[1]) < 3) || shop.clerk;
  if (!cashier || !cashier.alive || cashier.gone || cashier.scaredT > 0) { toast('Nobody is working this checkout.', 2); return; }
  if (BEH.busy) return; BEH.busy = true;
  const items = BEH.basket.splice(0), total = items.reduce((t, i) => t + i.price, 0), [lx, lz] = lane, belt = [];
  /* onto the belt, one by one */
  items.forEach((it, i) => later(i * .18, () => { const m = new THREE.Mesh(BEH.boxGeo || (BEH.boxGeo = new THREE.BoxGeometry(.18, .14, .12)), pick(PRODUCT_MATS)); m.position.set(lx - .9, 1.0, lz + 1.1 - (i % 6) * .2); scene.add(m); belt.push(m); if (typeof handAct === 'function' && i === 0) handAct('reach'); }));
  const start = G.time + items.length * .18 + .2, dur = 1.4 + items.length * .25;
  const T = { t0: start, dur, belt, lx, lz };
  (BEH.belts = BEH.belts || []).push(T);
  items.forEach((it, i) => later(items.length * .18 + .5 + i * .25, () => AU.tone(1660, .07, 'square', .06))); /* the scanner */
  later(items.length * .18 + dur + .3, () => {
    BEH.busy = false; for (const m of belt) scene.remove(m); BEH.belts = BEH.belts.filter(b => b !== T);
    if (G.money < total) { toast(`That's ${money(total)} — you only have ${money(G.money)}. The cashier puts it all back.`, 3.2); say(cashier.name || 'Cashier', 'Sorry, your card was declined.', false, 2.4); return; }
    G.money -= total; let kept = 0, ate = 0;
    for (const it of items) { const id = 'beh_' + it.n.toLowerCase().replace(/[^a-z0-9]+/g, '_'); if (INV.add({ t: 'food', id })) kept++; else { const f = FOOD[id]; P.hp = Math.min(100, P.hp + (f.hp || 0)); ate++; } }
    AU.tone(880, .08, 'sine', .08); later(.1, () => AU.tone(1320, .1, 'sine', .08));
    say(cashier.name || 'Cashier', pick(['Here\'s your receipt. Have a good one.', 'You\'re all set. Thanks for shopping at BEH.', 'That\'s everything. Have a nice day.']), false, 2.4);
    toast(`Paid ${money(total)} for ${items.length} item${items.length > 1 ? 's' : ''}. ${kept} in your bag${ate ? `, ate ${ate} on the spot (bag full)` : ''}. Open the inventory (I) to eat.`, 3.6);
  });
}
/* the belt moves the items toward the scanner */
function behBeltTick() { for (const T of BEH.belts || []) { const u = clamp((G.time - T.t0) / T.dur, 0, 1); T.belt.forEach((m, i) => { m.position.z = T.lz + 1.1 - (i % 6) * .2 - u * 1.6; if (u > .2 + i * .1) m.position.x = T.lx - .9 + Math.min(.5, (u - .2 - i * .1) * 2); }); } }
/* leaving with unpaid things */
function behExitTick() { if (!BEH.basket.length) return; const s = BEH.shops.find(s => P.x > s.x0 - 8 && P.x < s.x1 + 8 && P.z > s.z0 - 8 && P.z < s.z1 + 8); if (!s) return;
  if (P.z < s.z0 - .8 && P.x > s.x0 && P.x < s.x1) { const items = BEH.basket.splice(0); let n = 0; for (const it of items) if (INV.add({ t: 'food', id: 'beh_' + it.n.toLowerCase().replace(/[^a-z0-9]+/g, '_') })) n++;
    toast(`You walked out without paying for ${items.length} item${items.length > 1 ? 's' : ''}.`, 3); AU.tone(980, .25, 'square', .12); later(.3, () => AU.tone(980, .25, 'square', .12)); /* the door alarm */
    witnessCrime(1, 'shoplifting', 30); } }
{ const _bt = behTick; behTick = function (dt) { _bt(dt); behBeltTick(); behExitTick(); }; }
