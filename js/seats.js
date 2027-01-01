'use strict';
// ======================================================================
//  Who sits where: every car has a marker in the middle of its driver's
//  seat, and whoever drives is fixed to it (to the car itself: its
//  slopes, turns and bumps) until they are dragged out.
//   SEATS   measured from each model, in metres, in the car's own frame:
//           x to the left, y = top of the cushion under the hips, z ahead,
//           floor = height of the floor by the pedals, wheel = where the
//           hands go, roof = lining above the head
//  The pose is worked out once when someone takes the seat (leaned back,
//  feet by the pedals, hands on the wheel); after that it costs nothing.
// ======================================================================
const SEATS = {
  fairheaven: { x: .34, y: .45, z: 0.09, floor: .33, wheel: [.78, .33] }, cop: { x: .34, y: .45, z: 0.05, floor: .33, wheel: [.78, .29], roof: 1.3 }, kiri: { x: .33, y: .45, z: 0.14, floor: .33, wheel: [.78, .38] },
  negotiator: { x: .35, y: .47, z: 0.10, floor: .32, wheel: [.84, .36] }, riverside: { x: .35, y: .48, z: 0.18, floor: .35, wheel: [.81, .42] }, taxi: { x: .35, y: .71, z: 0.38, floor: .37, wheel: [1.07, .65], roof: 1.66 },
  shvan: { x: .41, y: .84, z: 1.03, floor: .57, wheel: [1.19, 1.35], roof: 1.87 }, ambulance: { x: .41, y: .83, z: 1.09, floor: .56, wheel: [1.18, 1.41], roof: 1.9 }, lct95: { x: .54, y: 1.03, z: 1.71, floor: .85, wheel: [1.47, 2.03], roof: 2.18 }, armored: { x: .57, y: 1.21, z: .71, floor: .99, wheel: [1.61, 1.03], roof: 2.43 },
  x_corolla: { x: .4, y: .55, z: .1, floor: .34, wheel: [.92, .46] }, x_smart: { x: .35, y: .52, z: -.1, floor: .2, wheel: [.93, .28] }, x_model3: { x: .4, y: .42, z: .05, floor: .2, wheel: [.82, .44] }, x_cybertruck: { x: .45, y: .83, z: 0.54, floor: .57, wheel: [1.2, .8], roof: 1.75 }, x_escalade: { x: .45, y: .79, z: .14, floor: .57, wheel: [1.15, .68], roof: 1.87 },
};
function seatSpec(V) { const M = V.model, S = M && SEATS[M.name]; if (S) return S; const E = driverEye(V), x = E.x != null ? E.x : .37; return { x, y: Math.max(.4, E.y - .68), z: (E.z || 0) + .2, floor: Math.max(.3, E.y - .85), wheel: [E.y - .32, (E.z || 0) + .55] }; }
/* the marker itself: an empty object that is part of the car */
function seatMark(V) { const S = seatSpec(V); let m = V.seatMark; if (!m) { m = V.seatMark = new THREE.Object3D(); m.name = 'driver seat'; } m.position.set(S.x, S.y, S.z); return m; }

const _stQ = new THREE.Quaternion(), _stQ2 = new THREE.Quaternion(), _stR = new THREE.Vector3(), _stF = new THREE.Vector3(), _stU = new THREE.Vector3(), _stA = new THREE.Vector3(), _stB = new THREE.Vector3();
const seatTurn = (b, k) => rotBoneWorld(b, _stQ.setFromAxisAngle(_stR, k));
/* sitting in a car rather than on a chair: leaned back, legs out in front. drop: hips above the floor */
function seatBody(m, drop, lean) {
  m.g.updateMatrixWorld(true); m.g.getWorldQuaternion(_stQ2); _stR.set(1, 0, 0).applyQuaternion(_stQ2); _stU.set(0, 1, 0).applyQuaternion(_stQ2); _stF.set(0, 0, 1).applyQuaternion(_stQ2);
  seatTurn(m.pelvis, -lean); if (m.neck) seatTurn(m.neck, lean * .9);
  for (const s of ['L', 'R']) { const th = m.B(s + '_Thigh'), ca = m.B(s + '_Calf'), ft = m.B(s + '_Foot'); if (!th || !ca || !ft) continue; th.getWorldPosition(_stA); ca.getWorldPosition(_stB); const l = _stA.distanceTo(_stB) + _stB.distanceTo(ft.getWorldPosition(new THREE.Vector3())), d = drop - .08, r = Math.sqrt(Math.max(.05, l * l * .74 - d * d));
    legIK(th, ca, ft, _stA.addScaledVector(_stU, -d).addScaledVector(_stF, r).clone(), _stF.x, _stF.z); seatTurn(ft, -.55); }
}
/* poses m for V's seat, once, and returns where their origin goes in the car's frame */
function seatPose(m, V) {
  const S = seatSpec(V), g = m.g, roof = S.roof || ((V.model ? V.model.roofY : 1.45) - .05); g.position.set(0, 0, 0); g.quaternion.set(0, 0, 0, 1); g.scale.setScalar(.95); const off = new THREE.Vector3(); let lean = .2;
  for (let k = 0; k < 3; k++) { const A = m.acts.sit; m.mixer.stopAllAction(); if (A) { A.reset(); A.play(); } m.state = 'sit'; m.mixer.update(.5); m.inner.position.y = 0; seatBody(m, S.y + .09 - S.floor, lean); m.pelvis.getWorldPosition(_stA); off.set(S.x - _stA.x, S.y + .09 - _stA.y, S.z - _stA.z); const over = m.head.getWorldPosition(_stB).y + off.y + .22 - roof; if (over <= 0) break; if (k < 2) lean += .17; else off.y -= Math.min(.1, over); } /* tall people under a low roof lean back further, then sink into the seat a little */
  for (const [ch, s] of [[m.armL, 1], [m.armR, -1]]) ccdArm(ch, _stA.set(S.x + s * .15, S.wheel[0] + .03, S.wheel[1] - .07).sub(off).clone(), 10);
  return off;
}
/* puts a driver on their marker, wherever the car is now */
function seatPlace(D) { const V = D.V, g = D.m.g; if (!V || !D.off) return; if (!V.seatMark || V.seatMark.parent !== V.g) V.g.add(seatMark(V)); seatMark(V); g.quaternion.copy(V.g.quaternion); g.position.copy(D.off).applyQuaternion(V.g.quaternion).add(V.g.position); }
/* how high the origin of someone sitting upright has to be for their hips to rest on the marker (the person you drag out) */
function seatRise(m, S) { if (!m || !m.pelvis) return S.y - .5; m.g.updateMatrixWorld(true); return S.y + .09 - (m.pelvis.getWorldPosition(_stA).y - m.g.position.y); }
{ /* the last word each frame, after every car has moved */ const _st = step; step = function (dt) { _st(dt); for (const D of DRIVERS.pool) if (D.V && D.m.g.visible) seatPlace(D); };
  /* the driver being dragged out is still in the driving position until they leave the seat */
  const _aa = animateAvatar; animateAvatar = function (a, dt) { _aa(a, dt); const S = a.carSeat; if (S && a.alive && a.m && a.m.pelvis && a.m.B) { seatBody(a.m, S.y + .09 - S.floor, a.carLean || .15);
    /* under a low roof they lean back until their head is clear of it */
    if (a.carRoof && a.m.head) for (let k = 0; k < 4 && (a.carLean || .15) < .6; k++) { a.m.g.updateMatrixWorld(true); if (a.m.head.getWorldPosition(_stB).y + .23 <= a.carRoof) break; a.carLean = (a.carLean || .15) + .1; seatBody(a.m, S.y + .09 - S.floor, a.carLean); } } }; }
