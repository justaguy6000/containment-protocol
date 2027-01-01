'use strict';
// ======================================================================
//  Rendering pipeline: HDR render targets -> (SSAO) -> bloom -> ACES filmic
//  grade; height fog with sun in-scattering; rim light + subsurface
//  scattering approximation on skin; procedural noise normal/roughness.
// ======================================================================
let COMPOSER = null, PASSES = {};
// ---------- quality management: GPU tier detection + frame-rate watchdog ----------
const QUALITY = { cur: null, tier: 'mid', gpu: '', order: ['high', 'mid', 'low', 'potato'] };
function gpuTier() {
  let r = '';
  try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) {}
  QUALITY.gpu = r;
  if (/swiftshader|llvmpipe|softpipe|software/i.test(r)) return 'low';
  if (/HD Graphics( [2-5]\d{3})?(?! [6-9]\d{2})|SNB|IVB|HSW|Sandy ?bridge|Ivy ?bridge|Haswell|NVS|GF1\d\d|GT2\d\d|GeForce (G|GT )?[1-7]\d\dM|Mali-[GT][2-7]\d|Adreno \(TM\) [2-5]\d\d|PowerVR|G41|GMA/i.test(r)) return 'low';
  if (/\bArc\b|Arc\(TM\)|Xe Graphics|Xe-LPG|Radeon\(TM\) 7[6-9]0M|Radeon 8[0-9]0M/i.test(r)) return 'high'; /* Intel Arc / Core Ultra and recent big iGPUs handle High */
  if (/Intel|UHD|Iris|Vega [3-8]\b|Radeon\(TM\) Graphics|Adreno|Mali|Apple GPU/i.test(r)) return 'mid';
  return 'high';
}
/* the GPU gave up (driver reset, usually an overloaded old GPU): say so, and when the browser hands the context back, come back lighter */
function watchContext() {
  if (!renderer || watchContext.on) return; watchContext.on = true; const cv = renderer.domElement;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); let el = $('gpulost'); if (!el) { el = document.createElement('div'); el.id = 'gpulost'; el.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#0c0f12;color:#e8eef2;font:600 20px Barlow,Arial;text-align:center;padding:2em'; document.body.appendChild(el); }
    el.innerHTML = 'Your graphics card reset (too much on screen for it).<br><span style="font-weight:400;font-size:16px;opacity:.8">Waiting for it to come back — the game will continue on lighter settings. If nothing happens in ~10 s, press Esc and lower Render distance / Infected in Video settings, or reload.</span>'; el.hidden = false; });
  cv.addEventListener('webglcontextrestored', () => { const el = $('gpulost'); if (el) el.hidden = true;
    try { VIDEO.render = Math.max(3, (VIDEO.render || 6) - 2); VIDEO.infected = Math.min(VIDEO.infected != null ? VIDEO.infected : 24, 8); setQuality('low', 'gpu reset'); } catch (e) {} if (typeof toast === 'function') toast('Graphics restored on lighter settings.', 4); });
}
// ---------- Balanced and below: cheap materials, no post-processing, fake shadows under cars and people ----------
/* a Lambert twin per PBR material (sharing colour/emissive objects and textures, so later tints and wet streets still apply);
   a light sweep swaps whatever is in the scene, including things added later, and swaps back on High */
let LITE = false; const _lite = new WeakMap(), _twins = new Set();
/* a metallic surface has little diffuse colour (it lived on reflections): darken the twin to match */
const liteK = m => clamp(1 - (m.metalness || 0) * .85, .15, 1) * (m.map ? 1 : .95);
function toLite(m) {
  if (!m || !m.isMeshStandardMaterial) return m; let L = _lite.get(m); if (L) return L;
  L = new THREE.MeshLambertMaterial({ map: m.map, alphaMap: m.alphaMap, emissiveMap: m.emissiveMap, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors, skinning: m.skinning, fog: m.fog, depthWrite: m.depthWrite, depthTest: m.depthTest, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, toneMapped: m.toneMapped, blending: m.blending });
  L.color = m.color.clone().multiplyScalar(liteK(m)); L.emissive = m.emissive; L.emissiveIntensity = m.emissiveIntensity; L.name = m.name; L.userData = Object.assign({}, m.userData, { liteOf: m }); L.visible = m.visible; _lite.set(m, L); _twins.add(L); return L;
}
let _blobTex = null;
function blobTex() { return _blobTex || (_blobTex = ctex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.6, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); })); }
let _blobMat = null;
let _blobGeo = null;
function blobShadow(parent, w, l) { _blobMat = _blobMat || new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); _blobGeo = _blobGeo || new THREE.PlaneGeometry(1, 1); const m = new THREE.Mesh(_blobGeo, _blobMat); m.scale.set(w, l, 1); m.userData.sharedGeo = true; m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 1; m.userData.blob = true; parent.add(m); return m; }
/* textures etc. are often attached to the original after the twin exists (photo textures load late): keep the twins in step */
function liteSync() { for (const L of _twins) { const m = L.userData.liteOf; if (!m) continue; let ch = false;
  for (const k of ['map', 'alphaMap', 'emissiveMap']) if (L[k] !== m[k]) { L[k] = m[k]; ch = true; }
  if (L.transparent !== m.transparent || L.alphaTest !== m.alphaTest || L.side !== m.side) { L.transparent = m.transparent; L.alphaTest = m.alphaTest; L.side = m.side; ch = true; }
  L.opacity = m.opacity; L.visible = m.visible; L.color.copy(m.color).multiplyScalar(liteK(m)); if (ch) L.needsUpdate = true; } } /* tints applied to the original (grime, wet streets) follow */
function liteSweep() { if (LITE) liteSync();
  const swap = o => { if (!o.material || o.userData.keepMat) return; if (Array.isArray(o.material)) o.material = o.material.map(m => LITE ? toLite(m) : (m.userData.liteOf || m)); else o.material = LITE ? toLite(o.material) : (o.material.userData.liteOf || o.material); };
  if (LITE || _twins.size) scene.traverse(o => { if (o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) swap(o); }); /* nothing to swap while the cheap twins are off */
  /* moving things: no real-time shadow casting below High; a soft blob underneath instead */
  const hi = QUALITY.cur === 'high';
  for (const V of (typeof VEH !== 'undefined' ? VEH : [])) { if (!V.g) continue; if (!V.blob) V.blob = blobShadow(V.g, (V.w || 1.9) * 1.25, (V.l || 4.6) * 1.15); V.blob.visible = !hi; if (V.shadowMode !== hi) { V.shadowMode = hi; V.g.traverse(o => { if (o.isMesh && !o.userData.blob) o.castShadow = hi; }); } }
  for (const a of (typeof ACTORS !== 'undefined' ? ACTORS : [])) { if (!a.m || !a.m.g || a.gone) continue; if (!a.blob) a.blob = blobShadow(a.m.g, .9, .9); a.blob.visible = !hi && a.alive && !a.downed && !a.crawling; if (a.shadowMode !== hi) { a.shadowMode = hi; a.m.g.traverse(o => { if (o.isMesh && !o.userData.blob) o.castShadow = hi; }); } }
}
function liteTick(dt) { liteTick.t = (liteTick.t || 0) - dt; if (liteTick.t > 0) return; liteTick.t = 1.5; if (scene) liteSweep(); }
function setQuality(q, why) {
  if (!renderer || !scene) return; QUALITY.cur = q; LITE = false; liteTick.t = 0; /* the Lambert swap measurably flattened the look (tested on every tier) — kept off; the real cost was geometry, fixed elsewhere */ /* Balanced keeps full materials (no visible cost); Low/Potato get the cheap twins */
  const recompile = () => { scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); if (vmScene) vmScene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); };
  const post = q === 'high'; /* post-processing only on High */
  if (!post && COMPOSER) { COMPOSER = null; PASSES = {}; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; renderer.outputEncoding = THREE.sRGBEncoding; recompile(); }
  if (post && COMPOSER && (!!PASSES.ssao !== (q === 'high'))) { COMPOSER = null; PASSES = {}; }
  const shadows = q === 'high' || q === 'mid', size = q === 'high' ? 2048 : 1024; /* Balanced keeps the sun's shadows from the city itself; cars/people use blobs */
  renderer.setPixelRatio(Math.min(devicePixelRatio, { high: 1.25, mid: 1, low: .8, potato: .6 }[q]));
  if (SUN && SUN.shadow.mapSize.x !== size) { SUN.shadow.mapSize.set(size, size); if (SUN.shadow.map) { SUN.shadow.map.dispose(); SUN.shadow.map = null; } }
  if (renderer.shadowMap.enabled !== shadows) { renderer.shadowMap.enabled = shadows; recompile(); }
  SHADOWCACHE.on = q === 'mid'; renderer.shadowMap.autoUpdate = !SHADOWCACHE.on; renderer.shadowMap.needsUpdate = true; /* Balanced: only the city casts, so its shadow map is redrawn only when the sun's box moves */
  LPOOL.forEach((l, i) => l.visible = q === 'high' || q === 'mid' ? true : q === 'low' ? i < 2 : false);
  if (post && !COMPOSER && vmScene) initPost(q);
  document.querySelectorAll('.q').forEach(b => b.classList.toggle('on', b.dataset.q === q));
  if (why && typeof toast === 'function' && typeof G !== 'undefined' && G) toast(why, 4);
  if (typeof resize === 'function') resize();
  VIDEO.graphics = q; if (typeof applyVideo === 'function') applyVideo();
}
const PERF = { acc: 0, n: 0, warm: 0, snooze: 0, asking: false, timer: null };
document.addEventListener('visibilitychange', () => { PERF.acc = 0; PERF.n = 0; PERF.warm = Math.min(PERF.warm, 3); if (typeof CLOCK !== 'undefined') CLOCK.getDelta(); });
// called every frame while playing, with the real (unclamped) frame time
function perfWatch(raw) {
  if (raw > 4) { PERF.acc = 0; PERF.n = 0; return; } // a tab switch or sleep, not real slowness
  PERF.warm += raw; if (PERF.warm < 6) return; // ignore shader compilation at start-up
  if (PERF.snooze > 0) { PERF.snooze -= raw; return; }
  PERF.acc += raw; PERF.n++;
  if (PERF.acc < 3) return;
  const fps = PERF.n / PERF.acc; PERF.acc = 0; PERF.n = 0;
  if (fps < 2 && !PERF.asking && !P.inCar && !WANTED.hot && !(G.lastShot && G.time - G.lastShot[2] < 10)) askLowerRes(fps); /* not in the middle of a drive, a chase or a fight */
}
function lowerRes() {
  const i = QUALITY.order.indexOf(QUALITY.cur);
  if (i >= 0 && i < QUALITY.order.length - 1) setQuality(QUALITY.order[i + 1]);
  else renderer.setPixelRatio(Math.max(.35, renderer.getPixelRatio() * .75));
  PERF.warm = 2; PERF.acc = 0; PERF.n = 0;
}
function askLowerRes(fps) {
  PERF.asking = true; let left = 10;
  const next = { high: 'Balanced', mid: 'Performance', low: 'Potato', potato: 'a lower resolution' }[QUALITY.cur] || 'a lower setting';
  const txt = () => { $('perftext').textContent = `It's running at about ${Math.max(.1, fps).toFixed(1)} frames per second. Change the resolution and graphics to ${next}? Lowering automatically in ${left} s.`; };
  const done = yes => { clearInterval(PERF.timer); PERF.asking = false; $('perfdlg').hidden = true; removeEventListener('keydown', key, true); if (G && G.ui === 'perf') closeUI(); if (yes) { lowerRes(); toast('Resolution and graphics lowered.', 3); } else PERF.snooze = 60; };
  const key = e => { if (e.code === 'KeyY') { e.preventDefault(); e.stopPropagation(); done(true); } else if (e.code === 'KeyN' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
  if (G) { G.ui = 'perf'; try { document.exitPointerLock(); } catch (e) {} }
  $('perfdlg').hidden = false; txt();
  $('perfyes').onclick = () => done(true); $('perfno').onclick = () => done(false);
  addEventListener('keydown', key, true);
  PERF.timer = setInterval(() => { left--; if (left <= 0) done(true); else txt(); }, 1000);
}

const SUNDIR = new THREE.Vector3(90, 160, 60).normalize();

// ---------- volumetric-looking height fog (patched into every material) ----------
function installHeightFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG
  varying float vFogDepth; varying vec3 vFogRel; varying vec2 vFogY;
#endif`;
  C.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  /* the way from the camera to this point, in world axes, and both heights, all from the view matrix (a pure rotation
     + translation). Not from 'cameraPosition': three.js r128 leaves that at 0,0,0 for Lambert and Basic materials,
     which fogged them by their distance from the middle of the map (snow-white trees downtown) */
  vFogRel = vec3( dot( viewMatrix[0].xyz, mvPosition.xyz ), dot( viewMatrix[1].xyz, mvPosition.xyz ), dot( viewMatrix[2].xyz, mvPosition.xyz ) );
  float fogCamY = - dot( viewMatrix[1].xyz, viewMatrix[3].xyz ); vFogY = vec2( fogCamY, fogCamY + vFogRel.y );
#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogRel; varying vec2 vFogY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
#endif`;
  C.fog_fragment = `#ifdef USE_FOG
  {
    vec3 fv = vFogRel; float fd = length(fv); vec3 vd = fv / max(fd, 1e-4);
    #ifdef FOG_EXP2
      float k = 0.045; float y0 = max(vFogY.x, 0.0), y1 = max(vFogY.y, 0.0);
      float hd = abs(y1 - y0) > 0.01 ? (exp(-k * y0) - exp(-k * y1)) / (k * (y1 - y0)) : exp(-k * y0);
      float fogAmt = 1.0 - exp(-fd * fogDensity * hd);
    #else
      float fogAmt = smoothstep(fogNear, fogFar, fd);
    #endif
    float sunAmt = pow(max(dot(vd, vec3(${SUNDIR.x.toFixed(4)}, ${SUNDIR.y.toFixed(4)}, ${SUNDIR.z.toFixed(4)})), 0.0), 6.0);
    vec3 fogC = mix(fogColor, vec3(1.0, 0.86, 0.62) * 1.25, sunAmt * 0.6);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, clamp(fogAmt, 0.0, 1.0));
  }
#endif`;
}

// ---------- rim light + subsurface approximation for characters ----------
function addRimSSS(mat, skin) {
  if (!mat || mat.userData.rim) return; mat.userData.rim = true;
  /* some models (specular-gloss ones) already have a step of their own here: dropping it made them fail to draw */
  const own = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null; mat.customProgramCacheKey = () => 'rim' + (skin ? 1 : 0) + (own ? own.toString() : '');
  mat.onBeforeCompile = (sh, r) => {
    if (own) own.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      vec3 rv = normalize( vViewPosition );
      float ndv = clamp( dot( normal, rv ), 0.0, 1.0 );
      float rim = pow( 1.0 - ndv, 3.0 );
      outgoingLight += rim * vec3( 0.32, 0.36, 0.42 ) * ${skin ? '0.55' : '0.35'};
      ${skin ? `outgoingLight += diffuseColor.rgb * vec3( 0.55, 0.16, 0.08 ) * ( 0.10 + 0.25 * ( 1.0 - ndv ) ) * ( reflectedLight.directDiffuse.r + reflectedLight.indirectDiffuse.r + 0.2 );` : ''}
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  mat.needsUpdate = true;
}

// ---------- procedural noise normal + roughness maps ----------
let NOISEMAPS = null;
function noiseMaps() {
  if (NOISEMAPS) return NOISEMAPS;
  const N = 256, hgt = new Float32Array(N * N);
  // tileable value noise, 3 octaves
  const lat = (f, s) => { const g = new Float32Array(f * f); let r = s; for (let i = 0; i < f * f; i++) { r = (r * 16807) % 2147483647; g[i] = r / 2147483647; } return g; };
  for (const [f, amp, seed] of [[8, .55, 7], [32, .3, 13], [128, .15, 29]]) { const g = lat(f, seed);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * f, fy = y / N * f, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const v = (a, b) => g[((b % f) * f) + (a % f)], sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      hgt[y * N + x] += amp * lerp(lerp(v(x0, y0), v(x0 + 1, y0), sx), lerp(v(x0, y0 + 1), v(x0 + 1, y0 + 1), sx), sy); } }
  const nc = document.createElement('canvas'), rc = document.createElement('canvas'); nc.width = nc.height = rc.width = rc.height = N;
  const nx = nc.getContext('2d'), rx = rc.getContext('2d'), nd = nx.createImageData(N, N), rd = rx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = i => hgt[i], i = y * N + x, dx = h(y * N + (x + 1) % N) - h(y * N + (x + N - 1) % N), dy = h(((y + 1) % N) * N + x) - h(((y + N - 1) % N) * N + x);
    let vx = -dx * 3, vy = -dy * 3, vz = 1; const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l;
    nd.data[i * 4] = (vx * .5 + .5) * 255; nd.data[i * 4 + 1] = (vy * .5 + .5) * 255; nd.data[i * 4 + 2] = (vz * .5 + .5) * 255; nd.data[i * 4 + 3] = 255;
    const r = 150 + hgt[i] * 80; rd.data[i * 4] = rd.data[i * 4 + 1] = rd.data[i * 4 + 2] = r; rd.data[i * 4 + 3] = 255;
  }
  nx.putImageData(nd, 0, 0); rx.putImageData(rd, 0, 0);
  const mk = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  return NOISEMAPS = { n: mk(nc), r: mk(rc) };
}
function noiseSurface(mat, scale, strength) {
  if (!mat || !mat.isMeshStandardMaterial || mat.normalMap) return;
  const M = noiseMaps(); mat.normalMap = M.n; mat.normalScale = new THREE.Vector2(strength, strength);
  if (!mat.roughnessMap) { mat.roughnessMap = M.r; }
  mat.needsUpdate = true;
}

// ---------- post-processing ----------
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: .9 }, vig: { value: .28 }, grain: { value: .025 }, time: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, vig, grain, time; varying vec2 vUv;
    vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
      const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
      c *= exposure / 0.6; c = I * c; c = RRTAndODTFit(c); c = O * c; return clamp(c, 0.0, 1.0); }
    vec3 toSRGB(vec3 c){ return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c = toSRGB(aces(c));
      float d = distance(vUv, vec2(0.5)); c *= 1.0 - vig * smoothstep(0.38, 0.9, d); c += (rnd(vUv * 731.0) - 0.5) * grain;
      gl_FragColor = vec4(c, 1.0); }`,
};
function initPost(q) {
  if (!THREE.EffectComposer || !THREE.UnrealBloomPass || q === 'low') { COMPOSER = null; return false; }
  const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  COMPOSER = new THREE.EffectComposer(renderer, rt);
  if (q === 'high' && THREE.SSAOPass) {
    const s = new THREE.SSAOPass(scene, camera, w, h); s.kernelRadius = 10; s.minDistance = .0008; s.maxDistance = .02; s.output = THREE.SSAOPass.OUTPUT.Default; PASSES.ssao = s; COMPOSER.addPass(s);
  } else { const rp = new THREE.RenderPass(scene, camera); COMPOSER.addPass(rp); PASSES.render = rp; }
  const vp = new THREE.RenderPass(vmScene, vmCam); vp.clear = false; vp.clearDepth = true; PASSES.vm = vp; COMPOSER.addPass(vp);
  const b = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), .38, .45, 1.05); PASSES.bloom = b; COMPOSER.addPass(b);
  const g = new THREE.ShaderPass(GradeShader); PASSES.grade = g; COMPOSER.addPass(g);
  // the grade pass does tone mapping + sRGB, so materials render linear HDR
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding;
  scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
  vmScene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); });
  return true;
}
function resizePost() { if (!COMPOSER) return; COMPOSER.setSize(innerWidth, innerHeight); if (PASSES.ssao) PASSES.ssao.setSize(innerWidth, innerHeight); }
const SHADOWCACHE = { on: false, key: '', t: 0 };
const DRAWSTATS = { calls: 0, tris: 0 }; /* draw calls / triangles of the main scene, for the F3 overlay */
/* If one object carries a broken (NaN) transform or bone, three.js throws in the middle of drawing the frame and everything
   after it in the draw order is skipped: whole buildings and the ground vanish, and come back when that object leaves the view.
   Catch it, find what's broken, hide or reset it, and draw again. */
function renderFrame(withVM) { try { renderFrame0(withVM); } catch (e) {
  const n = sceneHeal(); if (!renderFrame.warned || n) { renderFrame.warned = true; console.warn('render error — healed ' + n + ' object(s):', e && e.message); }
  try { renderFrame0(withVM); } catch (e2) {} } }
function sceneHeal() { let n = 0; const fin = a => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; return true; };
  for (const S of [scene, typeof vmScene !== 'undefined' ? vmScene : null]) { if (!S) continue; S.updateMatrixWorld(true);
    S.traverse(o => { if (!o.visible) return;
      if (!fin(o.matrixWorld.elements)) { o.position.set(Number.isFinite(o.position.x) ? o.position.x : 0, Number.isFinite(o.position.y) ? o.position.y : 0, Number.isFinite(o.position.z) ? o.position.z : 0); if (!fin([o.rotation.x, o.rotation.y, o.rotation.z])) o.rotation.set(0, 0, 0); if (!fin([o.scale.x, o.scale.y, o.scale.z])) o.scale.set(1, 1, 1); o.updateMatrixWorld(true); if (!fin(o.matrixWorld.elements) || (o.userData.healN = (o.userData.healN || 0) + 1) > 3) o.visible = false; n++; }
      if (o.isSkinnedMesh && o.skeleton) { const sk = o.skeleton; sk.update(); if (!fin(sk.boneMatrices)) { for (const b of sk.bones) { if (!fin([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w, b.scale.x, b.scale.y, b.scale.z])) { b.position.set(0, 0, 0); b.quaternion.identity(); b.scale.set(1, 1, 1); } } sk.pose(); sk.update(); if (!fin(sk.boneMatrices) || (o.userData.healN = (o.userData.healN || 0) + 1) > 3) o.visible = false; n++; } }
      if (o.morphTargetInfluences && !fin(o.morphTargetInfluences)) { o.morphTargetInfluences.fill(0); n++; } }); }
  return n; }
// ---------- transforms: three.js recomputes every object's matrix on every pass (~23,000 downtown, nearly all of which never move).
// Here it's done once per frame, and only for things that moved. Hidden branches wait until they're shown. Characters (bones) use the normal path.
function matrixPass(o, force) {
  if (!o.visible) { if (force) o.matrixWorldNeedsUpdate = true; return; }
  if (o.isBone || o.isSkinnedMesh || o.isCamera) { o.updateMatrixWorld(force); return; }
  const par = o.parent;
  if (o.matrixAutoUpdate) {
    const p = o.position, q = o.quaternion, s = o.scale, e = o.matrix.elements; let c = o._mpc;
    if (!c || c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q.x || c[4] !== q.y || c[5] !== q.z || c[6] !== q.w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z || e[12] !== p.x || e[13] !== p.y || e[14] !== p.z) {
      if (!c) c = o._mpc = new Float64Array(10);
      c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z; o.updateMatrix(); }
  }
  if (o._mpp !== par) { o._mpp = par; force = true; }
  if (force || o.matrixWorldNeedsUpdate) { if (par) o.matrixWorld.multiplyMatrices(par.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
  const ch = o.children; for (let i = 0, l = ch.length; i < l; i++) matrixPass(ch[i], force);
}
// ---------- things too small to see from here (under about a pixel across), and the furniture inside the institute when you're far away
// (it's behind solid walls), aren't sent to the graphics card. Uses layers, so it never fights with code that shows and hides things.
const DCULL = { t: 0, x: 1e9, z: 1e9, fov: 0 };
function detailCull() {
  const now = performance.now(), cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, D = DCULL;
  if (now - D.t < 300 && Math.abs(cx - D.x) + Math.abs(cz - D.z) < 12 && D.fov === camera.fov) return; D.t = now; D.x = cx; D.z = cz; D.fov = camera.fov;
  const k = camera.projectionMatrix.elements[5] * innerHeight / 2 / .7, farLab = Math.max(Math.abs(cx), Math.abs(cz)) > 230; /* k·r/d < 1: less than ~0.7 px in radius */
  const one = (o, lab) => { const g = o.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z), e = o.matrixWorld.elements, c = g.boundingSphere.center;
    const x = e[12] + e[0] * c.x + e[4] * c.y + e[8] * c.z, y = e[13] + e[1] * c.x + e[5] * c.y + e[9] * c.z, z = e[14] + e[2] * c.x + e[6] * c.y + e[10] * c.z;
    const hide = (lab && farLab && r < 4 && Math.abs(x) + r < 33 && z - r > -35 && z + r < 25.5 && y < CEIL2) || k * r < Math.hypot(x - cx, y - cy, z - cz) - r - 12; o.layers.mask = hide ? 0 : 1; };
  if (buildWorld.fixed) for (const o of buildWorld.fixed) one(o, true);
  for (const id in DIST.built) { const G_ = DIST.built[id].group; if (!G_ || !G_.visible) continue; if (G_._dcn !== G_.children.length) { G_._dcn = G_.children.length; G_._dcl = []; G_.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.frustumCulled) G_._dcl.push(o); }); } for (const o of G_._dcl) one(o, false); }
}
// ---------- world props (trees, lamps, shelves…) are instanced, and three.js can only draw or skip a whole batch. Each frame the ones
// in view (plus those near enough to throw a shadow into view) are packed to the front of the batch, and only those are drawn.
const _pcM = new THREE.Matrix4(), _pcF = new THREE.Frustum(), _pcV = new THREE.Vector3();
function propCullRec(ims) { /* ims: the parts of one model, all with the same instances in the same order */
  const n = ims[0].count, sph = new Float32Array(n * 4), M = new THREE.Matrix4(), src = ims.map(im => im.instanceMatrix.array.slice());
  for (let i = 0; i < n; i++) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const im of ims) { const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); im.getMatrixAt(i, M); const r = g.boundingSphere.radius * M.getMaxScaleOnAxis(); _pcV.copy(g.boundingSphere.center).applyMatrix4(M);
      x0 = Math.min(x0, _pcV.x - r); x1 = Math.max(x1, _pcV.x + r); y0 = Math.min(y0, _pcV.y - r); y1 = Math.max(y1, _pcV.y + r); z0 = Math.min(z0, _pcV.z - r); z1 = Math.max(z1, _pcV.z + r); }
    sph[i * 4] = (x0 + x1) / 2; sph[i * 4 + 1] = (y0 + y1) / 2; sph[i * 4 + 2] = (z0 + z1) / 2; sph[i * 4 + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2; }
  for (const im of ims) im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { ims, src, sph, n, idx: new Int32Array(n).fill(-1), cnt: -1 };
}
function propCull() {
  if (typeof WORLD === 'undefined' || !WORLD.propGroup || !WORLD.propGroup.visible || !WORLD.propCullers) return;
  camera.updateMatrixWorld(); _pcF.setFromProjectionMatrix(_pcM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const pl = _pcF.planes, cx = camera.position.x, cz = camera.position.z, shadows = renderer.shadowMap.enabled && SUN && SUN.castShadow;
  for (const k in WORLD.propCullers) for (const R of WORLD.propCullers[k]) {
    const S = R.sph, idx = R.idx, sh = shadows && R.ims[0].castShadow; let n = 0, ch = false;
    for (let i = 0; i < R.n; i++) { const x = S[i * 4], y = S[i * 4 + 1], z = S[i * 4 + 2], r = S[i * 4 + 3]; let ok = true;
      for (let j = 0; j < 6; j++) { const p = pl[j], N = p.normal; if (N.x * x + N.y * y + N.z * z + p.constant < -r) { ok = false; break; } }
      if (!ok && sh) { const dx = x - cx, dz = z - cz, L = 90 + r; ok = dx * dx + dz * dz < L * L; } /* the sun's shadow box reaches ~85 m along the ground */
      if (ok) { if (idx[n] !== i) { idx[n] = i; ch = true; } n++; } }
    if (n === R.cnt && !ch) continue; R.cnt = n;
    R.ims.forEach((im, q) => { im.count = n; im.visible = n > 0; if (!n) return; const a = im.instanceMatrix.array, s = R.src[q]; for (let i = 0; i < n; i++) { const o = idx[i] * 16, t = i * 16; for (let j = 0; j < 16; j++) a[t + j] = s[o + j]; } instUpload(im.instanceMatrix, n); });
  }
}
// send only the used part of an instance buffer to the GPU
function instUpload(attr, n) { if (n > 0) { attr.updateRange.offset = 0; attr.updateRange.count = n * attr.itemSize; attr.needsUpdate = true; } }
function renderFrame0(withVM) {
  scene.autoUpdate = false; propCull(); matrixPass(scene, false); detailCull();
  if (COMPOSER) {
    PASSES.vm.enabled = withVM; PASSES.grade.uniforms.time.value = (performance.now() % 10000) / 1000;
    PASSES.grade.uniforms.exposure.value = .95;
    renderer.info.autoReset = false; renderer.info.reset(); COMPOSER.render(); DRAWSTATS.calls = renderer.info.render.calls; DRAWSTATS.tris = renderer.info.render.triangles; renderer.info.autoReset = true; /* the whole frame, not just the last pass */
  } else {
    renderer.autoClear = false; renderer.clear(); renderer.render(scene, camera); DRAWSTATS.calls = renderer.info.render.calls; DRAWSTATS.tris = renderer.info.render.triangles; renderer.info.autoReset = true;
    if (withVM) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
  }
}

// ---------- apply the realism layer to the built world ----------
function applyRealism() {
  installHeightFog();
  scene.fog = new THREE.FogExp2(lin(0xc6d2dc), .0042);
  // photo textures (Poly Haven, CC0)
  if (ASSETS.ok) {
    photoMat(MAT.sidewalk, 'concrete_pavement', 1.6, { ns: .7 });
    photoMat(MAT.concrete, 'concrete', 2, { ns: .6 });
    photoMat(MAT.facade, 'concrete_tile_facade', 1, { ns: .9 });
    photoMat(MAT.precast, 'concrete', 1, { ns: .6, color: 0xcfcac0 });
    photoMat(MAT.grass, 'sparse_grass', 6, { ns: .9 });
    photoMat(MAT.lot, 'asphalt_04', 2, { ns: .7, keepMap: true });
    photoMat(MAT.asphalt, 'asphalt_02', 4, { ns: .7 });
    photoMat(MAT.wall, 'painted_plaster_wall', 1, { ns: .35, color: 0xeeece6 });
    photoMat(MAT.brick, 'brick_wall_001', 1, { ns: 1 });
    photoMat(MAT.galv, 'metal_plate', 1, { ns: .5, keepMap: true });
    photoMat(MAT.dsteel, 'metal_plate', 1, { ns: .4, keepMap: true });
    photoMat(MAT.roof, 'concrete', 3, { ns: .5, keepMap: true }); photoMat(MAT.roof2, 'concrete', 3, { ns: .5, keepMap: true });
    // roads: photo asphalt under the painted markings
    const road = photoCanvas('asphalt_02', 1024, 1024, (x, w) => {
      x.fillStyle = 'rgba(30,32,34,.25)'; x.fillRect(0, 0, w, w);
      x.fillStyle = 'rgba(236,236,226,.88)'; x.fillRect(0, 24, w, 14); x.fillRect(0, w - 38, w, 14);
      x.fillStyle = 'rgba(230,193,58,.9)'; x.fillRect(0, w / 2 - 20, w, 11); x.fillRect(0, w / 2 + 9, w, 11);
      x.fillStyle = 'rgba(236,236,226,.85)'; for (const yy of [w / 4, w * 3 / 4]) for (let i = 0; i < 2; i++) x.fillRect(i * 512 + 40, yy - 7, 256, 14);
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(15,15,15,.12)'; x.fillRect(Math.random() * w, Math.random() * w, 60 + Math.random() * 200, 3 + Math.random() * 8); } }, 4);
    if (road) { MAT.road.map = road; MAT.road.normalMap = ASSETS.tex.asphalt_02 && ASSETS.tex.asphalt_02.nor; MAT.road.roughnessMap = ASSETS.tex.asphalt_02 && ASSETS.tex.asphalt_02.rough; if (MAT.road.normalMap) { MAT.road.normalMap = MAT.road.normalMap.clone(); MAT.road.normalMap.repeat.set(4, 4); MAT.road.normalMap.needsUpdate = true; } MAT.road.roughness = 1; MAT.road.needsUpdate = true; }
    const inter = photoCanvas('asphalt_02', 1024, 1024, (x, w) => { x.fillStyle = 'rgba(30,32,34,.25)'; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(236,236,226,.9)'; for (let i = 0; i < 9; i++) { x.fillRect(88 + i * 96, 8, 48, 80); x.fillRect(88 + i * 96, w - 88, 48, 80); x.fillRect(8, 88 + i * 96, 80, 48); x.fillRect(w - 88, 88 + i * 96, 80, 48); } }, 4);
    if (inter) { MAT.inter.map = inter; MAT.inter.needsUpdate = true; }
    // facades: photo surface under the window grid
    for (const [k, t] of [['f1', 'concrete'], ['f4', 'concrete_tile_facade'], ['f6', 'concrete'], ['f2', 'brick_wall_001']]) {
      const src = MAT[k] && MAT[k].map && MAT[k].map.image; if (!src) continue;
      const nt = photoCanvas(t, 512, 512, (x, w, h) => { x.globalCompositeOperation = 'multiply'; x.drawImage(src, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; }, 2);
      if (nt) { MAT[k].map = nt; const T = ASSETS.tex[t]; if (T && T.nor) MAT[k].normalMap = T.nor; MAT[k].needsUpdate = true; }
    }
    // real building fronts: Poly Haven facade-kit modules baked to textures (one 3 m × 3 m storey module per repeat; buildings use 8 m uv units)
    for (const [k, t] of [['f1', 'kit_apt_double'], ['f2', 'kit_brick_grid'], ['f4', 'kit_apt_large'], ['f6', 'kit_brick_double']]) if (ASSETS.tex[t] && ASSETS.tex[t].diff) photoMat(MAT[k], t, 8 / 3, { ns: 1, metal: true });
    // skyscrapers: photographed curtain walls and tower facades (ambientCG); [texture, metres per repeat, metalness]
    const SKY = [['facade001', 14, .35], ['facade006', 26, .3], ['facade018a', 28, 0], ['facade019a', 20, .1], ['facade020a', 25, 0], ['facade021a', 40, .1]];
    MAT.towers = SKY.filter(([n]) => ASSETS.tex[n] && ASSETS.tex[n].diff).map(([n, m, mt]) => { const M = MAT.f3.clone(); photoMat(M, n, 8 / m, { ns: .8 }); M.metalness = mt; M.envMapIntensity = .9; M.userData = { glass: true }; return M; });
    if (MAT.towers.length >= 2) { MAT.f3 = MAT.towers[0]; MAT.f5 = MAT.towers[1]; }
    // HDRI sky + image-based lighting
    if (ASSETS.sky && buildWorld.sky) { buildWorld.sky.material.map = ASSETS.sky; buildWorld.sky.material.needsUpdate = true; buildWorld.sky.rotation.y = 0; }
    if (ASSETS.env) { try { const pm = new THREE.PMREMGenerator(renderer); const e = pm.fromEquirectangular(ASSETS.env).texture; scene.environment = e; buildWorld.env = e; pm.dispose(); } catch (err) { console.warn(err); } }
  }
  if (MAT.wall) MAT.wall.color.setRGB(1.32, 1.3, 1.25);
  // HDR emissives so only real light sources bloom
  for (const [k, v] of [['light', 3.4], ['lamp', 4], ['glow', 2.5], ['redglow', 3], ['blueglow', 3], ['amber', 3], ['greenLed', 3], ['exitg', 2.6], ['monitor', 1.5], ['cctv', 1.4], ['server', 1.6]]) if (MAT[k]) MAT[k].color.multiplyScalar(v);
  if (KM.emit) KM.emit.color.setScalar(3);
  // procedural micro-surface on everything else
  for (const k of ['wall', 'ceil', 'offwhite', 'white', 'desk', 'deskdark', 'tile', 'epoxy', 'chair', 'black', 'dark', 'precast', 'jersey', 'curb', 'louver', 'frame', 'steel', 'base', 'stripe']) noiseSurface(MAT[k], 1, k === 'tile' || k === 'epoxy' ? .12 : .3);
  for (const k in DOORMATS) noiseSurface(DOORMATS[k], 1, .2);
  for (const k of ['base', 'poly', 'paint', 'metal']) noiseSurface(KM[k], 1, .15);
  buildPropInstances();
}
