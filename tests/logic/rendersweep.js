<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ $('pname').value='Tester'; startGame(); G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m);
  log('tier '+(typeof gpuTier==='function'?gpuTier():'?')+' composer '+!!COMPOSER+' crowd '+VIDEO.crowd);
  const spots=[['lab',0,60],['labSt',150,150],['downtown',621,560],['downtown2',700,800],['stores',675,70],['commerce',100,470],['hwy',-300,900]];
  let si=0; const nextSpot=()=>{ if(si>=spots.length){ health(); log('DONE'); return; } const [n,x,z]=spots[si++]; P.x=x; P.z=z; P.y=0;
    let k=0; const settle=()=>{ for(let i=0;i<10;i++){ worldTick(1/30); step(1/30);} if(++k<40 && wantedUnits(x,z).length) return setTimeout(settle,30); for(let i=0;i<60;i++){worldTick(1/30);step(1/30);} sweep(n); };
    settle(); };
  const sweep=n=>{ const out=[]; for(let a=0;a<16;a++){ P.yaw=a/16*Math.PI*2; P.pitch=a%4===3?-.5:0; step(1/30); updateLighting(camera.position.x,camera.position.y,camera.position.z);
      let err=null; try{ renderFrame(true); }catch(e){ err=e; } out.push(DRAWSTATS.calls+(err?'!':''));
      if(err) log('ERR render '+n+' yaw '+a+': '+String(err.stack||err).split('\n').slice(0,6).join(' | ')); }
    log(n+' calls per yaw: '+out.join(' ')); setTimeout(nextSpot,50); };
  const health=()=>{ let badM=0, badS=0, badI=0, names=[]; scene.updateMatrixWorld(true);
    scene.traverse(o=>{ if(!o.visible) return; if(o.matrixWorld.elements.some(v=>!Number.isFinite(v))){ badM++; if(names.length<8) names.push('M:'+(o.name||o.type)); }
      const g=o.geometry; if(g&&o.isMesh&&!o.isSkinnedMesh&&o.frustumCulled){ if(!g.boundingSphere) g.computeBoundingSphere(); const bs=g.boundingSphere; if(!bs||!Number.isFinite(bs.radius)||!Number.isFinite(bs.center.x)){ badS++; if(names.length<8) names.push('S:'+(o.name||o.type)+':'+(g.attributes.position&&g.attributes.position.count)); }
        else if(g.attributes.position&&g.attributes.position.count<400000){ const s0=bs.radius; const c=bs.center.clone(); g.computeBoundingSphere(); if(g.boundingSphere.radius>s0*1.05+.1||g.boundingSphere.center.distanceTo(c)>s0*.05+.1){ badS++; if(names.length<8) names.push('stale:'+(o.name||o.type)+' r '+s0.toFixed(1)+'->'+g.boundingSphere.radius.toFixed(1)); } } }
      if(o.isInstancedMesh&&o.count>o.instanceMatrix.count){ badI++; names.push('I:'+(o.name||'inst')); } });
    log('health: bad matrices '+badM+' bad/stale bounds '+badS+' bad instance counts '+badI+' '+names.join(', ')); if(badM||badS||badI) log('ERR scene health'); };
  nextSpot();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
