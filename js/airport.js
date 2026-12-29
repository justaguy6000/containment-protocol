'use strict';
// ======================================================================
//  Helix Regional Airport, east of the city (past the edge, x 1080–1560):
//  an access road from the end of the avenue (z 450), a 500 m runway with
//  markings and edge lights, a taxiway and apron, a terminal you can walk
//  into, two open hangars, a control tower, a windsock, a perimeter fence,
//  and small aircraft (Cessna 172s, a private jet). Built once, drawn only
//  when you're within ~900 m.
// ======================================================================
const AIRPORT_ROAD_Z = 450;
const AIRPORT = { g: null, built: false, cx: 1320, cz: 480 };
function buildAirport() {
  if (AIRPORT.built || typeof sbox !== 'function' || !MAT.road) return; AIRPORT.built = true;
  const g = new THREE.Group(); g.name = 'airport'; const prev = scene; scene = g;
  try {
    const asph = MAT.asphalt || MAT.road, conc = MAT.lot || MAT.concrete, white = MAT.white, yel = MAT.yellow || MAT.hazard;
    /* access road from the city */
    sbox(1010, -.06, AIRPORT_ROAD_Z, 140, .12, 14, MAT.road, false, 10); for (let x = 945; x < 1078; x += 9) sbox(x, .065, AIRPORT_ROAD_Z, 4, .01, .18, yel, false);
    sign('HELIX REGIONAL AIRPORT  →', 1000, 4.2, AIRPORT_ROAD_Z - 8, -Math.PI / 2, 5, .8, '#1d4f91', '#ffffff'); sgeo(new THREE.BoxGeometry(.15, 4, .15), MAT.dsteel || MAT.dark, 1000, 2, AIRPORT_ROAD_Z - 8.6);
    /* the field: grass apron edge, runway, taxiway, apron */
    sbox(1440, -.05, 480, 30, .1, 500, asph, false, 15); /* runway 18/36 */
    for (let z = 250; z < 712; z += 24) sbox(1440, .055, z, .6, .01, 12, white, false); /* centreline */
    for (const zt of [238, 722]) for (let k = -5; k <= 5; k++) if (k) sbox(1440 + k * 2.4, .055, zt, 1.2, .01, 18, white, false); /* threshold piano keys */
    for (const [n, z, ry] of [['18', 262, 0], ['36', 698, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ map: ctex(128, 96, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = '700 80px Barlow, Arial'; x.textAlign = 'center'; x.fillText(n, w / 2, h * .85); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(1440, .07, z); g.add(m); } /* runway numbers */
    sbox(1390, -.05, 480, 14, .1, 400, asph, false, 15); for (let z = 290; z < 670; z += 10) sbox(1390, .055, z, .25, .01, 5, yel, false); /* taxiway */
    for (const z of [300, 480, 660]) sbox(1415, -.05, z, 36, .1, 12, asph, false, 15); /* connectors */
    sbox(1235, -.05, 470, 250, .1, 200, conc, false, 20); /* apron */
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, .6), toneMapped: false }), lampG = new THREE.BoxGeometry(.25, .3, .25);
    for (let z = 232; z <= 728; z += 30) for (const s of [-1, 1]) sgeo(lampG, lampMat, 1440 + s * 15.6, .15, z); /* edge lights */
    /* terminal (walk-in), hangars, tower */
    const tx0 = 1110, tx1 = 1200, tz0 = 300, tz1 = 350;
    sbox((tx0 + tx1) / 2, -.1, (tz0 + tz1) / 2, tx1 - tx0, .12, tz1 - tz0, MAT.tile || conc, false, 3); sbox((tx0 + tx1) / 2, 6, (tz0 + tz1) / 2, tx1 - tx0 + 1, .5, tz1 - tz0 + 1, MAT.precast || MAT.concrete, false, 4);
    wall('x', tz1, tx0, tx1, [{ c: (tx0 + tx1) / 2, w: 6, h: 3 }], MAT.glass || MAT.wall); wall('x', tz0, tx0, tx1, [], MAT.wall); wall('z', tx0, tz0, tz1, [], MAT.wall); wall('z', tx1, tz0, tz1, [{ c: (tz0 + tz1) / 2, w: 6, h: 3 }], MAT.wall);
    for (const [x, z, w, d] of [[(tx0 + tx1) / 2, tz1, tx1 - tx0, .3], [(tx0 + tx1) / 2, tz0, tx1 - tx0, .3], [tx0, (tz0 + tz1) / 2, .3, tz1 - tz0], [tx1, (tz0 + tz1) / 2, .3, tz1 - tz0]]) sbox(x, 3.6, z, w, 2.4, d, MAT.precast || MAT.concrete, false, 4); /* fascia up to the roof */
    sign('HELIX REGIONAL AIRPORT', (tx0 + tx1) / 2, 6.9, tz1 + .3, 0, 22, 2, '#1d4f91', '#ffffff');
    for (let i = 0; i < 6; i++) { sbox(tx0 + 12 + i * 12, 0, tz0 + 8, 6, 1.05, 1.2, MAT.desk || MAT.wood, { cover: true }); sign('CHECK-IN ' + (i + 1), tx0 + 12 + i * 12, 2.4, tz0 + 7.3, 0, 2.6, .4, '#1d4f91', '#fff'); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) sbox(tx0 + 14 + i * 9, 0, tz0 + 26 + j * 8, 6, .45, .6, MAT.dark, { cover: true }); /* waiting-area benches */
    sign('DEPARTURES · ARRIVALS', (tx0 + tx1) / 2, 4.2, tz0 + .3, 0, 12, 1, '#111111', '#f2c230');
    LIGHTPTS.push([1140, 320], [1170, 330]);
    for (const [hx, hz] of [[1150, 620], [1225, 620]]) { /* hangars: an arched roof, open to the apron */
      const rm = (MAT.galv || MAT.steel).clone(); rm.side = THREE.DoubleSide; const roof = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 40, 24, 1, true, -Math.PI / 2, Math.PI), rm); roof.rotation.x = Math.PI / 2; roof.position.set(hx, 0, hz); g.add(roof); /* a half-barrel over the hangar, axis along z */
      sbox(hx, 0, hz + 20, 32, 14, .4, MAT.precast || MAT.concrete, true, 4); for (const s of [-1, 1]) sbox(hx + s * 15.8, 0, hz, .5, 6, 40, MAT.precast || MAT.concrete, true, 4); /* back and side walls (solid, visible) */ sbox(hx, -.05, hz, 32, .1, 40, conc, false, 8); sign('HANGAR', hx, 13.5, hz - 19.8, Math.PI, 8, 1.4, '#1d4f91', '#fff'); }
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 26, 16), MAT.precast || MAT.concrete); tw.position.set(1300, 13, 300); g.add(tw); solid(1297, 0, 297, 1303, 26, 303);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(5, 4, 4, 12), MAT.glass || MAT.blue); cab.position.set(1300, 28, 300); g.add(cab); const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, .6, 12), MAT.dark); cap.position.set(1300, 30.3, 300); g.add(cap);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(.5, 3, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xff6a1a, side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(1470, 6, 250); g.add(sock); sgeo(new THREE.CylinderGeometry(.08, .08, 6, 6), MAT.dsteel || MAT.dark, 1468.5, 3, 250);
    /* perimeter fence (with a gate on the access road) */
    const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; sgeo(new THREE.BoxGeometry(L, 2.4, .04), MAT.fence || MAT.galv || MAT.steel, (x0 + x1) / 2, 1.2, (z0 + z1) / 2, 0, ry, 0); solid(Math.min(x0, x1) - .05, 0, Math.min(z0, z1) - .05, Math.max(x0, x1) + .05, 2.4, Math.max(z0, z1) + .05); };
    fence(1080, 200, 1480, 200); fence(1080, 760, 1480, 760); fence(1480, 200, 1480, 760); fence(1080, 200, 1080, AIRPORT_ROAD_Z - 7); fence(1080, AIRPORT_ROAD_Z + 7, 1080, 760);
    flushBatches(g);
  } finally { scene = prev; }
  scene.add(g); AIRPORT.g = g;
  /* aircraft */
  const plane = (k, x, z, ry) => { const m = typeof propClone === 'function' ? propClone(k) : null; if (!m) return; m.traverse(o => { o.castShadow = false; }); m.position.set(x, 0, z); m.rotation.y = ry; g.add(m); const r = k === 'jetP' ? 7 : 4.5; solid(x - r, 0, z - r, x + r, 3, z + r, { cover: true }); if (typeof registerPlane === 'function') registerPlane(k, m, x, z, ry, BOXES[BOXES.length - 1]); /* flyable */ };
  plane('cessna', 1230, 440, .3); plane('cessna', 1255, 470, .2); plane('cessna', 1150, 622, Math.PI); plane('jetP', 1290, 520, -.6);
  if (typeof MAPR !== 'undefined') MAPR.push([1110, 300, 1200, 350, '#4a5866'], [1425, 230, 1455, 730, '#2c3036'], [1134, 600, 1241, 640, '#6c7680']);
  if (typeof TP_SPOTS !== 'undefined' && !TP_SPOTS.some(t => t[0] === 'Airport')) TP_SPOTS.push(['Airport', 1155, 370, 0]);
}
function airportTick() { if (!AIRPORT.built) { if (G && typeof ASSETS !== 'undefined' && ASSETS.props && ASSETS.props.cessna) buildAirport(); return; } const [px, pz] = playerXZ(); const on = Math.hypot(px - AIRPORT.cx, pz - AIRPORT.cz) < 520 && !(typeof INTERIOR !== 'undefined' && INTERIOR.on); if (AIRPORT.g.visible !== on) AIRPORT.g.visible = on; }
