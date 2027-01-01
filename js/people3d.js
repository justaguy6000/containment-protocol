'use strict';
// ======================================================================
//  Re-rigged people: photo-scanned Renderpeople characters and Mixamo-rigged officers from Sketchfab (CC-BY 4.0,
//  see assets/CREDITS.txt). The game's animations were made for the Rocketbox skeleton, so each new character gets
//  its own copy of every clip, retargeted at load time:
//    - every mapped bone takes the source bone's rotation relative to its rest pose (world space),
//    - limbs are first aligned rest-direction to rest-direction, so T-posed and A-posed models both come out right,
//    - the hips follow the source's vertical bob, scaled to the new character's height.
// ======================================================================
const PEOPLE_FILES = { rp_eric: 'rp', rp_carla: 'rp', rp_nathan: 'rp', rp_sophia: 'rp', rp_manuel: 'rp', rp_claudia: 'rp', in3d_man: 'in3d', mx_valery: 'mixamo', mx_police: 'mixamo', mx_police_f: 'mixamo' };
const PEOPLE_FEM = new Set(['rp_carla', 'rp_sophia', 'rp_claudia', 'mx_valery', 'mx_police_f']);
const PEOPLE_LOOKS = { civilian: [['rp_eric', 'rp_nathan', 'rp_manuel', 'in3d_man'], ['rp_carla', 'rp_sophia', 'rp_claudia', 'mx_valery']], manager: [['rp_eric'], ['rp_carla', 'rp_claudia']], reception: [['rp_eric', 'rp_nathan'], ['rp_carla', 'rp_sophia']], director: [['rp_eric'], ['rp_claudia']], police: [['mx_police'], ['mx_police_f']] };
// Rocketbox bone → equivalent on each rig (names are matched without numeric suffixes / prefixes)
const RIG_MAP = {
  rp: { Pelvis: 'hip', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck', Head: 'head', L_Clavicle: 'shoulder_l', L_UpperArm: 'upperarm_l', L_Forearm: 'lowerarm_l', L_Hand: 'hand_l', R_Clavicle: 'shoulder_r', R_UpperArm: 'upperarm_r', R_Forearm: 'lowerarm_r', R_Hand: 'hand_r', L_Thigh: 'upperleg_l', L_Calf: 'lowerleg_l', L_Foot: 'foot_l', L_Toe0: 'ball_l', R_Thigh: 'upperleg_r', R_Calf: 'lowerleg_r', R_Foot: 'foot_r', R_Toe0: 'ball_r' },
  mixamo: { Pelvis: 'Hips', Spine: 'Spine', Spine1: 'Spine1', Spine2: 'Spine2', Neck: 'Neck', Head: 'Head', L_Clavicle: 'LeftShoulder', L_UpperArm: 'LeftArm', L_Forearm: 'LeftForeArm', L_Hand: 'LeftHand', R_Clavicle: 'RightShoulder', R_UpperArm: 'RightArm', R_Forearm: 'RightForeArm', R_Hand: 'RightHand', L_Thigh: 'LeftUpLeg', L_Calf: 'LeftLeg', L_Foot: 'LeftFoot', L_Toe0: 'LeftToeBase', R_Thigh: 'RightUpLeg', R_Calf: 'RightLeg', R_Foot: 'RightFoot', R_Toe0: 'RightToeBase' },
};
RIG_MAP.in3d = { Pelvis: 'pelvis', Spine: 'spine1', Spine1: 'spine2', Spine2: 'spine3', Neck: 'neck', Head: 'head', L_Clavicle: 'left_collar', L_UpperArm: 'left_shoulder', L_Forearm: 'left_elbow', L_Hand: 'left_wrist', R_Clavicle: 'right_collar', R_UpperArm: 'right_shoulder', R_Forearm: 'right_elbow', R_Hand: 'right_wrist', L_Thigh: 'left_hip', L_Calf: 'left_knee', L_Foot: 'left_ankle', L_Toe0: 'left_ankle_end', R_Thigh: 'right_hip', R_Calf: 'right_knee', R_Foot: 'right_ankle', R_Toe0: 'right_ankle_end' };
const PEOPLE_CLIPS = ['m_idle_neutral_01', 'f_idle_neutral_01', 'm_walk_neutral_01', 'f_walk_neutral_01', 'm_run_neutral_01', 'f_run_neutral_01', 'm_sit_chair_breathe_01', 'm_gestic_talk_neutral_01', 'm_crouch_idle'];
const RIG_CHILD = { Pelvis: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', L_Clavicle: 'L_UpperArm', L_UpperArm: 'L_Forearm', L_Forearm: 'L_Hand', R_Clavicle: 'R_UpperArm', R_UpperArm: 'R_Forearm', R_Forearm: 'R_Hand', L_Thigh: 'L_Calf', L_Calf: 'L_Foot', L_Foot: 'L_Toe0', R_Thigh: 'R_Calf', R_Calf: 'R_Foot', R_Foot: 'R_Toe0' };
const rigKey = n => String(n).replace(/^mixamorig[:_]?/, '').replace(/^rp_[a-z]+_(animated|rigged|posed)_\d+_[a-z]+_/i, '').replace(/_\d+$/, '');
function loadPeopleModels(gl, start, done) {
  ASSETS.people = {};
  for (const n in PEOPLE_FILES) { start(); gl.load('assets/people/' + n + '.glb', g => { ASSETS.people[n] = { scene: g.scene, rig: PEOPLE_FILES[n], scale: personScale(g.scene, n) }; prep(g.scene); done(); }, undefined, () => done()); }
}
// real height from the skeleton (some scans are in centimetres with no unit scale)
function personScale(scene, n) {
  scene.updateMatrixWorld(true); const map = RIG_MAP[PEOPLE_FILES[n]], tb = {}; scene.traverse(o => { if (o.isBone) tb[rigKey(o.name)] = o; });
  const head = tb[map.Head], foot = tb[map.L_Foot] || tb[map.R_Foot]; if (!head || !foot) return 1;
  const h = head.getWorldPosition(new THREE.Vector3()).y - foot.getWorldPosition(new THREE.Vector3()).y + .0; const want = (PEOPLE_FEM.has(n) ? 1.66 : 1.77) - .2; // head joint ≈ 20 cm below the top of the head, foot joint ≈ ankle
  return h > 1e-6 ? want / h : 1;
}
// find a Rocketbox bone by its short name (Bip01_Pelvis / Bip01 Pelvis …)
function rbBone(bones, k) { return bones['Bip01_' + k] || bones['Bip01 ' + k] || bones['Bip01' + k] || null; }
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function retargetPeopleClips(name) {
  const P_ = ASSETS.people[name]; if (!P_ || P_.clips) return P_ && P_.clips;
  const map = RIG_MAP[P_.rig], fem = PEOPLE_FEM.has(name);
  const srcName = fem ? 'Female_Adult_01' : 'Male_Adult_05'; if (!ASSETS.avatars[srcName]) return null;
  const src = THREE.SkeletonUtils.clone(ASSETS.avatars[srcName].scene), tgt = THREE.SkeletonUtils.clone(P_.scene);
  const sb = {}; src.traverse(o => { if (o.isBone) sb[o.name] = o; });
  const tb = {}; tgt.traverse(o => { if (o.isBone) tb[rigKey(o.name)] = o; });
  const pairs = Object.keys(map).map(k => [k, rbBone(sb, k), tb[map[k]]]).filter(p => p[1] && p[2]);
  src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  // rest poses (world rotation, and world direction toward the mapped child)
  const rest = new Map();
  for (const [k, s, t] of pairs) {
    const R = { qs0: s.getWorldQuaternion(new THREE.Quaternion()), qt0: t.getWorldQuaternion(new THREE.Quaternion()), align: new THREE.Quaternion() };
    const ck = RIG_CHILD[k], sc = ck && rbBone(sb, ck), tc = ck && tb[map[ck]];
    if (sc && tc) { const ds = sc.getWorldPosition(_v1).sub(s.getWorldPosition(_v2)).normalize(), dt = tc.getWorldPosition(_v3).sub(t.getWorldPosition(_v2)).normalize(); R.align.setFromUnitVectors(dt.clone(), ds.clone()); }
    rest.set(t, R);
  }
  const sPel = rbBone(sb, 'Pelvis'), tHip = tb[map.Pelvis], sY0 = sPel.getWorldPosition(new THREE.Vector3()).y, tY0 = tHip ? tHip.getWorldPosition(new THREE.Vector3()).y : 1, k = tY0 / Math.max(.1, sY0), tHip0 = tHip ? tHip.position.clone() : null;
  const order = []; tgt.traverse(o => { if (o.isBone) order.push(o); }); // parents before children
  const restLocal = new Map(order.map(b => [b, b.quaternion.clone()]));
  const mixer = new THREE.AnimationMixer(src), clips = {}, fps = 24;
  for (const cn of PEOPLE_CLIPS) {
    const clip = ASSETS.clips[cn]; if (!clip || (fem ? /^m_(idle|walk|run)_neutral/.test(cn) && ASSETS.clips['f' + cn.slice(1)] : /^f_/.test(cn))) continue; /* only the clips makePerson plays */
    mixer.stopAllAction(); const act = mixer.clipAction(clip); act.reset().play();
    const n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n), qv = new Map(pairs.map(p => [p[2], new Float32Array(n * 4)])), hv = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = Math.min(clip.duration, i / fps); times[i] = t; mixer.setTime(t); src.updateMatrixWorld(true);
      for (const b of order) b.quaternion.copy(restLocal.get(b)); tgt.updateMatrixWorld(true);
      for (const [, s, tbn] of pairs) { // parents come first in `pairs` (Pelvis → spine → limbs)
        const R = rest.get(tbn), qs = s.getWorldQuaternion(_q1), delta = _q2.copy(qs).multiply(_q3.copy(R.qs0).invert());
        const want = delta.multiply(_q3.copy(R.align)).multiply(R.qt0); // world rotation we want for the target bone
        const pq = tbn.parent ? tbn.parent.getWorldQuaternion(_q3) : _q3.identity();
        tbn.quaternion.copy(pq.invert().multiply(want)); tbn.updateMatrixWorld(true);
        qv.get(tbn).set([tbn.quaternion.x, tbn.quaternion.y, tbn.quaternion.z, tbn.quaternion.w], i * 4);
      }
      if (tHip) { const dy = (sPel.getWorldPosition(_v1).y - sY0) * k, sc = tHip.parent ? tHip.parent.getWorldScale(_v2).y : 1; hv.set([tHip0.x, tHip0.y + dy / (sc || 1) * 0, tHip0.z], i * 3); }
    }
    const tracks = []; for (const [b, v] of qv) tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, v));
    clips[cn] = new THREE.AnimationClip(cn, clip.duration, tracks);
  }
  mixer.stopAllAction(); P_.clips = clips; return clips;
}
// called by makeAvatar for a re-rigged character: same interface as a Rocketbox avatar
function makePerson(name, look) {
  const P_ = ASSETS.people[name], clips = retargetPeopleClips(name); if (!P_ || !clips) return null;
  const model = THREE.SkeletonUtils.clone(P_.scene), g = new THREE.Group(); g.rotation.order = 'YXZ'; const inner = new THREE.Group(); g.add(inner); inner.add(model); inner.scale.setScalar(P_.scale || 1);
  const bones = {}; model.traverse(o => { if (o.isBone) bones[rigKey(o.name)] = o; }); const map = RIG_MAP[P_.rig], B = k => bones[map[k]] || null;
  const fem = PEOPLE_FEM.has(name), mixer = new THREE.AnimationMixer(model), acts = {};
  for (const [k, mc, fc] of [['idle', 'm_idle_neutral_01', 'f_idle_neutral_01'], ['walk', 'm_walk_neutral_01', 'f_walk_neutral_01'], ['run', 'm_run_neutral_01', 'f_run_neutral_01'], ['sit', 'm_sit_chair_breathe_01'], ['talk', 'm_gestic_talk_neutral_01'], ['crouch', 'm_crouch_idle']]) { const c = clips[fem && fc && clips[fc] ? fc : mc]; if (c) acts[k] = mixer.clipAction(c); }
  if (name === 'mx_police_f') model.traverse(o => { const m = o.material; if (m && /Bodymat/.test(m.name) && !m.userData.tan) { m.userData.tan = true; m.color.setRGB(.66, .52, .44); } });
  const spine = new THREE.Group(); spine.position.y = 1.03; g.add(spine);
  let gun = null, gunInfo = null;
  if (look.gun) { const id = look.gun === 'rifle' ? (look === LOOKS.police ? 'm4' : 'hk416') : look.gun === 'akm' ? 'akm' : 'g17'; gunInfo = gunModel(id, true); gun = gunInfo.group; gun.rotation.order = 'YXZ'; spine.add(gun); }
  return { g, inner, model, bones, mixer, acts, state: null, avatar: true, fem, name, spine, body: spine, rerig: true, B,
    head: B('Head'), neck: B('Neck'), pelvis: B('Pelvis'), armR: [B('R_UpperArm'), B('R_Forearm'), B('R_Hand')], armL: [B('L_UpperArm'), B('L_Forearm'), B('L_Hand')], gun, gunInfo, holster: !!look.holster, hs: 1 };
}
