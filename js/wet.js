'use strict';
// ======================================================================
//  Rain, reflections and rough surfaces:
//   - puddles on the ground that grow a step for every 15 s of rain, with
//     raindrop rings, and dry up afterwards (all tiers but Potato)
//   - screen-space reflections in puddles and on polished floors (High)
//   - a live reflection probe for cars, glass and chrome (High)
//   - fine grain and pits on concrete, asphalt and stone (High, Balanced),
//     and stronger relief from their own textures (all)
//  Shader chunks are extended here, at load, before anything is compiled.
//  A material opts in with a define: WET (puddles), SURF_BUMP (grain),
//  SSRM (how strongly a floor mirrors, 0..1).
// ======================================================================
const PUD = { STEP: 15, STEPS: 8, age: 0, lvl: 0, u: { map: { value: null }, thr: { value: 2 }, soft: { value: .03 }, rain: { value: 0 }, t: { value: 0 }, grey: { value: 0 } } };

// ---------- where puddles lie: one tiling height picture, read by the shader and by the game alike ----------
{ const N = 256, h = new Float32Array(N * N); let sd = 4711; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (const [f, a] of [[8, 1], [16, .5], [32, .22]]) { const g = Array.from({ length: f * f }, R); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v), s = (u - i) * (u - i) * (3 - 2 * (u - i)), t = (v - j) * (v - j) * (3 - 2 * (v - j)), q = (p, r) => g[(r % f) * f + p % f]; h[y * N + x] += a * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t); } }
  /* spread evenly over 0..255, so a share of the picture above a value is a share of the ground */
  const ord = Array.from(h.keys()).sort((a, b) => h[a] - h[b]), d = new Uint8Array(N * N); ord.forEach((k, i) => { d[k] = Math.floor(i / ord.length * 256); }); PUD.N = N; PUD.d = d;
  const tap = (u, v) => { u = (u - Math.floor(u)) * N - .5; v = (v - Math.floor(v)) * N - .5; const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, q = (a, b) => d[((b + N) % N) * N + (a + N) % N] / 255; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
  PUD.h = (x, z) => tap(x / 71, z / 71) * .66 + tap(z / 23 + .37, x / 23 + .11) * .34; /* the same sum as in the shader */
  const smp = []; for (let i = 0; i < 6000; i++) smp.push(PUD.h(R() * 900, R() * 900)); smp.sort((a, b) => a - b); PUD.q = share => smp[Math.min(smp.length - 1, Math.floor((1 - share) * smp.length))]; }
/* the share of the ground under water at a level 0..1 */
const pudShare = l => l <= 0 ? 0 : .012 + .26 * Math.pow(l, 1.15);
const inPuddle = (x, z) => PUD.lvl > .01 && PUD.h(x, z) > PUD.u.thr.value + PUD.u.soft.value * .5;
/* rain adds a step every 15 s; each step then spreads smoothly. Dry weather takes them away about as slowly */
function puddleTick(dt) {
  const full = PUD.STEP * PUD.STEPS, wet = SKY.rain > .15; if (SKY.after) PUD.age = full; else PUD.age = clamp(PUD.age + (wet ? dt : -dt * .8), 0, full);
  const goal = PUD.age <= 0 ? 0 : wet ? Math.min(PUD.STEPS, 1 + Math.floor(PUD.age / PUD.STEP)) / PUD.STEPS : PUD.age / full; PUD.goal = goal; const d = goal - PUD.lvl; PUD.lvl = Math.abs(d) < 1e-4 ? goal : PUD.lvl + clamp(d, -dt / 60, dt / (PUD.STEP * PUD.STEPS * .8));
  PUD.u.thr.value = PUD.lvl > 0 ? PUD.q(pudShare(PUD.lvl)) : 2; PUD.u.rain.value = SKY.rain; PUD.u.grey.value = clamp(Math.max(SKY.cloud * 1.1, 1 - dayK()), 0, 1); PUD.u.t.value = (PUD.u.t.value + dt) % 1000;
  /* driving through one throws water up */
  if (P.inCar && PCAR && PUD.lvl > .05 && Math.abs(PCAR.v || 0) > 5 && (PUD.spT = (PUD.spT || 0) - dt) <= 0 && Math.abs(PCAR.y || 0) < .3) { PUD.spT = .05; const V = PCAR, s = Math.sin(V.h), c = Math.cos(V.h), v = Math.min(1.6, Math.abs(V.v) / 14); let hit = false;
    for (const q of [-1, 1]) { const x = V.x + s * 1.4 + c * q * .85, z = V.z + c * 1.4 - s * q * .85; if (inPuddle(x, z)) { hit = true; emit('spray', x, .1, z, 4, c * q * 2.6 * v, 2.4 * v, -s * q * 2.6 * v, .8 * v, v); } }
    if (hit && !(PUD.sndT > G.time)) { PUD.sndT = G.time + .5; if (AU.ctx && AU.noise) { const C = AU.ctx, n = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), t = C.currentTime; n.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .5; g.gain.setValueAtTime(.16 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); n.connect(f); f.connect(g); g.connect(AU.master); n.start(t, Math.random() * .4); n.stop(t + .55); } } }
}

// ---------- shaders ----------
{ const C = THREE.ShaderChunk;
  C.roughnessmap_pars_fragment += `
#if defined( WET ) || defined( SSRM )
  float ssrK = 0.0;
#endif
#ifdef WET
  uniform sampler2D pudMap; uniform float pudThr, pudSoft, pudRain, pudT, pudGrey; float pudK = 0.0;
  float pudHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  /* rings where drops land: one drop at a time in each cell */
  vec2 pudRing(vec2 p){ vec2 i = floor(p), o = vec2(pudHash(i), pudHash(i + 7.3)) * 0.5 - 0.25, d = fract(p) - 0.5 - o; float ph = fract(pudT * 1.15 + pudHash(i + 3.1)), r = length(d), e = r - ph * 0.42; return d / max(r, 0.001) * sin(e * 60.0) * smoothstep(0.075, 0.0, abs(e)) * (1.0 - ph); }
#endif
#ifdef SURF_BUMP
  uniform sampler2D grainMap;
  float sbF(vec2 p){ return texture2D( grainMap, p * 1.15 ).r * 0.62 + texture2D( grainMap, p.yx * 0.29 + 0.31 ).r * 0.38; }
#endif`;
  C.roughnessmap_fragment += `
#ifdef SSRM
  ssrK = float( SSRM );
#endif
#if defined( WET ) && defined( USE_FOG )
  { vec3 pw = cameraPosition + vFogRel; float up = dot( normalize( vNormal ), normalize( viewMatrix[1].xyz ) );
    if ( up > 0.9 && pudThr < 1.5 ) { float ph = texture2D( pudMap, pw.xz / 71.0 ).r * 0.66 + texture2D( pudMap, pw.zx / 23.0 + vec2( 0.37, 0.11 ) ).r * 0.34;
      pudK = smoothstep( pudThr, pudThr + pudSoft, ph ); float damp = smoothstep( pudThr - 0.1, pudThr, ph );
      diffuseColor.rgb *= mix( 1.0, 0.72, damp ) * mix( 1.0, 0.5, pudK ); roughnessFactor = mix( mix( roughnessFactor, roughnessFactor * 0.6, damp ), 0.045, pudK ); ssrK = max( ssrK, pudK ); } }
#endif`;
  C.normal_fragment_maps += `
#if defined( SURF_BUMP ) && defined( USE_FOG )
  { float sf = 1.0 - smoothstep( 5.0, 22.0, length( vFogRel ) ); if ( sf > 0.0 ) { vec3 q = cameraPosition + vFogRel, an = abs( inverseTransformDirection( normal, viewMatrix ) ), ta, tb; vec2 u; /* laid flat on whichever way the surface faces */
      if ( an.y > 0.6 ) { u = q.xz; ta = vec3( 1.0, 0.0, 0.0 ); tb = vec3( 0.0, 0.0, 1.0 ); } else if ( an.x > an.z ) { u = q.zy; ta = vec3( 0.0, 0.0, 1.0 ); tb = vec3( 0.0, 1.0, 0.0 ); } else { u = q.xy; ta = vec3( 1.0, 0.0, 0.0 ); tb = vec3( 0.0, 1.0, 0.0 ); }
      const float e = 0.005; float h0 = sbF( u ); vec3 g = ta * ( sbF( u + vec2( e, 0.0 ) ) - h0 ) + tb * ( sbF( u + vec2( 0.0, e ) ) - h0 );
      vec3 gv = ( viewMatrix * vec4( g, 0.0 ) ).xyz; gv -= normal * dot( gv, normal ); normal = normalize( normal - gv * float( SURF_BUMP ) * 3.0 * sf ); diffuseColor.rgb *= mix( 1.0, 0.8 + 0.42 * h0, sf ); } }
#endif
#if defined( WET ) && defined( USE_FOG )
  if ( pudK > 0.0 ) { vec3 wn = vec3( 0.0, 1.0, 0.0 ); float wd = length( vFogRel );
    #ifdef PUD_RINGS
      if ( pudRain > 0.05 && wd < 24.0 ) { vec2 pq = cameraPosition.xz + vFogRel.xz; vec2 r = pudRing( pq * 2.1 ) + pudRing( pq.yx * 3.3 + 5.0 ) * 0.7; wn.xz += r * 0.22 * min( 1.0, pudRain * 1.6 ) * ( 1.0 - wd / 24.0 ); }
    #endif
    normal = normalize( mix( normal, normalize( ( viewMatrix * vec4( wn, 0.0 ) ).xyz ), pudK ) ); }
#endif`;
  /* the sky picture is a blue day with white clouds: under cloud, and at night, water shows the colour of the real sky instead */
  C.lights_fragment_maps += `
#if defined( WET ) && defined( USE_FOG ) && defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance = mix( radiance, fogColor, pudK * pudGrey );
#endif`;
  /* the picture's alpha tells the reflection pass where the mirrors are (1 = none). Cut-out leaves would leave holes in it */
  C.dithering_fragment += `
#if defined( SSR_ON ) && ( defined( WET ) || defined( SSRM ) )
  gl_FragColor.a = 1.0 - ssrK;
#elif defined( CUTOUT_A )
  gl_FragColor.a = 1.0;
#endif`; }
/* fine grain with the odd pit, tiling, made once: 6 cheap lookups a pixel */
const GRAINTEX = { value: null };
function grainTex() { if (GRAINTEX.value) return; const N = 256, d = new Uint8Array(N * N), h = new Float32Array(N * N); let sd = 90210, lo = 9, hi = -9; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (const [f, a] of [[16, .5], [32, .6], [64, .7], [128, .6]]) { const g = Array.from({ length: f * f }, R); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * f, v = y / N * f, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, q = (p, r) => g[(r % f) * f + p % f]; h[y * N + x] += a * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t); } }
  for (let k = 0; k < 70; k++) { const cx = Math.floor(R() * N), cy = Math.floor(R() * N), r = 1.5 + R() * 4; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const q = Math.hypot(x, y) / r; if (q < 1) h[((cy + y + N) % N) * N + (cx + x + N) % N] -= (1 - q * q) * 1.1; } }
  for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < h.length; i++) d[i] = (h[i] - lo) / (hi - lo) * 255;
  const t = new THREE.DataTexture(d, N, N, THREE.LuminanceFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; GRAINTEX.value = t; }
function pudUniforms(sh) { sh.uniforms.grainMap = GRAINTEX; sh.uniforms.pudMap = PUD.u.map; sh.uniforms.pudThr = PUD.u.thr; sh.uniforms.pudSoft = PUD.u.soft; sh.uniforms.pudRain = PUD.u.rain; sh.uniforms.pudT = PUD.u.t; sh.uniforms.pudGrey = PUD.u.grey; }
/* switch a define on a material; recompiles only when it changes */
function matDef(m, k, v) { if (!m || !m.isMaterial) return; const d = m.defines || (m.defines = {}); if (v == null ? !(k in d) : d[k] === v) return; if (v == null) delete d[k]; else d[k] = v; m.needsUpdate = true; }

/* what gets what, for the current tier */
const GRAIN = { road: .5, inter: .5, asphalt: .55, lot: .55, sidewalk: .5, concrete: .62, precast: .55, facade: .45, jersey: .6, curb: .6, roof: .6, roof2: .6, brick: .5 };
const RELIEF = { concrete: 1.25, precast: 1.2, sidewalk: 1.25, asphalt: 1.3, lot: 1.3, road: 1.25, facade: 1.35, brick: 1.4, jersey: .8, curb: .8, roof: 1.1, roof2: 1.1 };
function wetSetup() {
  if (!MAT.road) return; const q = QUALITY.cur, hi = q === 'high', mid = q === 'mid';
  if (!PUD.u.map.value) { const t = new THREE.DataTexture(PUD.d, PUD.N, PUD.N, THREE.LuminanceFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; PUD.u.map.value = t; }
  for (const m of [...['road', 'inter', 'asphalt', 'lot', 'sidewalk'].map(k => MAT[k]), groundDecalMat()]) { if (!m) continue; if (!m.userData.wet) { m.userData.wet = true; m.onBeforeCompile = pudUniforms; m.needsUpdate = true; } matDef(m, 'WET', q === 'potato' ? null : ''); matDef(m, 'PUD_RINGS', hi || mid ? '' : null); matDef(m, 'SSR_ON', hi && !m.transparent ? '' : null); }
  if (hi || mid) grainTex(); for (const k in GRAIN) if (MAT[k] && MAT[k].isMeshStandardMaterial) { if (!MAT[k].userData.wet) { MAT[k].userData.wet = true; MAT[k].onBeforeCompile = pudUniforms; MAT[k].needsUpdate = true; } matDef(MAT[k], 'SURF_BUMP', hi || mid ? GRAIN[k].toFixed(2) : null); }
  for (const k in RELIEF) { const m = MAT[k]; if (m && m.normalMap && !m.userData.relief) { m.userData.relief = true; m.normalScale.set(RELIEF[k], RELIEF[k]); } }
  floorMirrors();
}
/* polished floors (their materials are made when you first walk into such a building) */
function floorMirrors() { const hi = QUALITY.cur === 'high', L = [[MAT.tile, .5], [MAT.epoxy, .55], [MAT.granite, .5]]; if (typeof IM !== 'undefined' && IM) L.push([IM.marble, .7], [IM.tileF, .5], [IM.ktile, .45], [IM.lam, .28], [IM.parq, .3]); if (typeof BEH !== 'undefined' && BEH && BEH.floor) L.push([BEH.floor, .75]);
  for (const [m, k] of L) { matDef(m, 'SSRM', hi ? k.toFixed(2) : null); matDef(m, 'SSR_ON', hi ? '' : null); } }

// ---------- screen-space reflections (High): puddles and polished floors mirror what is on the screen ----------
/* Follows the mirrored ray through the depth picture the SSAO pass already draws, so no part of the city is drawn again. Where the ray leaves
   the screen, the sky reflection the material has anyway stays. */
const SSRShader = {
  uniforms: { tDiffuse: { value: null }, tMask: { value: null }, tDepth: { value: null }, P: { value: new THREE.Matrix4() }, iP: { value: new THREE.Matrix4() }, upV: { value: new THREE.Vector3(0, 1, 0) }, near: { value: .1 }, far: { value: 1500 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, tMask, tDepth; uniform mat4 P, iP; uniform vec3 upV; uniform float near, far; varying vec2 vUv;
    float vz(vec2 u){ float d = texture2D(tDepth, u).x; return near * far / ((far - near) * d - far); }
    vec3 at(vec2 u, float z){ vec4 c = iP * vec4(u * 2.0 - 1.0, 0.5, 1.0); vec3 r = c.xyz / c.w; return r * (z / r.z); }
    void main(){ vec4 base = texture2D(tDiffuse, vUv); gl_FragColor = vec4(base.rgb, 1.0); float k = 1.0 - texture2D(tMask, vUv).a; if (k < 0.02) return;
      float z0 = vz(vUv); if (z0 < -90.0) return; vec3 p = at(vUv, z0), v = normalize(p), n = upV; float nv = dot(-v, n); if (nv < 0.005) return;
      vec3 r = reflect(v, n); p += n * 0.02; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), t = 0.12 * (1.0 + j * 0.3), tp = 0.0; vec2 hit = vec2(-1.0); float conf = 0.0;
      for (int i = 0; i < 30; i++) { vec3 q = p + r * t; if (q.z > -near) break; vec4 c = P * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break;
        float s = vz(u), dz = s - q.z; if (dz > 0.0 && dz < 0.35 + t * 0.4) { float a = tp, b = t; for (int m = 0; m < 5; m++) { float h = (a + b) * 0.5; vec3 w = p + r * h; vec4 e = P * vec4(w, 1.0); vec2 x = e.xy / e.w * 0.5 + 0.5; if (vz(x) > w.z) { b = h; u = x; } else a = h; } hit = u; conf = 1.0 - smoothstep(30.0, 75.0, t); break; }
        tp = t; t *= 1.24; }
      if (hit.x < 0.0) return; vec2 e = smoothstep(vec2(0.0), vec2(0.08), hit) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - hit); conf *= e.x * e.y; float f = 0.16 + 0.84 * pow(1.0 - clamp(nv, 0.0, 1.0), 3.0);
      gl_FragColor.rgb = mix(base.rgb, texture2D(tDiffuse, hit).rgb, clamp(k * f * conf, 0.0, 0.92)); }`,
};
{ const _ip = initPost; initPost = function (q) { const ok = _ip(q); if (!ok || !COMPOSER || !PASSES.ssao) return ok; const S = PASSES.ssao, D = S.normalRenderTarget.depthTexture;
    if (D) { D.type = THREE.UnsignedIntType; D.dispose(); S.normalRenderTarget.dispose(); } /* 16-bit depth was off by half a metre at 40 m */
    const p = new THREE.ShaderPass(SSRShader); p.uniforms.tMask.value = S.beautyRenderTarget.texture; p.uniforms.tDepth.value = D; PASSES.ssr = p; COMPOSER.insertPass(p, COMPOSER.passes.indexOf(S) + 1); return ok; }; }
function ssrTick() { const p = PASSES.ssr; if (!p) return; const U = p.uniforms; p.enabled = VIDEO.reflect !== false; U.P.value.copy(camera.projectionMatrix); U.iP.value.copy(camera.projectionMatrixInverse); U.near.value = camera.near; U.far.value = camera.far; U.upV.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); }

// ---------- the reflection probe (High): cars, glass and chrome mirror the street you're in ----------
/* Six small pictures around you, one per frame, then blurred into the form materials read. Taken again when you've moved or a few seconds have passed */
const PROBE = { on: false, face: -1, t: 0, x: 1e9, z: 1e9, cam: null, cube: null, pm: null, rt: null, mats: new Set(), tex: null };
function probeInit() { PROBE.cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); PROBE.cam = new THREE.CubeCamera(.6, 700, PROBE.cube); PROBE.cam.updateMatrixWorld(true);
  const pm = PROBE.pm = new THREE.PMREMGenerator(renderer), mk = pm._allocateTargets.bind(pm); pm.compileCubemapShader(); /* three.js r128 reads a rendered cube left-to-right swapped: put it the right way round */ { const f = pm._cubemapShader; f.fragmentShader = f.fragmentShader.replace('-1.0 * vOutputDirection.x', '1.0 * vOutputDirection.x').replace('vec3( - vOutputDirection.x', 'vec3( vOutputDirection.x').replace('vec3( -vOutputDirection.x', 'vec3( vOutputDirection.x'); f.needsUpdate = true; } pm._allocateTargets = t => { const n = mk(t); if (!PROBE.rt) return PROBE.rt = n; n.dispose(); return PROBE.rt; }; /* always the same picture, so materials don't have to be set up again */ }
/* things shiny enough to show it */
function probeMats() { const add = m => { if (m && m.isMeshStandardMaterial && !m.envMap0 && !(m.defines && (m.defines.WET != null || m.defines.SSRM != null)) && (m.metalness >= .3 || m.roughness <= .3 || (m.userData && m.userData.glass)) && m.roughness < .6) PROBE.mats.add(m); };
  for (const V of VEH) if (V.g && V.g.visible) V.g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(add); }); for (const k of ['glass', 'chrome', 'steel', 'dsteel', 'galv', 'curtain', 'navy', 'f3', 'f5']) add(MAT[k]); (MAT.towers || []).forEach(add); (MAT.store || []).forEach(add); (MAT.paint || []).forEach(add); if (typeof IM !== 'undefined' && IM) [IM.mirror, IM.steel, IM.porc, IM.fridge].forEach(add); if (typeof BBOARD !== 'undefined' && BBOARD.mats) add(BBOARD.mats.steel);
  for (const m of PROBE.mats) if (m.envMap !== PROBE.tex) { m.envMap = PROBE.tex; m.needsUpdate = true; } }
function probeOff() { for (const m of PROBE.mats) { m.envMap = null; m.needsUpdate = true; } PROBE.mats.clear(); PROBE.on = false; PROBE.tex = null; PROBE.face = -1; if (PROBE.rt) { PROBE.rt.dispose(); PROBE.rt = null; } if (PROBE.cube) { PROBE.cube.dispose(); PROBE.cube = null; } if (PROBE.pm) { PROBE.pm.dispose(); PROBE.pm = null; } }
function probeTick() {
  const want = QUALITY.cur === 'high' && VIDEO.reflect !== false && !!COMPOSER; if (!want) { if (PROBE.on || PROBE.cube) probeOff(); return; } if (!PROBE.cube) probeInit();
  const now = performance.now(), c = camera.position; if (PROBE.face < 0) { const d = Math.hypot(c.x - PROBE.x, c.z - PROBE.z); if (PROBE.on && !(d > 9 && now - PROBE.t > 700) && now - PROBE.t < 6000) return; PROBE.face = 0; PROBE.x = c.x; PROBE.z = c.z; PROBE.cam.position.set(c.x, Math.max(c.y, 1.4), c.z); PROBE.cam.updateMatrixWorld(true); }
  const own = P.inCar && PCAR && PCAR.g && PCAR.g.visible ? PCAR.g : null, old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping, ac = renderer.autoClear;
  if (own) own.visible = false; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
  try { if (PROBE.face < 6) { renderer.setRenderTarget(PROBE.cube, PROBE.face); renderer.render(scene, PROBE.cam.children[PROBE.face]); PROBE.face++; } else { const r = PROBE.pm.fromCubemap(PROBE.cube.texture); PROBE.tex = r.texture; PROBE.on = true; PROBE.face = -1; PROBE.t = now; probeMats(); } }
  finally { renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; renderer.toneMapping = tm; renderer.autoClear = ac; if (own) own.visible = true; }
}

// ---------- hook-up ----------
PK.spray = { life: [.3, .7], s: [.1, .5], g: -7, drag: .8, c: [.72, .77, .82], a: .34 };
{ const _st = skyTick; skyTick = function (dt) { _st(dt); puddleTick(dt); };
  const _sq = setQuality; setQuality = function (q, why) { _sq(q, why); if (renderer && scene) wetSetup(); };
  const _bi = buildInterior; buildInterior = function (f) { _bi(f); floorMirrors(); };
  const _rf = renderFrame0; renderFrame0 = function (withVM) { ssrTick(); _rf(withVM); if (scene.autoUpdate === false) probeTick(); }; }
