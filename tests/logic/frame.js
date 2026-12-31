<script>
// Regression: timers, hit marker / toast timing, the bomb clock while tracing, floors, call-off cars; and that the fast
// per-frame matrix pass and prop culling draw exactly what three.js would.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ const realRender=renderer.render; renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; loop=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), bad=m=>console.log('ERR '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  run(5);
  // timers: order, cancel, a callback that cancels another
  { const o=[]; later(.02,()=>o.push('b')); later(.01,()=>o.push('a')); const x=later(.03,()=>o.push('x')); later(.025,()=>laterCancel(x)); G.time+=.1; runTimers(); log('timer order '+o.join('')); if(o.join('')!=='ab') bad('timers out of order or cancel failed: '+o); }
  // hit marker: rapid hits keep it on
  { hitMarker(false); G.time+=.08; runTimers(); hitMarker(false); G.time+=.08; runTimers(); log('hit marker after a second hit: '+$('hitm').className); if($('hitm').className!=='on') bad('hit marker cleared by the previous hit'); G.time+=.2; runTimers(); if($('hitm').className) bad('hit marker stuck'); }
  // toast lasts about as long as asked
  { toast('Short.',2); drawHUD.dt=.1; let n=0; while($('toast').classList.contains('on')&&n<300){ drawHUD(); n++; } log('2 s toast stayed '+(n*.1).toFixed(1)+' s'); if(n<18||n>23) bad('toast time wrong'); }
  // bomb clock keeps running while you trace the SUVs, and stops when the crew is dead at the hideout
  { const ph=G.phase; for(const a of ACTORS) if(a.team==='robber') a.gone=true; G.phase='track'; G.hideT=240; updateHideout(1); log('clock while tracing '+G.hideT); if(G.hideT!==239) bad('bomb clock cancelled while tracing'); G.phase='safehouse'; updateHideout(1); if(G.hideT!==null) bad('clock runs with nobody left'); G.phase=ph; }
  // somebody on the floor above doesn't push you; somebody on your floor does
  { const a=ACTORS.find(a=>a.alive&&!a.gone); const px=P.x, pz=P.z, k=[a.x,a.z,a.y]; const test=y=>{ P.x=px; P.z=pz; P.vy=0; a.x=px+.2; a.z=pz; a.y=y; updatePlayer(1/60); return Math.hypot(P.x-px,P.z-pz); };
    const up=test((P.y||0)+4.2), same=test(P.y||0); log('pushed by someone upstairs '+up.toFixed(2)+', on your floor '+same.toFixed(2)); if(up>.05) bad('pushed through the floor'); if(same<.2) bad('no push on the same floor'); [a.x,a.z,a.y]=k; P.x=px; P.z=pz; }
  // a called-off police car leaves the world
  { const V=makeVehicle('police'); V.x=P.x+200; V.z=P.z; V.v=5; placeVehicle(V); VEH.push(V); PURSUERS.push(V); V.leaving=true; pursuerLeave(V,1/30); G.time+=.05; runTimers(); log('called-off car removed '+!VEH.includes(V)+' '+!V.g.parent); if(VEH.includes(V)||V.g.parent) bad('called-off car leaked'); }
  // rendering: transforms and prop culling
  const check=n=>{ for(let y=0;y<4;y++){ P.yaw=y*Math.PI/2; P.pitch=y===3?-.4:0; frame(); renderFrame(true);
      const got=new Map(); scene.traverseVisible(o=>got.set(o,o.matrixWorld.elements.slice())); scene.updateMatrixWorld(true); let w=0, eg=''; for(const [o,e] of got) { const t=o.matrixWorld.elements; for(let i=0;i<16;i++) if(Math.abs(t[i]-e[i])>1e-3){ w++; if(!eg) eg=(o.name||o.type)+' < '+(o.parent&&(o.parent.name||o.parent.type)); break; } }
      const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)), M=new THREE.Matrix4(), bs=new THREE.Sphere(); let all=0,drawn=0,miss=0,tA=0,tD=0;
      for(const k in WORLD.propCullers) for(const R of WORLD.propCullers[k]) { const im=R.ims[0], on=new Set(R.idx.slice(0,im.count)); all+=R.n; drawn+=im.count; for(const q of R.ims){ const t=(q.geometry.index?q.geometry.index.count:q.geometry.attributes.position.count)/3; tA+=t*R.n; tD+=t*q.count; }
        R.ims.forEach((q,qi)=>{ for(let i=0;i<R.n;i++) if(!on.has(i)){ M.fromArray(R.src[qi],i*16); bs.copy(q.geometry.boundingSphere).applyMatrix4(M); if(fr.intersectsSphere(bs)) miss++; } for(let i=0;i<q.count;i++) for(let j=0;j<16;j++) if(q.instanceMatrix.array[i*16+j]!==R.src[qi][R.idx[i]*16+j]) { miss++; break; } }); }
      log(n+' yaw '+y+': objects '+got.size+' wrong transforms '+w+' '+eg+' · props '+drawn+'/'+all+' drawn, missing '+miss+' · prop ktris '+Math.round(tA/1000)+' -> '+Math.round(tD/1000)); if(w) bad('matrix pass differs'); if(miss) bad('visible prop skipped'); } };
  /* fog must depend on the distance from you, not from the middle of the map, for every kind of material */
  { const S=new THREE.Scene(); S.fog=new THREE.FogExp2(0xffffff,.0024); const cam=new THREE.PerspectiveCamera(50,1,.1,500), T=new THREE.WebGLRenderTarget(8,8), px=new Uint8Array(4), tm=renderer.toneMapping; renderer.toneMapping=THREE.NoToneMapping;
    const fogOf=(M,x)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new M({color:0})); m.position.set(x,1.7,x-100); S.add(m); cam.position.set(x,1.7,x); cam.updateMatrixWorld(); renderer.setRenderTarget(T); realRender.call(renderer,S,cam); renderer.readRenderTargetPixels(T,4,4,1,1,px); renderer.setRenderTarget(null); S.remove(m); return px[0]; };
    const out=[]; for(const M of [THREE.MeshStandardMaterial,THREE.MeshLambertMaterial,THREE.MeshBasicMaterial]) for(const x of [0,700]) out.push(fogOf(M,x)); renderer.toneMapping=tm;
    log('fog at 100 m, middle of the map / 1 km away: '+out.join(' ')); if(out[0]<10||out.some(v=>Math.abs(v-out[0])>6)) console.log('ERR fog depends on the place or the material: '+out.join(' ')); }
  const spots=[['lab',0,60],['stores',675,70]]; let si=0; const next=()=>{ if(si>=spots.length){ log('DONE'); return; } const [n,x,z]=spots[si++]; P.x=x; P.z=z; P.y=0; let k=0;
    const settle=()=>{ run(8); if(++k<60&&wantedUnits(x,z).length) return setTimeout(settle,20); run(30); WORLD.t=0; worldTick(.3); flushWorldProps(); check(n);
      const t0=performance.now(); for(let i=0;i<20;i++) scene.updateMatrixWorld(); const t1=performance.now(); for(let i=0;i<20;i++) matrixPass(scene,false); const t2=performance.now(); for(let i=0;i<20;i++){ P.yaw+=.05; camera.rotation.y=P.yaw; propCull(); } const t3=performance.now(); log(n+' ms: three.js matrices '+((t1-t0)/20).toFixed(2)+', ours '+((t2-t1)/20).toFixed(2)+', prop cull '+((t3-t2)/20).toFixed(2)); setTimeout(next,20); }; settle(); };
  next();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
