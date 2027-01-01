'use strict';
// ======================================================================
//  Winning isn't an end screen any more. A short scene in the institute's east lot: police cars with their
//  lights going, your manager shakes your hand, a TV reporter does her piece to camera (with camera flashes),
//  then "two days later" you're back on the street in free roam with the reward:
//   - stopped them at the institute (the virus never left): +$50,000 and one more clearance level
//   - stopped them in the chase or at the safehouse: +$75,000, and the police go easy on you for 8 minutes
// ======================================================================
const WINCUT = { on: false };
{ const _se = showEnding; showEnding = function (kind, o) {
  if (/^win[123]$/.test(kind) && !G.rogue && !WINCUT.on) { G.pendingEnd = null; winCutscene(kind, (o && o.text) || ''); return; }
  return _se(kind, o); }; }
function winCutscene(kind, text) {
  const early = kind === 'win1', N = G.name || 'Officer';
  if (P.inCar) { exitCarCockpit(); camera.rotation.z = 0; } AU.engineSet(false); AU.sirenSet(false); closeUI();
  WINCUT.on = true; WINCUT.done = false; WINCUT.t = 0; WINCUT.kind = kind; WINCUT.text = text; WINCUT.early = early; $('fade').style.opacity = 1;
  document.body.classList.add('wincut'); if (!$('wincutCss')) { const st = document.createElement('style'); st.id = 'wincutCss'; st.textContent = 'body.wincut>*:not(canvas):not(#subs):not(#fade):not(#respawnCard):not(#flash){visibility:hidden!important} #flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:30;transition:opacity .12s}'; document.head.appendChild(st); const f = document.createElement('div'); f.id = 'flash'; document.body.appendChild(f); }
  try { document.exitPointerLock(); } catch (e) {}
  AU.stopAll && AU.alarm && AU.alarm(false);
  /* the cast, in the east lot */
  const cx = 7, cz = 27, mk = (name, look, x, z, h) => { let m = null; try { m = makeAvatar(name, look); scene.add(m.g); m.g.position.set(x, 0, z); m.g.rotation.y = h; if (m.acts && m.acts.idle) m.acts.idle.play(); } catch (e) {} return m; };
  const avs = Object.keys(ASSETS.avatars || {}), find = re => avs.find(n => re.test(n)) || avs[0];
  WINCUT.me = mk(find(/Security_Male/), LOOKS.guard || LOOKS.civilian, cx - .55, cz, Math.PI / 2);
  WINCUT.mgr = mk(find(/Business_Male/), LOOKS.civilian, cx + .55, cz, -Math.PI / 2);
  WINCUT.rep = mk(find(/Female/), LOOKS.civilian, cx + 2.8, cz + 3.2, Math.PI);
  WINCUT.cam = mk(find(/Male_Adult/), LOOKS.civilian, cx + 2.8, cz + 6.2, 0);
  if (WINCUT.cam) { const cb = new THREE.Mesh(new THREE.BoxGeometry(.22, .25, .5), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .4 })); cb.position.set(.18, 1.62, .15); WINCUT.cam.g.add(cb); }
  if (WINCUT.rep) { const mic = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .22, 8), new THREE.MeshStandardMaterial({ color: 0x222222 })); mic.position.set(.22, 1.35, .25); mic.rotation.x = -.6; WINCUT.rep.g.add(mic); }
  WINCUT.cars = []; for (const [x, z, h] of [[cx - 6, cz + 6, .4], [cx + 7, cz + 7, -.5]]) { try { const V = makeVehicle('police'); V.x = x; V.z = z; V.h = h; V.lightsOn = true; placeVehicle(V); VEH.push(V); WINCUT.cars.push(V); } catch (e) {} }
  P.x = cx; P.z = cz + 10; P.inCar = null; /* keep the city around the lot loaded */
  later(.8, () => { $('fade').style.opacity = 0; });
  const say_ = (w, t, at) => later(at, () => { if (WINCUT.on) say(w, t, false, 5); });
  say_('Whitfield', early ? `${N}. You kept it in the vault. I don't know what to say. Thank you.` : `${N}. You went after them and you brought it back. Thank you.`, 1.6);
  say_('Reporter', early ? 'I\'m outside the Helix Biocontainment Institute, where earlier today an armed crew tried to steal one of the most dangerous samples in the country.' : 'I\'m outside the Helix Biocontainment Institute, where an armed crew got away with a dangerous sample, and didn\'t get far.', 6.2);
  say_('Reporter', early ? `They never made it out. Police say one security officer, ${N}, held them off until help arrived.` : `After a chase across the city, police say security officer ${N} stopped them and recovered the sample, intact.`, 11.5);
}
function winCutTick(dt) {
  const W = WINCUT; if (!W.on) return false; W.t += dt; const t = W.t, cx = 7, cz = 27;
  for (const m of [W.me, W.mgr, W.rep, W.cam]) if (m && m.mixer) m.mixer.update(dt);
  /* the handshake: right hands meet between them and pump */
  if (t > 1.2 && t < 5 && W.me && W.mgr && typeof ccdArm === 'function') { const pump = Math.sin(t * 9) * .05 * (t < 4 ? 1 : 0); const hx = cx, hy = 1.0 + pump, hz = cz + .05; const v = new THREE.Vector3(hx, hy, hz); if (W.me.armR) ccdArm(W.me.armR, v, 5); if (W.mgr.armR) ccdArm(W.mgr.armR, v, 5); }
  /* camera flashes */
  if (t > 1.5 && t < 6 && Math.random() < dt * 1.6) { const f = $('flash'); f.style.opacity = .55; setTimeout(() => f.style.opacity = 0, 70); AU.tone(3000, .03, 'square', .03); }
  for (const V of W.cars) V.lightsOn = true;
  /* camera moves: wide on the handshake, then the reporter's piece to camera */
  if (t < 6) { const k = t / 6; camera.position.set(cx - 4.5 + k * 1.5, 1.9 - k * .2, cz + 7.5 - k * 2); camera.lookAt(cx, 1.35, cz); }
  else { const k = Math.min(1, (t - 6) / 10); camera.position.set(cx + 2.8 + .3 * Math.sin(t * .4), 1.6, cz + 5.6 - k * .6); camera.lookAt(cx + 2.8, 1.45, cz + 3.2); }
  camera.fov = VIDEO.fov - 15; camera.updateProjectionMatrix();
  if (t > 17 && !W.done) { W.done = true; $('fade').style.opacity = 1; later(1.2, winCutEnd); }
  return true;
}
function winCutEnd() {
  const W = WINCUT; W.on = false; document.body.classList.remove('wincut');
  for (const m of [W.me, W.mgr, W.rep, W.cam]) if (m) scene.remove(m.g); for (const V of W.cars) { V.gone = true; scene.remove(V.g); const i = VEH.indexOf(V); if (i >= 0) VEH.splice(i, 1); }
  /* two days later: free roam, the reward, the story's loose ends cleared */
  const reward = W.early ? 50000 : 75000; G.money += reward; G.wins = (G.wins || 0) + 1;
  if (W.early) G.clearBonus = (G.clearBonus || 0) + 1; else G.lenientUntil = G.time + 480;
  G.phase = 'free'; G.raidDone = true; G.hideT = null; G.carrier = null; G.chaseT = null; G.ended = false; G.pendingEnd = null; G.firedRadio = true; /* no more manager radio rules */
  Object.assign(WANTED, { stars: 0, hot: false, cold: false });
  for (const a of ACTORS) if (a.team === 'robber' && !a.gone) removeActor(a);
  P.x = 6; P.z = 52; P.y = 0; P.yaw = Math.PI; P.alive = true; P.hp = 100; camera.fov = VIDEO.fov; camera.updateProjectionMatrix();
  if (typeof respawnCard === 'function') respawnCard('Two days later', W.early ? `+${money(reward)} reward · clearance level ${D.clear + G.clearBonus}` : `+${money(reward)} reward · the police owe you one`);
  later(1.8, () => { $('fade').style.opacity = 0; setObj('Free roam. Your phone (J) has jobs, taxis and more. A garage lot is for sale downtown.'); toast(W.early ? `Reward: ${money(reward)}, and your badge now opens clearance level ${D.clear + G.clearBonus} doors.` : `Reward: ${money(reward)}. For the next 8 minutes the police will go easy on you.`, 6); if (typeof saveGame === 'function') saveGame(); });
}
/* the extra clearance level opens doors; leniency: one star less for a crime, and they arrest rather than shoot */
{ const _cr = crime; crime = function (level, desc) { if (G && G.lenientUntil > G.time && desc !== 'cheat menu') level = Math.max(1, level - 1); return _cr(level, desc); }; }
