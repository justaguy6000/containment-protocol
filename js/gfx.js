'use strict';
// ======================================================================
//  Graphics layer 2 (on top of render.js, which has PBR, the HDRI sky light,
//  height fog, SSAO, bloom and the ACES grade):
//   - cascaded sun shadows (High): three maps, sharp near you, soft far off
//   - anti-aliasing for the post pipeline (High): FXAA after the grade
//   - rounded edges on furniture-sized boxes (High), from normals alone
//   - surface variation: slow world-space dirt and wear over concrete,
//     asphalt and facades (High, Balanced)
//   - ground decals: oil, cracks, patches, skid marks, litter
//   - light shafts under the street lamps at night (High, Balanced)
//  Shader chunks are patched here, at load, before anything is compiled.
// ======================================================================
const gfxTier = () => { if (QUALITY.cur) return QUALITY.cur; if (gfxTier.t) return gfxTier.t; let t = VIDEO.graphics; try { if (!t && renderer) t = gpuTier(); } catch (e) {} if (t) gfxTier.t = t; return t || 'mid'; };

// ---------- cascaded shadow maps ----------
/* The sun plus two dark twins that only make shadow maps. With exactly three sun shadows in a scene, light 0 picks the map by where the
   point falls (near, middle, far; blended at the seams) and the twins add no light. Scenes with one shadow light compile as before. */
const CSM = { on: false, r: [17, 58, 190], size: [2048, 2048, 2048], every: [1, 2, 12], l: [], n: 0 };
{
  const C = THREE.ShaderChunk, a = 'directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
  const S = k => `getShadow( directionalShadowMap[${k}], directionalLightShadows[${k}].shadowMapSize, directionalLightShadows[${k}].shadowBias, directionalLightShadows[${k}].shadowRadius, vDirectionalShadowCoord[${k}] )`;
  const E = k => `max( abs( vDirectionalShadowCoord[${k}].x - 0.5 ), abs( vDirectionalShadowCoord[${k}].y - 0.5 ) )`;
  CSM.ok = C.lights_fragment_begin.includes(a);
  if (CSM.ok) C.lights_fragment_begin = C.lights_fragment_begin.replace(a, `
    #if NUM_DIR_LIGHT_SHADOWS == 3
      #if UNROLLED_LOOP_INDEX == 0
        if ( directLight.visible && receiveShadow ) { float e0 = ${E(0)}, e1 = ${E(1)}, e2 = ${E(2)}, sh = 1.0;
          if ( e0 < 0.49 ) { sh = ${S(0)}; if ( e0 > 0.43 ) sh = mix( sh, ${S(1)}, smoothstep( 0.43, 0.49, e0 ) ); }
          else if ( e1 < 0.49 ) { sh = ${S(1)}; if ( e1 > 0.43 ) sh = mix( sh, ${S(2)}, smoothstep( 0.43, 0.49, e1 ) ); }
          else if ( e2 < 0.49 ) sh = mix( ${S(2)}, 1.0, smoothstep( 0.38, 0.49, e2 ) );
          directLight.color *= sh; }
      #else
        directLight.color = vec3( 0.0 );
      #endif
    #else
      ${a}
    #endif`);
}
function csmSet(on) {
  on = on && CSM.ok && !!SUN && renderer.capabilities.maxTextures >= 16; if (on === CSM.on) return; CSM.on = on; const s0 = SUN.shadow;
  if (on && !CSM.l.length) for (let i = 1; i < 3; i++) { const l = new THREE.DirectionalLight(0x000000, 0); l.castShadow = true; scene.add(l); scene.add(l.target); CSM.l.push(l); }
  CSM.l.forEach(l => { l.visible = on; });
  [SUN, ...CSM.l].forEach((l, i) => { const s = l.shadow, c = s.camera, r = on ? CSM.r[i] : 48; c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = on ? 700 : 420; c.updateProjectionMatrix(); if (on) { s.mapSize.set(CSM.size[i], CSM.size[i]); s.bias = [-.0004, -.0007, -.0016][i]; s.normalBias = [.025, .06, .2][i]; } s.autoUpdate = !on; s.needsUpdate = true; if (s.map) { s.map.dispose(); s.map = null; } });
  if (!on) { s0.bias = -.0006; s0.normalBias = .04; } CSM.n = 0;
}
const _cd = new THREE.Vector3(), _cx = new THREE.Vector3(), _cy = new THREE.Vector3(), _cc = new THREE.Vector3(), _cf = new THREE.Vector3();
/* once a frame: centre each map a little ahead of the camera, snapped to whole texels so edges don't crawl. Far maps change slowly, so they
   are redrawn less often. Each map is drawn once per frame at most; the SSAO pass renders the scene three times and used to redraw it every time */
function csmTick() {
  if (!CSM.on) return; const n = CSM.n++; _cd.subVectors(SUN.position, SUN.target.position).normalize(); if (!(_cd.lengthSq() > .5)) return;
  _cx.set(0, 1, 0).cross(_cd).normalize(); _cy.crossVectors(_cd, _cx); camera.getWorldDirection(_cf); _cf.y = 0; _cf.normalize();
  [SUN, ...CSM.l].forEach((l, i) => { if (n % CSM.every[i] && n > 3) return; const r = CSM.r[i], tx = 2 * r / CSM.size[i];
    _cc.copy(camera.position).addScaledVector(_cf, r * .55); const px = Math.round(_cc.dot(_cx) / tx) * tx, py = Math.round(_cc.dot(_cy) / tx) * tx, pz = _cc.dot(_cd);
    _cc.set(0, 0, 0).addScaledVector(_cx, px).addScaledVector(_cy, py).addScaledVector(_cd, pz); l.target.position.copy(_cc); l.position.copy(_cc).addScaledVector(_cd, 380); l.shadow.needsUpdate = true; });
}

// ---------- anti-aliasing: FXAA on the graded picture (the half-float buffers of the post pipeline can't use the browser's own) ----------
const FXAAShader = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1 / 1280, 1 / 720) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 px; varying vec2 vUv; float L(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main(){ vec3 m = texture2D(tDiffuse, vUv).rgb; float a = L(texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * px).rgb), b = L(texture2D(tDiffuse, vUv + vec2(1.0, -1.0) * px).rgb), c = L(texture2D(tDiffuse, vUv + vec2(-1.0, 1.0) * px).rgb), d = L(texture2D(tDiffuse, vUv + vec2(1.0, 1.0) * px).rgb), l = L(m);
      float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d)));
      if (hi - lo < max(0.03, hi * 0.11)) { gl_FragColor = vec4(m, 1.0); return; }
      vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float red = max((a + b + c + d) * 0.03125, 0.0078125), k = 1.0 / (min(abs(dir.x), abs(dir.y)) + red); dir = clamp(dir * k, vec2(-8.0), vec2(8.0)) * px;
      vec3 A = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
      vec3 B = A * 0.5 + 0.25 * (texture2D(tDiffuse, vUv + dir * -0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb); float lb = L(B);
      gl_FragColor = vec4(lb < lo || lb > hi ? A : B, 1.0); }`,
};
{ const _ip = initPost; initPost = function (q) { const ok = _ip(q); if (!ok || !COMPOSER) return ok;
    /* the SSAO pass kept the picture in 8 bits, so nothing was ever brighter than white and the bloom had nothing to work on */
    if (PASSES.ssao && PASSES.ssao.beautyRenderTarget) { PASSES.ssao.beautyRenderTarget.texture.type = THREE.HalfFloatType; PASSES.ssao.beautyRenderTarget.dispose(); ssaoTune(PASSES.ssao); }
    if (PASSES.bloom) { PASSES.bloom.threshold = 1.75; PASSES.bloom.strength = .3; PASSES.bloom.radius = .4; } /* lamps, sparks, sun glints: not every white line on a sunny road */
    const f = new THREE.ShaderPass(FXAAShader); PASSES.fxaa = f; COMPOSER.addPass(f); return ok; }; }

/* contact shadows within about a metre (it searched 10 m, which put dark smears on towers and halos round lamps). The pass redraws the scene
   with one plain material, where every leaf card is a solid sheet: see-through things are left out of it. It also used to visit and store
   all ~20,000 objects every frame to do that; now a short list, refreshed once a second */
function ssaoTune(s) { s.kernelRadius = 1.1; s.minDistance = .00004; s.maxDistance = .0011; let list = [], t = 0, of = null;
  s.overrideVisibility = () => { const n = performance.now(); if (n - t > 1000 || !list.length || of !== s.scene) { t = n; of = s.scene; /* the cutscenes have scenes of their own */ list = []; of.traverse(o => { if (o.userData.noAO) { list.push(o); return; } const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.alphaTest > 0 && !m.transparent && typeof matDef === 'function') matDef(m, 'CUTOUT_A', ''); /* wet.js reads the alpha */ if (o.isPoints || o.isLine || o.isSprite || (m && (m.alphaTest > 0 || m.transparent || m.depthWrite === false))) list.push(o); }); } for (const o of list) { o._ssv = o.visible; o.visible = false; } };
  s.restoreVisibility = () => { for (const o of list) o.visible = o._ssv; }; }

// ---------- surface variation ----------
{ const C = THREE.ShaderChunk;
  C.roughnessmap_pars_fragment += `
#ifdef SURF_VAR
  float svH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float svN2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(svH(i), svH(i + vec2(1.0, 0.0)), f.x), mix(svH(i + vec2(0.0, 1.0)), svH(i + vec2(1.0, 1.0)), f.x), f.y); }
  float svN(vec3 p){ float k = floor(p.y), f = fract(p.y); f = f * f * (3.0 - 2.0 * f); return mix(svN2(p.xz + k * vec2(17.3, 41.7)), svN2(p.xz + (k + 1.0) * vec2(17.3, 41.7)), f); }
#endif`;
  C.roughnessmap_fragment += `
#if defined( SURF_VAR ) && defined( USE_FOG )
  { vec3 sw = cameraPosition + vFogRel; vec3 sp = sw * vec3(1.0, 0.8, 1.0); /* true 3D: a flat pattern slanted by height drew diagonal bands on towers */ float sa = svN(sp * 0.09) * 0.5 + svN(sp * 0.41) * 0.3 + svN(sp * 2.3) * 0.2, sd = smoothstep(0.42, 0.74, sa);
    diffuseColor.rgb *= mix(1.04, 0.84, sd); roughnessFactor = clamp(roughnessFactor * mix(0.9, 1.12, sd), 0.04, 1.0); }
#endif`; }
/* only things that never move (world-space dirt would swim over a car) */
function surfVar() { const on = QUALITY.cur === 'high' || QUALITY.cur === 'mid'; for (const k of ['road', 'inter', 'asphalt', 'lot', 'sidewalk', 'concrete', 'facade', 'precast', 'jersey', 'f1', 'f2', 'f4', 'f6']) { const m = MAT[k]; if (!m || !m.isMeshStandardMaterial || !!(m.defines && m.defines.SURF_VAR) === on) continue; m.defines = m.defines || {}; if (on) m.defines.SURF_VAR = ''; else delete m.defines.SURF_VAR; m.needsUpdate = true; } }

// ---------- rounded edges ----------
/* A furniture-sized box gets a narrow chamfer on every edge that shares the faces' normals, so light rolls over the edge as if it were round.
   Same 24 corners as a plain box, only pulled in, plus 32 triangles. One geometry, like BoxGeometry: the seeded city depends on how many are made. */
const CHAMFER = (() => { const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position, n = g.attributes.normal, ix = Array.from(g.index.array), at = {}; /* corner sign key -> its three vertices by axis */
  for (let i = 0; i < 24; i++) { const s = [Math.sign(p.getX(i)), Math.sign(p.getY(i)), Math.sign(p.getZ(i))], ax = Math.abs(n.getX(i)) > .5 ? 0 : Math.abs(n.getY(i)) > .5 ? 1 : 2; (at[s.join()] = at[s.join()] || [])[ax] = i; }
  const pos = i => new THREE.Vector3(p.getX(i) * (Math.abs(n.getX(i)) > .5 ? 1 : .8), p.getY(i) * (Math.abs(n.getY(i)) > .5 ? 1 : .8), p.getZ(i) * (Math.abs(n.getZ(i)) > .5 ? 1 : .8));
  const tri = (a, b, c) => { const A = pos(a), B = pos(b), D = pos(c), N = B.clone().sub(A).cross(D.clone().sub(A)); ix.push(...(N.dot(A.add(B).add(D)) > 0 ? [a, b, c] : [a, c, b])); };
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const su of [-1, 1]) for (const sv of [-1, 1]) { const k0 = [0, 0, 0], k1 = [0, 0, 0]; k0[ax] = -1; k1[ax] = 1; k0[u] = k1[u] = su; k0[v] = k1[v] = sv; const a = at[k0.join()], b = at[k1.join()]; tri(a[u], b[u], b[v]); tri(a[u], b[v], a[v]); } }
  for (const k in at) tri(...at[k]); return ix; })();
{ const _bg = boxGeo; boxGeo = function (w, h, d, uvs) { const g = _bg(w, h, d, uvs), lo = Math.min(w, h, d); if (!(lo >= .05) || Math.max(w, d) > 3.2 || h > 2.1 || gfxTier() !== 'high') return g;
    const c = Math.min(.022, lo * .16), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < 24; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); p.setXYZ(i, Math.abs(n.getX(i)) > .5 ? X : X - Math.sign(X) * c, Math.abs(n.getY(i)) > .5 ? Y : Y - Math.sign(Y) * c, Math.abs(n.getZ(i)) > .5 ? Z : Z - Math.sign(Z) * c); }
    g.setIndex(CHAMFER); return g; }; }

// ---------- ground decals ----------
/* one 4x2 sheet: oil, crack, tar patch, damp stain / skid marks, litter and leaves, gum, drain rust */
let _gdMat = null;
function groundDecalMat() {
  if (_gdMat) return _gdMat; let sd = 91; const R = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; };
  const tex = ctex(1024, 512, x => { x.clearRect(0, 0, 1024, 512); const cell = (i, fn) => { x.save(); x.beginPath(); x.rect((i % 4) * 256 + 3, Math.floor(i / 4) * 256 + 3, 250, 250); x.clip(); x.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); fn(); x.restore(); };
    const soft = (cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.55, `rgba(${c},${a * .6})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
    cell(0, () => { for (let i = 0; i < 16; i++) soft(R(-48, 48), R(-48, 48), R(18, 58), '12,11,10', R(.2, .5)); for (let i = 0; i < 26; i++) soft(R(-105, 105), R(-105, 105), R(3, 9), '14,12,11', .6); });
    cell(1, () => { x.lineCap = 'round'; const go = (px, py, a, w, n) => { for (let i = 0; i < n; i++) { const nx = px + Math.cos(a) * 14, ny = py + Math.sin(a) * 14; x.strokeStyle = `rgba(14,13,12,${.85 - i / n * .35})`; x.lineWidth = Math.max(.8, w * (1 - i / n)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += R(-.55, .55); if (R(0, 1) < .2 && w > 1.6) go(px, py, a + R(-1.2, 1.2), w * .6, Math.floor(n * .5)); } }; go(-118, R(-30, 30), 0, 3.6, 17); go(R(-30, 30), 0, 1.6, 2.4, 8); });
    cell(2, () => { x.fillStyle = 'rgba(20,20,21,.72)'; x.beginPath(); x.moveTo(-98, -76); x.lineTo(94, -82); x.lineTo(100, 70); x.lineTo(-92, 82); x.closePath(); x.fill(); x.strokeStyle = 'rgba(8,8,8,.85)'; x.lineWidth = 6; x.stroke(); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R(50, 90) | 0},${R(50, 88) | 0},${R(50, 86) | 0},.35)`; x.fillRect(R(-92, 92), R(-74, 70), 2, 2); } });
    cell(3, () => { for (let i = 0; i < 12; i++) soft(R(-55, 55), R(-55, 55), R(35, 70), '40,38,34', .16); });
    cell(4, () => { for (const o of [-52, 40]) for (let i = 0; i < 60; i++) { const u = i / 60; x.fillStyle = `rgba(12,12,12,${.5 * Math.sin(u * Math.PI)})`; x.fillRect(-120 + u * 240, o + Math.sin(u * 2) * 12 + R(-1, 1), 5, 17); } });
    cell(5, () => { for (let i = 0; i < 46; i++) { x.save(); x.translate(R(-108, 108), R(-108, 108)); x.rotate(R(0, 6.3)); x.fillStyle = ['rgba(120,92,40,.9)', 'rgba(96,110,48,.9)', 'rgba(140,70,34,.9)', 'rgba(206,202,190,.92)', 'rgba(170,150,110,.9)'][Math.floor(R(0, 4.99))]; if (i % 6) { x.beginPath(); x.ellipse(0, 0, R(4, 8), R(2, 4), 0, 0, 6.3); x.fill(); } else x.fillRect(-7, -5, 14, 10); x.restore(); } });
    cell(6, () => { for (let i = 0; i < 34; i++) { x.fillStyle = `rgba(${R(24, 60) | 0},${R(24, 56) | 0},${R(22, 52) | 0},.75)`; x.beginPath(); x.ellipse(R(-112, 112), R(-112, 112), R(2.5, 6), R(2, 5), R(0, 3), 0, 6.3); x.fill(); } });
    cell(7, () => { for (let i = 0; i < 9; i++) soft(R(-30, 30), R(-60, 60), R(24, 50), '92,58,32', .22); }); });
  tex.anisotropy = 4; return _gdMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
function groundDecal(cell, x, y, z, w, d, ry) { const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv, u0 = (cell % 4) / 4, v0 = cell < 4 ? .5 : 0; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + .004 + uv.getX(i) * .242, v0 + .008 + uv.getY(i) * .484); g.rotateX(-Math.PI / 2); sgeo(g, groundDecalMat(), x, y, z, 0, ry, 0); g.dispose(); }
/* around one block: the half-street on each side, and its pavements */
function blockDecals(bx, bz) { for (let i = 0; i < 26; i++) { const h = k => bbHash(bx + i * 3.7, bz - i * 1.9, 20 + k), side = Math.floor(h(0) * 4), along = (h(1) - .5) * 78, road = i < 15, out = road ? 39.5 + h(2) * 9 : 34.2 + h(2) * 2.4, x = bx + (side < 2 ? (side ? out : -out) : along), z = bz + (side < 2 ? along : side === 2 ? out : -out);
    const c = road ? [0, 1, 1, 2, 3, 4, 7, 0][Math.floor(h(3) * 8)] : [5, 6, 6, 3, 1][Math.floor(h(3) * 5)], s = [2.2, 4.5, 3, 4, 6, 2.6, 2.4, 1.6][c] * (.7 + h(4) * .6);
    groundDecal(c, x, road ? -.034 : .026, z, s, c === 4 ? s * .36 : s, c === 4 ? (side < 2 ? Math.PI / 2 : 0) + (h(5) - .5) * .3 : c === 2 ? Math.floor(h(5) * 4) * Math.PI / 2 : h(5) * TAU); } }
{ const _nb = newDistrictBlock; newDistrictBlock = function (id, bx, bz, rec) { _nb(id, bx, bz, rec); if (gfxTier() !== 'potato') bbQuiet(() => blockDecals(bx, bz)); }; }

// ---------- light shafts under the street lamps ----------
{ const _lb = lampGlowBuild; lampGlowBuild = function (list) { _lb(list); const L = LAMPGLOW; if (L.shaft) { scene.remove(L.shaft); L.shaft.geometry.dispose(); L.shaft = null; } if (QUALITY.cur !== 'high' && QUALITY.cur !== 'mid') return;
    const N = 14, p = [], c = [], ix = []; for (const e of list) { const s = Array.isArray(e[4]) ? e[4][1] : (e[4] || 1), o = p.length / 3; for (let i = 0; i < N; i++) { const a = i / N * TAU, C = Math.cos(a), S = Math.sin(a); p.push(e[0] + C * .22, e[1] + 6.6 * s, e[2] + S * .22, e[0] + C * 3.1, e[1] + .3, e[2] + S * 3.1); c.push(1, 1, 1, 0, 0, 0); const j = (i + 1) % N; ix.push(o + i * 2, o + i * 2 + 1, o + j * 2 + 1, o + i * 2, o + j * 2 + 1, o + j * 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    if (!L.sm) L.sm = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { tint: { value: lin(0xffc27a) }, k: { value: 0 } }, /* brightest through the middle, nothing at the outline: a cone without an edge */
      vertexShader: 'attribute vec3 color; varying float vA; varying vec3 vN, vV; void main(){ vA = color.r; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 tint; uniform float k; varying float vA; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(tint, k * vA * vA * f * f * f);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }); g.computeVertexNormals(); L.shaft = new THREE.Mesh(g, L.sm); L.shaft.frustumCulled = false; L.shaft.renderOrder = 3; scene.add(L.shaft); };
  const _lt = lampGlowTick; lampGlowTick = function () { _lt(); const L = LAMPGLOW; if (!L.shaft) return; L.shaft.visible = !!(L.pool && L.pool.visible); L.sm.uniforms.k.value = L.pool ? L.pool.material.opacity * (.3 + .4 * Math.max(SKY.rain, SKY.cloud * .5)) : 0; }; } /* thicker in rain and mist */

// ---------- hook-up ----------
{ const _sq = setQuality; setQuality = function (q, why) { _sq(q, why); if (!renderer || !scene) return; csmSet(q === 'high' && VIDEO.shadows !== false); surfVar(); LAMPGLOW.key = ''; };
  const _rf = renderFrame0; renderFrame0 = function (withVM) { csmTick(); if (COMPOSER && PASSES.fxaa) { const v = renderer.getDrawingBufferSize(renderFrame0.v = renderFrame0.v || new THREE.Vector2()); PASSES.fxaa.uniforms.px.value.set(1 / v.x, 1 / v.y); PASSES.fxaa.enabled = VIDEO.aa !== false; PASSES.grade.renderToScreen = false; } _rf(withVM); }; }
