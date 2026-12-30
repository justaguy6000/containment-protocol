<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ $('pname').value='Tester'; startGame(); G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m);
  log('tier '+(typeof gpuTier==='function'?gpuTier():'?')+' composer '+!!COMPOSER+' crowd '+VIDEO.crowd);
  const spots=[['lab',0,60,1],['downtown',621,560,1],['stores',675,70],['commerce',100,470]];
  let si=0; const nextSpot=()=>{ if(si>=spots.length){ if(!window.QUICK) health(); log('DONE'); return; } const [n,x,z,full]=spots[si++]; sweep.full=full; P.x=x; P.z=z; P.y=0;
    let k=0; const settle=()=>{ for(let i=0;i<10;i++){ worldTick(1/30); step(1/30);} if(++k<40 && wantedUnits(x,z).length) return setTimeout(settle,30); for(let i=0;i<60;i++){worldTick(1/30);step(1/30);} sweep(n); };
    settle(); };
  const quick=n=>{ health(); const fr=new THREE.Frustum(), m=new THREE.Matrix4(); P.yaw=0; step(1/30); camera.updateMatrixWorld(); m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse); fr.setFromProjectionMatrix(m);
    const by={}, byG={}; let n2=0; scene.traverseVisible(o=>{ if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)) return; if(o.frustumCulled&&!fr.intersectsObject(o)) return; n2++; if(o.geometry){ const gk=o.geometry.uuid; const e=byG[gk]||(byG[gk]={n:0,v:o.geometry.attributes.position?o.geometry.attributes.position.count:0,m:(o.material&&(o.material.name||o.material.type))+'', p:(o.parent&&(o.parent.name||o.parent.type))+'',sk:!!o.isSkinnedMesh}); e.n++; } let p=o, path=[]; while(p&&p!==scene&&path.length<3){ path.unshift(p.name||p.type); p=p.parent; } const k=path.join('/')+' |'+(o.material&&(o.material.name||o.material.type)); by[k]=(by[k]||0)+1; });
    log(n+' shared geometry (instancing candidates): '+Object.values(byG).filter(e=>e.n>4).sort((a,b)=>b.n-a.n).slice(0,12).map(e=>e.n+'× '+e.v+'v '+e.m+' in '+e.p+(e.sk?' skinned':'')).join('  ;  ')+' | skinned draws '+Object.values(byG).filter(e=>e.sk).reduce((t,e)=>t+e.n,0));
    log(n+' visible draws ~'+n2+' top: '+Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>v+'×'+k).join('  ;  ')); setTimeout(nextSpot,50); };
  const sweep=n=>{ if(!sweep.full||window.QUICK) return quick(n); const out=[]; for(let a=0;a<8;a++){ P.yaw=a/8*Math.PI*2; P.pitch=a%4===3?-.5:0; step(1/30); updateLighting(camera.position.x,camera.position.y,camera.position.z);
      let err=null; try{ renderFrame(true); }catch(e){ err=e; } out.push(DRAWSTATS.calls+(err?'!':''));
      if(err) log('ERR render '+n+' yaw '+a+': '+String(err.stack||err).split('\n').slice(0,6).join(' | ')); }
    log(n+' calls per yaw: '+out.join(' ')); setTimeout(nextSpot,50); };
  const health=()=>{ let badM=0, badS=0, badI=0, names=[]; scene.updateMatrixWorld(true);
    scene.traverse(o=>{ if(!o.visible) return; if(o.matrixWorld.elements.some(v=>!Number.isFinite(v))){ badM++; if(names.length<8) names.push('M:'+(o.name||o.type)); }
      const g=o.geometry; if(g&&o.isMesh&&!o.isSkinnedMesh&&o.frustumCulled&&!o.userData.ck){ /* far-chunk meshes hide parts by collapsing them to the origin: harmless */ if(!g.boundingSphere) g.computeBoundingSphere(); const bs=g.boundingSphere; if(!bs||!Number.isFinite(bs.radius)||!Number.isFinite(bs.center.x)){ badS++; if(names.length<8) names.push('S:'+(o.name||o.type)+':'+(g.attributes.position&&g.attributes.position.count)); }
        else if(g.attributes.position&&g.attributes.position.count<400000){ const s0=bs.radius; const c=bs.center.clone(); g.computeBoundingSphere(); if(g.boundingSphere.radius>s0*1.05+.1||g.boundingSphere.center.distanceTo(c)>s0*.05+.1){ const grew=g.boundingSphere.radius>s0*1.05+.1; if(grew) badS++; if(names.length<10&&grew){ let p=o,ch=[]; while(p&&p!==scene){ ch.push((p.name||p.type)+(p.userData&&Object.keys(p.userData).length?'{'+Object.keys(p.userData).join(',')+'}':'')); p=p.parent; } const mt=o.material, col=mt&&mt.color?mt.color.getHexString():'-'; names.push('grew:'+ch.join('<')+' r '+s0.toFixed(1)+'->'+g.boundingSphere.radius.toFixed(1)+' c0 '+c.x.toFixed(0)+','+c.y.toFixed(0)+','+c.z.toFixed(0)+' c1 '+g.boundingSphere.center.x.toFixed(0)+','+g.boundingSphere.center.z.toFixed(0)+' verts '+g.attributes.position.count+' mat '+(mt&&(mt.name||mt.type))+' #'+col+' map '+!!(mt&&mt.map)+(mt&&mt.map&&mt.map.image&&mt.map.image.src?' '+String(mt.map.image.src).slice(-30):'')+' pos '+o.position.x.toFixed(0)+','+o.position.z.toFixed(0)); } } } }
      if(o.isInstancedMesh&&o.count>o.instanceMatrix.count){ badI++; names.push('I:'+(o.name||'inst')); } });
    log('health: bad matrices '+badM+' bad/stale bounds '+badS+' bad instance counts '+badI+' '+names.join(', ')); if(badM||badS||badI) log('ERR scene health'); };
  /* a broken (NaN) transform and bone get healed */
  const tst=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial()); scene.add(tst); tst.position.set(NaN,0,0);
  const sk=(()=>{ let r=null; for(const a of ACTORS){ if(a.gone||!a.m||!a.m.g) continue; a.m.g.traverse(o=>{ if(!r&&o.isSkinnedMesh) r=o; }); if(r) break; } return r; })();
  if(sk) sk.skeleton.bones[1].position.x=NaN;
  const hn=sceneHeal(); const okT=Number.isFinite(tst.matrixWorld.elements[12]); const okS=!sk||sk.skeleton.boneMatrices.every(Number.isFinite);
  log('heal: fixed '+hn+' objects, box finite '+okT+', skinned '+(sk?'tested':'none')+' finite '+okS); if(!okT||!okS) log('ERR heal failed'); scene.remove(tst);
  nextSpot();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
