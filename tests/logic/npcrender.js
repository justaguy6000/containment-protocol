<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=-5; P.z=60; run(20); const a=spawnActor({look:'civilian',name:'V',team:'civ',role:'idle',x:-5,z:54,h:0}); a.home=null; run(10);
  const rt=new THREE.WebGLRenderTarget(64,64); const cam=new THREE.PerspectiveCamera(40,1,.1,100); cam.position.set(-5,1.1,58); cam.lookAt(-5,1.1,54);
  const px=()=>{ const b=new Uint8Array(4*64*64); renderer.readRenderTargetPixels(rt,0,0,64,64,b); let n=0; const c0=[b[0],b[1],b[2]]; for(let i=0;i<64*64;i++){ const j=i*4; if(Math.abs(b[j]-c0[0])+Math.abs(b[j+1]-c0[1])+Math.abs(b[j+2]-c0[2])>30) n++; } return n; };
  const shot=(sc,tag)=>{ renderer.setRenderTarget(rt); renderer.setClearColor(0xff00ff,1); renderer.clear(); renderer.render(sc,cam); renderer.setRenderTarget(null); log(tag+': non-background pixels '+px()); };
  // 1: the actor alone in a clean scene
  const S=new THREE.Scene(); S.add(new THREE.HemisphereLight(0xffffff,0x444444,1)); const par=a.m.g.parent; S.add(a.m.g); shot(S,'clean scene');
  { const red=new THREE.MeshBasicMaterial({color:0xff0000,skinning:true,side:THREE.DoubleSide}); const keep=[]; a.m.g.traverse(o=>{ if(o.isSkinnedMesh){ keep.push([o,o.material]); o.material=red; } }); shot(S,'clean, red basic skinned');
    const sk=keep[0][0]; log('skel bones '+sk.skeleton.bones.length+' boneMatrices[0..3] '+Array.from(sk.skeleton.boneMatrices.slice(0,4)).map(n=>n.toFixed(2))+' bone0 '+sk.skeleton.bones[0].name+' parent '+(sk.skeleton.bones[0].parent&&sk.skeleton.bones[0].parent.type)+' bindMatrix det '+sk.bindMatrix.determinant().toFixed(3)+' boneInverse0 det '+sk.skeleton.boneInverses[0].determinant().toFixed(4)+' geo index '+!!sk.geometry.index+' count '+sk.geometry.attributes.position.count+' drawRange '+sk.geometry.drawRange.count+' groups '+sk.geometry.groups.length);
    const nanB=Array.from(sk.skeleton.boneMatrices).some(n=>!isFinite(n)); log('NaN in bone matrices '+nanB+' nan in skinWeight '+Array.from(sk.geometry.attributes.skinWeight.array.slice(0,400)).some(n=>!isFinite(n)));
    const plain=new THREE.Mesh(sk.geometry,new THREE.MeshBasicMaterial({color:0x00ff00,side:THREE.DoubleSide})); plain.matrixAutoUpdate=false; plain.matrix.copy(sk.matrixWorld); const S2=new THREE.Scene(); S2.add(plain); shot(S2,'same geometry, not skinned');
    keep.forEach(([o,m])=>o.material=m); }
  { const n=Object.keys(ASSETS.avatars)[0]; const raw=THREE.SkeletonUtils.clone(ASSETS.avatars[n].scene); raw.position.set(-5,0,54); const S3=new THREE.Scene(); S3.add(new THREE.HemisphereLight(0xffffff,0x444444,1)); S3.add(raw); raw.updateMatrixWorld(true); shot(S3,'raw clone of '+n+' (never animated)');
    const mx=new THREE.AnimationMixer(raw); const c=ASSETS.clips.m_idle_neutral_01; if(c){ mx.clipAction(c).play(); mx.update(.5); } shot(S3,'raw clone + idle clip');
    let sk2=null; raw.traverse(o=>{ if(o.isSkinnedMesh&&!sk2) sk2=o; }); log('raw skinned frustumCulled '+sk2.frustumCulled+' bsphere '+(sk2.geometry.boundingSphere?sk2.geometry.boundingSphere.center.toArray().map(v=>v.toFixed(2))+' r '+sk2.geometry.boundingSphere.radius.toFixed(2):'none')+' matrixWorld pos '+new THREE.Vector3().setFromMatrixPosition(sk2.matrixWorld).toArray().map(v=>v.toFixed(2)));
    sk2.frustumCulled=false; shot(S3,'raw clone, culling off'); }
  // 2: without onBeforeCompile hooks on its materials
  const saved=[]; a.m.g.traverse(o=>{ if(o.isSkinnedMesh){ const ms=Array.isArray(o.material)?o.material:[o.material]; ms.forEach(m=>{ saved.push([m,m.onBeforeCompile]); log('mat '+m.name+' type '+m.type+' skinning '+m.skinning+' obc '+(m.onBeforeCompile+'').slice(0,80).replace(/\s+/g,' ')+' colorWrite '+m.colorWrite+' side '+m.side+' transparent '+m.transparent+' alphaTest '+m.alphaTest+' opacity '+m.opacity+' visible '+m.visible+' depthFunc '+m.depthFunc+' blending '+m.blending); }); } });
  // 3: back in the real scene, from the same camera
  par.add(a.m.g); shot(scene,'real scene');
  saved.forEach(([m])=>{ m.onBeforeCompile=function(){}; m.customProgramCacheKey=()=>'plain'+Math.random(); m.needsUpdate=true; }); shot(scene,'real scene, no shader hooks');
  const f=scene.fog; scene.fog=null; saved.forEach(([m])=>m.needsUpdate=true); shot(scene,'real scene, no fog'); scene.fog=f;
  log('overrideMaterial '+!!scene.overrideMaterial+' cam layers '+camera.layers.mask+' mesh layers '+(()=>{let L=[];a.m.g.traverse(o=>{ if(o.isSkinnedMesh) L.push(o.layers.mask); }); return L.join(',');})());
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
