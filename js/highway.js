'use strict';
// ======================================================================
//  The Eastside Expressway: an elevated highway east of the city (x 1003–1017),
//  9 m up on piers, running north–south from z −330 to 880, two carriageways
//  with barriers and markings, long ramps down to the ground at both ends,
//  and an interchange at the airport road (z 450): an off-ramp down to the
//  road on the east side, an on-ramp up from it on the west, the road passing
//  under the deck. Its own traffic drives the ramps, the exit and the on-ramp. Cars and people use the
//  floor system (LEVELS/RAMPS), so you can drive or walk up.
// ======================================================================
const HWY = { x0: 1003, x1: 1017, z0: -330, z1: 880, y: 9, built: false, g: null };
LEVELS.push([HWY.x0, HWY.z0, HWY.x1, HWY.z1, HWY.y]);
RAMPS.push([HWY.x0, HWY.x1, HWY.z0, HWY.z0 - 95, HWY.y, 0], [HWY.x0, HWY.x1, HWY.z1, HWY.z1 + 95, HWY.y, 0]); /* end ramps */
RAMPS.push([HWY.x1 + 1, HWY.x1 + 8, 540, 455, HWY.y, 0], [HWY.x0 - 8, HWY.x0 - 1, 455, 540, 0, HWY.y]); /* interchange: southbound (east) exits down to the airport road; northbound (west) joins from it */
LEVELS.push([HWY.x1, 538, HWY.x1 + 9, 560, HWY.y], [HWY.x0 - 9, 538, HWY.x0, 560, HWY.y]); /* the slip-road joins */
function buildHighway() {
  if (HWY.built || !MAT.road) return; HWY.built = true; const g = new THREE.Group(); g.name = 'highway'; const prev = scene; scene = g;
  try {
    const tar = MAT.asphalt || MAT.road, /* plain asphalt: MAT.road has the city street's markings painted in, which ran across the deck */ conc = MAT.precast || MAT.concrete, Y = HWY.y, W = HWY.x1 - HWY.x0, cx = (HWY.x0 + HWY.x1) / 2, L = HWY.z1 - HWY.z0, cz = (HWY.z0 + HWY.z1) / 2, white = MAT.white, yel = MAT.yellow || MAT.hazard;
    sbox(cx, Y - .9, cz, W, .9, L, conc, false, 8); solid(HWY.x0, Y - .9, HWY.z0, HWY.x1, Y - .05, HWY.z1); sbox(cx, Y - .04, cz, W - .2, .04, L, tar, false, 10); /* deck (solid to bullets and sight) + asphalt */
    for (let z = HWY.z0 + 6; z < HWY.z1; z += 12) for (const lx of [cx - 3.5, cx + 3.5]) sbox(lx, Y + .005, z, .15, .01, 5, white, false); /* lane dashes, just above the asphalt */
    sbox(cx, Y + .005, cz, .2, .01, L, yel, false); /* median line */
    const rail = (x, z0, z1, y0) => { sbox(x, y0, (z0 + z1) / 2, .45, 1.05, z1 - z0, MAT.jersey || conc, false, 4); solid(x - .23, y0, Math.min(z0, z1), x + .23, y0 + 1.05, Math.max(z0, z1)); };
    rail(HWY.x0 + .2, HWY.z0, 538, Y); rail(HWY.x0 + .2, 560, HWY.z1, Y); rail(HWY.x1 - .2, HWY.z0, 538, Y); rail(HWY.x1 - .2, 560, HWY.z1, Y); /* gaps where the slip roads join */
    for (let z = HWY.z0 + 15; z < HWY.z1; z += 30) { if (Math.abs(z - 450) < 14) continue; sbox(cx, 0, z, 3, Y - .9, 2, conc, true, 4); sbox(cx, Y - 1.6, z, W - 1, .8, 2.4, conc, false, 4); } /* piers, clear of the road below */
    /* ramps: inclined slabs with stepped side rails */
    const ramp = (x0, x1, zA, zB, yA, yB) => { const len = Math.hypot(zB - zA, yB - yA), ang = Math.atan2(yB - yA, zB - zA), mx = (x0 + x1) / 2, mz = (zA + zB) / 2, my = (yA + yB) / 2;
      const gm = new THREE.BoxGeometry(x1 - x0, .6, len); gm.rotateX(-ang); sgeo(gm, conc, mx, my - .32, mz); const ga = new THREE.BoxGeometry(x1 - x0 - .2, .04, len); ga.rotateX(-ang); sgeo(ga, tar, mx, my, mz);
      const n = Math.ceil(Math.abs(zB - zA) / 6); for (let i = 0; i < n; i++) { const za = zA + (zB - zA) * i / n, zb = zA + (zB - zA) * (i + 1) / n, ya = Math.min(yA, yB) + Math.abs(yB - yA) * Math.min(i, n - i - 1) / n, yy = yA + (yB - yA) * (i + .5) / n;
        for (const rx of [x0 + .2, x1 - .2]) solid(rx - .2, yy - .2, Math.min(za, zb), rx + .2, yy + 1, Math.max(za, zb)); }
      for (let z = Math.min(zA, zB) + 10; z < Math.max(zA, zB) - 4; z += 20) { const t = (z - zA) / (zB - zA), yy = yA + (yB - yA) * t; if (yy > 2.5) sbox(mx, 0, z, 2, yy - .6, 1.6, conc, true, 4); } };
    ramp(HWY.x0, HWY.x1, HWY.z0, HWY.z0 - 95, Y, 0); ramp(HWY.x0, HWY.x1, HWY.z1, HWY.z1 + 95, Y, 0);
    ramp(HWY.x1 + 1, HWY.x1 + 8, 540, 455, Y, 0); ramp(HWY.x0 - 8, HWY.x0 - 1, 455, 540, 0, Y);
    sbox(HWY.x1 + 4.5, Y - .9, 549, 9, .9, 22, conc, false, 4); for (const [x, z0, z1] of [[HWY.x1 + 8.8, 538, 560], [HWY.x0 - 8.8, 538, 560]]) { sbox(x, Y, (z0 + z1) / 2, .45, 1.05, z1 - z0, MAT.jersey || conc, false, 4); solid(x - .23, Y, z0, x + .23, Y + 1.05, z1); } /* rails on the joins */ sbox(HWY.x0 - 4.5, Y - .9, 549, 9, .9, 22, conc, false, 4); /* slip-road joins */
    for (const [x, z, t, ry] of [[cx, HWY.z0 + 40, 'EASTSIDE EXPWY · NORTH', 0], [cx, HWY.z1 - 40, 'EASTSIDE EXPWY · SOUTH', Math.PI], [HWY.x1 - 1, 620, 'EXIT 4 · AIRPORT ↘', Math.PI]]) { sbox(x, Y + 5.2, z, W + 1, .6, .3, MAT.dsteel || MAT.dark, false); for (const px of [HWY.x0 + .2, HWY.x1 - .2]) sbox(px, Y, z, .3, 5.2, .3, MAT.dsteel || MAT.dark, false); /* gantry posts */ sign(t, x, Y + 4.6, z + (ry ? -.2 : .2), ry, 7, 1, '#1b6b3a', '#ffffff'); }
    if (typeof highwayBoards === 'function') highwayBoards();
    /* the ground roads to the ramp feet */
    sbox(cx, -.06, HWY.z0 - 130, W, .12, 70, tar, false, 10); sbox(cx, -.06, HWY.z1 + 130, W, .12, 70, tar, false, 10);
    flushBatches(g);
  } finally { scene = prev; }
  scene.add(g); HWY.g = g;
  if (typeof MAPR !== 'undefined') MAPR.push([HWY.x0, HWY.z0, HWY.x1, HWY.z1, '#3a4048']);
  /* its own traffic. Loop A: up the south ramp, the length of the deck, down the north ramp, round on the ground and back the other way.
     Loop B: the same, but southbound it takes exit 4 down to the airport road, passes under the deck and climbs the on-ramp back up. */
  const loopA = [[1006.5, -440], [1006.5, 1000], [1004, 1035], [1016, 1035], [1013.5, 1000], [1013.5, -440], [1016, -480], [1004, -480]];
  const loopB = [[1006.5, 565], [1006.5, 1000], [1004, 1035], [1016, 1035], [1013.5, 1000], [1013.5, 568], [1021.5, 540], [1021.5, 450], [998.5, 450], [998.5, 535]];
  const plan = [[loopA, 5], [loopB, 3]];
  for (const [pts, n] of plan) { const path = new Path(pts, 10, true);
    for (let i = 0; i < n; i++) { try { const V = makeVehicle(pick(['sedan', 'sedan', 'suv', 'van']), pick([0xb32d2a, 0x2a4f8f, 0xd9d6cf, 0x1f1f22, 0x6d7378, 0xe8e8e6])); V.path = path; V.s = (i + .3) * path.len / n; V.spd = rand(22, 28); V.cur = V.spd; V.traffic = true; V.elev = true;
      const p = V.path.at(V.s); V.x = p.x; V.z = p.z; V.h = p.h; V.y = hwyStartY(V.x, V.z); placeVehicle(V); VEH.push(V); TRAFFIC.push(V); HWY.cars = (HWY.cars || []).concat(V); } catch (e) { console.warn('hwy car', e); } } }
}
/* the road height at a spot, for a car placed there from nothing (on a ramp, the ramp; on the deck, the deck; else the ground) */
function hwyStartY(x, z) { for (const [x0, x1, zA, zB, yA, yB] of RAMPS) if (x > x0 && x < x1 && z > Math.min(zA, zB) && z < Math.max(zA, zB)) return lerp(yA, yB, clamp((z - zA) / (zB - zA), 0, 1)); return floorY(x, z, 20); }
function highwayTick() { if (!HWY.built) { if (G && MAT.road && ASSETS.veh && Object.keys(ASSETS.veh).length) buildHighway(); return; } const [px, pz] = playerXZ(); const on = Math.hypot(px - 1010, pz - 275) < 1100 && !(typeof INTERIOR !== 'undefined' && INTERIOR.on); if (HWY.cars) HWY.cars = HWY.cars.filter(V => !V.owned && V !== PCAR && !V.gone); if (HWY.g.visible !== on) { HWY.g.visible = on; for (const V of HWY.cars || []) V.g.visible = on; }
  if (typeof AFTER !== 'undefined' && AFTER.dead) for (const V of HWY.cars || []) if (!V.crashed) { V.crashed = true; V.cur = 0; V.v = 0; } /* the dead city: abandoned where they stopped */ }
