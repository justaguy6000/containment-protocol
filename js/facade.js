'use strict';
// ======================================================================
//  Box buildings done properly (the real building models have their own):
//   - windows always fit: a wall shows a whole number of storeys and bays,
//     stretched a little instead of cut off at the top or a corner
//   - roofs: no more windows on top; a tarred or gravel deck, a parapet
//     with coping, a cornice, and vents, hatches, air conditioning, tanks
//  Works on every sbox() with a window texture. Everything extra is built
//  in bbQuiet() so the seeded city stays exactly where it was.
// ======================================================================
/* one picture holds cols × rows windows; (ou, ov) is where a bay and a storey begin in it; mx × my metres per window */
const FACADE = { kit: [1, 1, 0, 0, 3, 3], drawn: [2, 3, 0, 0, 4, 2.67], facade001: [16, 10, 0, 0, 1.2, 1.9], facade006: [14, 8, 0, 0, 1.86, 3.3], facade018a: [6, 6, .081, .081, 4, 3.9], facade019a: [6, 6, .083, .077, 3.4, 3.4], facade020a: [6, 6, .083, .074, 3.9, 3.8], facade021a: [10, 12, 0, 0, 4, 3.4] };
const FAC = { roof: 'full', on: true };
function facadeSetup() {
  for (const k of ['f1', 'f2', 'f4', 'f6']) if (MAT[k]) MAT[k].userData.fac = MAT[k].map && MAT[k].map.repeat.x > 2 ? FACADE.kit : FACADE.drawn; if (MAT.f3 && !MAT.f3.userData.glass) MAT.f3.userData.fac = [2, 2, 0, 0, 4, 4]; if (MAT.f5 && !MAT.f5.userData.glass) MAT.f5.userData.fac = [4, 4, 0, 0, 2, 2];
  if (MAT.towers) { const names = ['facade001', 'facade006', 'facade018a', 'facade019a', 'facade020a', 'facade021a'].filter(n => ASSETS.tex[n] && ASSETS.tex[n].diff); MAT.towers.forEach((m, i) => { m.userData.fac = FACADE[names[i]]; }); }
}
/* a box with fitted windows on its four walls and nothing on its top and bottom (same number of geometries made as boxGeo) */
function facadeBox(w, h, d, f, rep) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, [cols, rows, ou, ov, mx, my] = f, dims = [[d, h], [d, h], null, null, [w, h], [w, h]];
  for (let k = 0; k < 6; k++) { const q = dims[k]; if (!q) continue; const nu = Math.max(1, Math.round(q[0] / mx)) / cols, nv = Math.max(1, Math.round(q[1] / my)) / rows; for (let v = 0; v < 4; v++) { const i = k * 4 + v; uv.setXY(i, (ou + uv.getX(i) * nu) / rep, (ov + uv.getY(i) * nv) / rep); } }
  const ix = Array.from(g.index.array); ix.splice(12, 12); g.setIndex(ix); return g;
}
{ const _sb = sbox; sbox = function (cx, y0, cz, w, h, d, mat, isSolid, uvs, ry) {
    const f = mat && mat.userData && mat.userData.fac; if (!f || !FAC.on || h < 1.5 || Math.min(w, d) < 1.2) return _sb(cx, y0, cz, w, h, d, mat, isSolid, uvs, ry);
    if (LOD_REC && h > 2.5 && (w * d > 12 || Math.max(w, d) > 6)) LOD_REC.push([+cx.toFixed(1), +y0.toFixed(1), +cz.toFixed(1), +w.toFixed(1), +h.toFixed(1), +d.toFixed(1), lodMatKey(mat), uvs || 0, +(ry || 0).toFixed(3)]);
    const g = facadeBox(w, h, d, f, mat.map ? mat.map.repeat.x : 1); _E.set(0, ry || 0, 0); _Q.setFromEuler(_E); _V.set(cx, y0 + h / 2, cz); _M4.compose(_V, _Q, _S); batchGeo(g, mat, _M4); g.dispose();
    bbQuiet(() => roofCap(cx, y0 + h, cz, w, d, ry || 0, h, BATCH_CHUNK === 128 ? 'deck' : FAC.roof)); return isSolid ? sboxSolid(cx, y0, cz, w, h, d, isSolid, ry) : null; }; }
/* 'deck': just the surface (far skyline, and buildings that make their own roof); 'full': everything you'd see from above */
function roofCap(cx, top, cz, w, d, ry, h, how) {
  const H_ = k => bbHash(cx * 1.7 + k, cz * 1.3 - k, 60 + k), deckM = [MAT.roof, MAT.roof2, MAT.roof][Math.floor(H_(0) * 3)] || MAT.concrete, c = Math.cos(ry), s = Math.sin(ry), at = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
  const P0 = new THREE.PlaneGeometry(w, d), uv = P0.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / 6, uv.getY(i) * d / 6); P0.rotateX(-Math.PI / 2); sgeo(P0, deckM, cx, top + (how === 'full' ? .04 : 0), cz, 0, ry, 0); P0.dispose(); if (how !== 'full' || Math.min(w, d) < 3) return;
  const bx = (x, y, z, a, b, e, m) => { const [X, Z] = at(x, z); FAC.on = false; try { sbox(X, y, Z, a, b, e, m, false, 2, ry); } finally { FAC.on = true; } }, trim = MAT.precast || MAT.concrete, hi = h < 5 ? .5 : .85;
  for (const [x, z, a, e] of [[0, d / 2 - .1, w + .1, .26], [0, -d / 2 + .1, w + .1, .26], [w / 2 - .1, 0, .26, d - .3], [-w / 2 + .1, 0, .26, d - .3]]) bx(x, top - .05, z, a, hi, e, trim); /* parapet */
  for (const [x, z, a, e] of [[0, d / 2 - .06, w + .42, .42], [0, -d / 2 + .06, w + .42, .42], [w / 2 - .06, 0, .42, d + .1], [-w / 2 + .06, 0, .42, d + .1]]) { bx(x, top + hi - .06, z, a, .1, e, MAT.galv || trim); if (h > 4) bx(x, top - .42, z, a, .3, e, trim); } /* coping, and a cornice under the edge */
  const ww = w - 2.2, dd = d - 2.2, y = top + .05, zin = k => (H_(k) * .6 - .1) * dd, xin = k => (H_(k) - .5) * ww, small = Math.min(w, d); if (small < 5) return;
  for (let i = 0, n = 1 + Math.floor(H_(1) * 3 * Math.min(1, small / 12)); i < n; i++) { const x = xin(10 + i * 3), z = zin(11 + i * 3); bx(x, y, z, 1.9, .18, 1.5, MAT.dark || trim); bx(x, y + .18, z, 1.7, 1.05, 1.3, MAT.offwhite || trim); const [X, Z] = at(x, z); sgeo(new THREE.CylinderGeometry(.48, .48, .06, 14), MAT.dark || trim, X, y + 1.26, Z); for (const e of [-.5, -.17, .17, .5]) bx(x + e, y + .35, z + .66, .24, .7, .02, MAT.dark || trim); } /* air conditioning */
  for (let i = 0; i < 2 + Math.floor(H_(2) * 3); i++) { const [X, Z] = at(xin(30 + i * 2), zin(31 + i * 2)); sgeo(new THREE.CylinderGeometry(.09, .09, .8, 8), MAT.galv || trim, X, y + .4, Z); sgeo(new THREE.CylinderGeometry(.17, .13, .14, 8), MAT.galv || trim, X, y + .85, Z); } /* vent pipes */
  if (small > 9) { const x = xin(40) * .7, z = zin(41); bx(x, y, z, 2.6, 2.3, 2.2, trim); bx(x, y + 2.3, z, 2.9, .12, 2.5, deckM); bx(x + .3, y, z + 1.11, .95, 2, .04, MAT.dsteel || MAT.dark); } /* stair house with its door */
  if (small > 8 && H_(3) > .5) { const x = -xin(40) * .8, z = zin(44); bx(x, y, z, 2.4, .35, 1.4, trim); bx(x, y + .35, z, 2.2, .06, 1.2, MAT.curtain || MAT.chrome || trim); } /* skylight */
  if (h > 9 && h < 46 && small > 8 && H_(4) > .62) { const x = xin(50) * .8, z = zin(51), [X, Z] = at(x, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(x + a * 1.05, y, z + b * 1.05, .14, 2.6, .14, MAT.dark || trim); sgeo(new THREE.CylinderGeometry(1.55, 1.55, 2.8, 16), MAT.wood || trim, X, y + 4, Z); sgeo(new THREE.ConeGeometry(1.75, 1.1, 16), MAT.dark || trim, X, y + 5.95, Z); } /* water tank */
}
{ const _bd = building; building = function (...a) { const was = FAC.roof; FAC.roof = 'deck'; /* it builds its own parapet and rooftop */ try { return _bd(...a); } finally { FAC.roof = was; } };
  const _lb = libBuilding; libBuilding = function (...a) { const was = FAC.roof; FAC.roof = 'full'; try { return _lb(...a); } finally { FAC.roof = was; } }; /* the plain block that fills the middle of a row */
  const _ar = applyRealism; applyRealism = function () { _ar(); facadeSetup(); }; }
