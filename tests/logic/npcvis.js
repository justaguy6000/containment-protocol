<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=-5; P.z=60; run(20); const a=spawnActor({look:'civilian',name:'V',team:'civ',role:'idle',x:-5,z:54,h:0}); a.home=null;
  const rep=tag=>{ const m=a.m; m.g.updateMatrixWorld(true); let sk=null; m.g.traverse(o=>{ if(o.isSkinnedMesh&&!sk) sk=o; });
    const hips=sk&&sk.skeleton.bones[0], hp=new THREE.Vector3(); if(hips) hips.getWorldPosition(hp);
    const bs=sk&&sk.geometry.boundingSphere; const v=new THREE.Vector3(); if(sk){ sk.boneTransform? sk.boneTransform(0,v):0; v.applyMatrix4(sk.matrixWorld); }
    let vis=true; for(let o=sk;o;o=o.parent){ if(!o.visible){ vis=false; break; } }
    log(tag+': g at '+m.g.position.toArray().map(n=>n.toFixed(2))+' scale '+m.g.scale.x.toFixed(2)+' inner '+(m.inner?m.inner.position.toArray().map(n=>n.toFixed(2))+' rotx '+m.inner.rotation.x.toFixed(2)+' scale '+m.inner.scale.x.toFixed(2):'-')+' | chain visible '+vis+' | root bone world '+hp.toArray().map(n=>n.toFixed(2))+' | vertex0 world '+v.toArray().map(n=>n.toFixed(2))+' | bsphere r '+(bs?bs.radius.toFixed(2):'-')+' frustumCulled '+(sk&&sk.frustumCulled)+' | mixer t '+(m.mixer&&m.mixer.time.toFixed(2))+' animAcc '+(a.animAcc||0).toFixed(2)); };
  rep('spawn'); run(30); rep('after 1s'); a.x=-5; a.z=20; run(30); rep('far 40m');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
