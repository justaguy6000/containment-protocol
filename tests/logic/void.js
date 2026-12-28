<script>
// Regression for the "void" (nothing renders when driving / after entering a car): no NaN anywhere, the camera follows, nearby units built and shown.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; killPlayer=(r)=>console.log('T killPlayer '+r);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  const F=new THREE.Frustum(), M4=new THREE.Matrix4(), S=new THREE.Sphere();
  const vis=()=>{ camera.updateMatrixWorld(); scene.updateMatrixWorld(); F.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)); let n=0;
    scene.traverseVisible(o=>{ if(!o.isMesh||o.userData.lod) return; const g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if(S.center.distanceTo(camera.position)-S.radius>150) return; if(o.frustumCulled===false||F.intersectsSphere(S)) n++; }); return n; };
  const near=()=>{ const [x,z]=playerXZ(); let b=0,v=0; for(const id in DIST.built){ const u=WORLD.byId[id]; if(!u||unitDist(u,x,z)>60) continue; b++; if(DIST.built[id].group.visible) v++; } return [b,v,WORLD.units.filter(u=>unitDist(u,x,z)<=60).length]; };
  const check=tag=>{ const [b,v,w]=near(), n=vis(), cam=camera.position, nanV=VEH.filter(U=>!Number.isFinite(U.x+U.z)).length;
    log(tag+': pos '+playerXZ().map(Math.round)+' units built/visible/wanted '+b+'/'+v+'/'+w+' meshes in view '+n+' cam '+cam.toArray().map(v=>v.toFixed(1))+' inCar '+!!P.inCar+' NaN cars '+nanV);
    if(!Number.isFinite(cam.x+cam.y+cam.z)) log('ERR camera NaN at '+tag); if(nanV) log('ERR '+nanV+' NaN cars at '+tag); if(v<w) log('ERR units missing at '+tag); if(n<40) log('ERR almost nothing in view at '+tag);
    const [px,pz]=playerXZ(); if(Math.hypot(cam.x-px,cam.z-pz)>12) log('ERR camera '+Math.hypot(cam.x-px,cam.z-pz).toFixed(1)+' m from the player at '+tag); };
  const nearestCar=()=>VEH.filter(V=>V!==PCAR&&!V.gone&&V.g.parent).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];
  P.x=621; P.z=560; P.y=0; run(200); check('downtown on foot');
  let c=nearestCar(); carjack(c); run(60); check('in car (downtown)');
  KEYS.KeyW=true; for(let k=0;k<4;k++){ run(60); check('driving '+(k+1)*2+'s'); } KEYS.KeyW=false; PCAR.v=0;
  exitCar(); run(30); check('after exit');
  P.x=200; P.z=480; run(200); check('civic on foot');
  c=nearestCar(); carjack(c); run(60); check('in car (civic)'); PCAR.h=Math.atan2(200-PCAR.x,480-PCAR.z)+Math.PI; KEYS.KeyW=true; for(let k=0;k<6;k++){ run(60); check('driving civic '+(k+1)*2+'s'); } KEYS.KeyW=false;
  P.inCar&&(PCAR.v=0); exitCar(); exitInteriorNow(); P.x=560; P.z=-100; run(200); check('market on foot');
  c=nearestCar(); carjack(c); run(30); check('in car (market)'); KEYS.KeyW=true; for(let k=0;k<4;k++){ run(60); check('driving market '+(k+1)*2+'s'); } KEYS.KeyW=false;
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
