'use strict';
// ======================================================================
//  Options: Video Settings (Minecraft-style), the full Controls list, and the F3 debug screen.
//  Open from the pause menu (Esc), the start screen, or F1 for controls.
// ======================================================================
const VOPTS = [
  ['graphics', 'Graphics', 'cycle', [['potato', 'Potato'], ['low', 'Fast'], ['mid', 'Fancy'], ['high', 'Fabulous!']], 'Fast: no shadows or post-processing. Fancy: shadows, bloom and colour grading. Fabulous!: adds ambient occlusion (heavy).'],
  ['render', 'Render Distance', 'slider', [2, 16, 1], 'How far the real city is built and drawn, in 64 m chunks. Lower is faster and uses less memory.'],
  ['sim', 'Simulation Distance', 'slider', [2, 12, 1], 'People and traffic farther than this (in chunks) are frozen until you come back. Police chasing you are never frozen.'],
  ['entity', 'Entity Distance', 'slider', [50, 500, 25], 'How far away pedestrians and traffic are still drawn (100% = 140 m).'],
  ['libBuildings', 'Real Building Models', 'toggle', null, 'Fill the city with real building models (Sketchfab). Off = the lighter textured blocks. Applies to blocks built after you change it.'],
  ['scanPeople', 'Scanned People', 'toggle', null, 'Mix photo-scanned, re-rigged people (Sketchfab) into the crowds. Off = only the original avatars.'],
  ['infected', 'Infected (Aftermath)', 'slider', [4, 40, 2], 'How many infected can be near you at once in the Aftermath mission. Lower it on old graphics chips.'],
  ['crowd', 'City Crowds', 'slider', [0, 1, .25], 'How packed downtown and the Helix District are. 100% ≈ 3,000 cars and 7,700 people (instanced; only those right next to you are full actors). 0% = the old light traffic.'],
  ['carDetail', 'Car Detail Distance', 'slider', [30, 240, 10], 'On-screen cars closer than this are drawn with the full real model; farther ones (and any out of view) use a light stand-in.'],
  ['builder', 'Chunk Builder', 'cycle', [['threaded', 'Threaded'], ['semi', 'Semi Blocking'], ['blocking', 'Fully Blocking']], 'Threaded: new city blocks are built a little each frame (smooth, things pop in). Semi Blocking: builds more per frame. Fully Blocking: shows a loading screen and builds everything in range at once.'],
  ['lod', 'Distant Horizons', 'toggle', null, 'Past your render distance, draw a cheap version of the real skyline instead of fog.'],
  ['fps', 'Max Framerate', 'cycle', [[30, '30 fps'], [60, '60 fps'], [120, '120 fps'], [0, 'Unlimited (VSync)']], 'Capping the framerate keeps an old laptop cooler and quieter.'],
  ['smooth', 'Smooth Lighting', 'toggle', null, 'Ambient occlusion: soft shadows in corners and under objects (only with Fabulous! graphics).'],
  ['shadows', 'Shadows', 'toggle', null, 'Sun shadows (Fancy and Fabulous! graphics).'],
  ['reflect', 'Reflections', 'toggle', null, 'Puddles, polished floors, cars and glass mirror the street around you (Fabulous! graphics). Off = they reflect the sky only.'],
  ['aa', 'Anti-aliasing', 'toggle', null, 'Smooths jagged edges in the post-processed picture (Fabulous! graphics; the lighter tiers use the graphics card\'s own).'],
  ['hitstop', 'Hit Stop', 'toggle', null, 'The action holds for a split second when a heavy hit lands.'],
  ['spatial', '3D Audio', 'toggle', null, 'Sounds come from where they happen, muffled by walls and distance, with an echo indoors and between towers. Best on headphones.'],
  ['fog', 'Fog', 'toggle', null, 'Distance haze. With it off you can see to the edge of the map.'],
  ['music', 'Music Volume', 'slider', [0, 1, .05], 'The car radio (N: next track · Shift+N: radio on/off). Paste your own playlist link below the settings.'],
  ['dj', 'Radio Announcer', 'toggle', null, 'The Helix FM announcer talks between songs: stations, news, weather, traffic and ads.'],
  ['speech', 'Spoken Dialogue', 'toggle', null, 'Every line of dialogue is spoken aloud (radio, conversations, people in the street). Off = subtitles only.'],
  ['musicFoot', 'Music On Foot', 'toggle', null, 'Keep the music playing when you get out of the car.'],
  ['fov', 'FOV', 'slider', [30, 110, 1], 'Field of view. Normal is 70–75.'],
  ['bright', 'Brightness', 'slider', [0, 100, 5], 'Moody to Bright.'],
  ['bob', 'View Bobbing', 'toggle', null, 'The camera bobs while you walk.'],
  ['particles', 'Particles', 'cycle', [[2, 'All'], [1, 'Decreased'], [0, 'Minimal']], 'Blood, dust, smoke and debris.'],
  ['gui', 'GUI Scale', 'cycle', [[0, 'Auto'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Size of the on-screen HUD.'],
  ['aniso', 'Anisotropic Filtering', 'cycle', [[1, 'Off'], [2, '2x'], [4, '4x'], [8, '8x']], 'Sharper textures on roads and floors at an angle.'],
];
const CONTROLS = [
  ['On foot', [['W A S D', 'Move'], ['Mouse', 'Look'], ['Left click', 'Fire'], ['V', 'Punch'], ['Left click (bare hands)', 'Punch: jab, cross, then a kick'], ['B', 'Kick (knocks people down)'], ['J', 'Phone: jobs, garage, ambulance, taxi, map'], ['T', 'Get in (or out of) the back of your taxi'], ['X', 'Nitro (with the upgrade)'], ['E (while aiming at someone)', 'Rob them / rob the shop clerk'], ['Space (at a low fence or wall)', 'Climb over'], ['N / Shift+N', 'Next track or station / radio on-off'], ['Right click', 'Aim down sights'], ['Shift', 'Sprint'], ['C / Ctrl', 'Crouch'], ['Space', 'Jump'], ['R', 'Reload'], ['1 / 2 / 3', 'Primary / sidearm / holster'], ['E', 'Interact: talk, doors, pick locks, search, buy, enter buildings and cars'], ['H', 'Use a trauma kit (IFAK)'], ['G', 'Surrender (hands up) — click to lash out, tap SPACE to break free']]],
  ['Driving', [['W / ↑', 'Accelerate'], ['S / ↓', 'Brake · reverse'], ['A D / ← →', 'Steer'], ['Shift', 'Handbrake'], ['V', 'Switch driver / chase camera'], ['Mouse', 'Look around'], ['1 2 3 4', 'Car radio: Helix · my playlist · One More Lawn · off'], ['E', 'Get out (or press the radio button you look at)'], ['Space (mash)', 'PIT manoeuvre when prompted']]],
  ['Arrests & fights', [['Space (tap fast)', 'Break free while you are pinned'], ['Left click', 'Hit the officer before they reach you']]],
  ['Menus', [['Esc', 'Pause · Video Settings · Controls · Save / Load'], ['I', 'Inventory'], ['M / Tab', 'City map'], ['Q', 'Radio'], ['1–9', 'Choose a dialogue option'], ['F1', 'This controls list'], ['F3', 'Debug screen (FPS, position, chunks)'], ['`', 'Cheat menu']]],
];
function setupOptions() {
  if ($('opts')) return;
  const el = document.createElement('div'); el.id = 'opts'; el.hidden = true;
  el.innerHTML = `<div class="ocard"><div class="otabs"><button data-t="video">Video Settings</button><button data-t="controls">Controls</button></div><div id="obody"></div><p id="otip"></p><div class="obtns"><button id="ocancel">Cancel</button><button id="odone">Save &amp; apply</button></div></div><div id="obusy" hidden><div>Applying your settings…</div></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) { drawOptions(t.dataset.t); return; } if (e.target.id === 'odone') saveOptions(); if (e.target.id === 'ocancel') closeOptions(); });
  addEventListener('keydown', e => { if (!el.hidden && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); closeOptions(); } }, true);
  for (const id of ['optsbtn', 'optsbtn2']) if ($(id)) $(id).onclick = () => openOptions('video');
  for (const id of ['ctrlbtn', 'ctrlbtn2']) if ($(id)) $(id).onclick = () => openOptions('controls');
}
/* nothing changes until you save: the switches write to a draft */
let ODRAFT = {};
const oval = k => k in ODRAFT ? ODRAFT[k] : k === 'graphics' ? (QUALITY.cur || VIDEO[k]) : VIDEO[k];
function draftSet(k, v) { const was = k === 'graphics' ? (QUALITY.cur || VIDEO[k]) : VIDEO[k]; if (v === was) delete ODRAFT[k]; else ODRAFT[k] = v; const n = Object.keys(ODRAFT).length, b = $('odone'); if (b) b.textContent = n ? `Save & apply (${n} change${n > 1 ? 's' : ''})` : 'Done'; if ($('ocancel')) $('ocancel').hidden = !n; }
function saveOptions() {
  const D = ODRAFT, ks = Object.keys(D); ODRAFT = {}; if (!ks.length) { closeOptions(); return; }
  const go = () => { try { for (const k of ks) if (k !== 'graphics') VIDEO[k] = D[k]; if ('graphics' in D) setVideo('graphics', D.graphics); else { saveVideo(); applyVideo(); if (['shadows', 'reflect'].some(k => k in D)) setQuality(QUALITY.cur); } } finally { $('obusy').hidden = true; closeOptions(); } };
  $('obusy').hidden = false; requestAnimationFrame(() => setTimeout(go, 30)); /* the note is on screen before the work starts */
}
function openOptions(tab) { setupOptions(); ODRAFT = {}; draftSet('', undefined); $('opts').hidden = false; drawOptions(tab || 'video'); if (document.pointerLockElement) document.exitPointerLock(); if (G && !G.ended) { G.paused = true; } }
function closeOptions() { ODRAFT = {}; $('opts').hidden = true; if (G && !G.ended && $('pause')) $('pause').hidden = false; }
function optLabel(o) {
  const [k, name, kind, spec] = o, v = oval(k);
  if (kind === 'toggle') return `${name}: ${v ? 'ON' : 'OFF'}`;
  if (kind === 'cycle') { const cur = v; const e = spec.find(x => x[0] === cur) || spec[0]; return `${name}: ${e[1]}`; }
  if (k === 'render' || k === 'sim') return `${name}: ${v} chunks`;
  if (k === 'entity') return `${name}: ${v}%`;
  if (k === 'carDetail') return `${name}: ${v} m`;
  if (k === 'infected') return `${name}: ${v}`;
  if (k === 'music') return `${name}: ${v <= 0 ? 'OFF' : Math.round(v * 100) + '%'}`;
  if (k === 'crowd') return `${name}: ${v <= 0 ? 'OFF' : Math.round(v * 100) + '%'}`;
  if (k === 'fov') return `${name}: ${v >= 70 && v <= 75 ? 'Normal (' + v + ')' : v >= 110 ? 'Quake Pro' : v}`;
  if (k === 'bright') return `${name}: ${v <= 0 ? 'Moody' : v >= 100 ? 'Bright' : v + '%'}`;
  return `${name}: ${v}`;
}
function drawOptions(tab) {
  document.querySelectorAll('#opts .otabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  const body = $('obody'); $('otip').textContent = '';
  if (tab === 'controls') {
    body.className = 'ctl'; body.innerHTML = CONTROLS.map(([h, rows]) => `<h4>${h}</h4>` + rows.map(([k, d]) => `<div><kbd>${k}</kbd><span>${d}</span></div>`).join('')).join('');
    return;
  }
  body.className = 'vgrid'; body.innerHTML = '';
  for (const o of VOPTS) {
    const [k, , kind, spec, tip] = o; let w;
    if (kind === 'slider') {
      w = document.createElement('label'); w.className = 'vsl'; const sp = document.createElement('span'); const r = document.createElement('input'); r.type = 'range'; r.min = spec[0]; r.max = spec[1]; r.step = spec[2]; r.value = oval(k);
      sp.textContent = optLabel(o); r.oninput = () => { draftSet(k, +r.value); sp.textContent = optLabel(o); }; w.append(r, sp);
    } else {
      w = document.createElement('button'); w.className = 'vbtn'; w.textContent = optLabel(o);
      w.onclick = () => { if (kind === 'toggle') draftSet(k, !oval(k)); else { const cur = oval(k); const i = spec.findIndex(x => x[0] === cur); draftSet(k, spec[(i + 1) % spec.length][0]); } w.textContent = optLabel(o); };
    }
    w.onmouseenter = () => { $('otip').textContent = tip; }; body.appendChild(w);
  }
}
function setVideo(k, v) {
  if (k === 'graphics') { setQuality(v); document.querySelectorAll('.q').forEach(b => b.classList.toggle('on', b.dataset.q === v)); try { const m = JSON.parse(sessionStorage.getItem('cp_menu') || '{}'); m.q = v; sessionStorage.setItem('cp_menu', JSON.stringify(m)); } catch (e) {} }
  else VIDEO[k] = v;
  saveVideo(); applyVideo();
}
// ---------- F3 debug screen ----------
function debugHUD(raw) {
  let el = $('dbg');
  if (!VIDEO.f3) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('pre'); el.id = 'dbg'; document.body.appendChild(el); }
  el.hidden = false; debugHUD.n = (debugHUD.n || 0) + 1; debugHUD.acc = (debugHUD.acc || 0) + raw; if (debugHUD.acc < .25) return;
  const fps = Math.round(debugHUD.n / debugHUD.acc); debugHUD.n = 0; debugHUD.acc = 0;
  debugHUD.perf = typeof DRAWSTATS !== 'undefined' ? `draw calls ${DRAWSTATS.calls} · triangles ${(DRAWSTATS.tris / 1e6).toFixed(2)} M` : '';
  const [px, pz] = typeof playerXZ === 'function' ? playerXZ() : [0, 0], yaw = ((P.yaw % TAU) + TAU) % TAU, dirs = ['north (−Z)', 'north-west', 'west (−X)', 'south-west', 'south (+Z)', 'south-east', 'east (+X)', 'north-east'];
  const units = Object.keys(DIST.built).filter(k => k.includes('|')), vis = units.filter(k => DIST.built[k].group.visible).length, want = WORLD.units.length;
  const ents = ACTORS.filter(a => !a.gone), drawn = ents.filter(a => a.m && a.m.g.visible).length, simR = VIDEO.sim * CHUNK;
  const sim = ents.filter(a => Math.max(Math.abs(a.x - px), Math.abs(a.z - pz)) <= simR).length + TRAFFIC.filter(V => Math.max(Math.abs(V.x - px), Math.abs(V.z - pz)) <= simR).length;
  const info = renderer.info.render, mem = renderer.info.memory;
  el.textContent = [debugHUD.perf,
    `Containment Protocol  (${fps} fps${VIDEO.fps ? ' / ' + VIDEO.fps + ' cap' : ''})`,
    `Graphics: ${QUALITY.cur}  Render ${VIDEO.render}  Sim ${VIDEO.sim}  Entity ${VIDEO.entity}%  Builder: ${VIDEO.builder}`,
    '',
    `XYZ: ${px.toFixed(2)} / ${(P.y || 0).toFixed(2)} / ${pz.toFixed(2)}`,
    `Chunk: ${chunkOf(px)} ${chunkOf(pz)}  (${((px % CHUNK) + CHUNK) % CHUNK | 0}, ${((pz % CHUNK) + CHUNK) % CHUNK | 0} in chunk)`,
    `Facing: ${dirs[Math.round(yaw / (TAU / 8)) % 8]}`,
    `District: ${DIST.cur ? DISTRICTS[DIST.cur].name : '-'}${typeof INTERIOR !== 'undefined' && INTERIOR.on ? '  · inside ' + INTERIOR.tower.name + ', floor ' + INTERIOR.floor : ''}`,
    '',
    `Units: ${units.length} loaded, ${vis} drawn, ${want} in the world  · last build ${WORLD.lastMs.toFixed(0)} ms`,
    `Entities: ${drawn}/${ents.length} people drawn, ${TRAFFIC.length} cars  · ${sim} simulated`,
    typeof AMB !== 'undefined' && AMB.state >= 3 && AMB.group && AMB.group.visible ? `Downtown crowd: ${AMB.cars.filter(c => !c.dead).length} cars, ${AMB.peds.filter(p => !p.dead).length} people · ${AMB.carProm.size}+${AMB.pedProm.size} full actors near you` : '',
    `Draw calls: ${info.calls}  Triangles: ${(info.triangles / 1000).toFixed(0)}k  Geometries: ${mem.geometries}  Textures: ${mem.textures}`,
    `Colliders: ${BOXES.length}  Lights: ${LIGHTPTS.length}  Doors: ${DOORS.length}`,
  ].join('\n');
}
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'F3') { e.preventDefault(); VIDEO.f3 = !VIDEO.f3; }
  if (e.code === 'F1') { e.preventDefault(); if ($('opts') && !$('opts').hidden) closeOptions(); else openOptions('controls'); }
});
