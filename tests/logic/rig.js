<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  const log=m=>console.log('T '+m), v=new THREE.Vector3(), w=new THREE.Vector3();
  for (const n of Object.keys(PEOPLE_FILES)) {
    const P_=ASSETS.people[n]; if(!P_){ log(n+' NOT LOADED'); continue; }
    const t0=performance.now(); const m=makeAvatar(n, LOOKS.civilian); const ms=performance.now()-t0;
    const clips=P_.clips||{}, ck=Object.keys(clips), tr=ck.length?clips[ck[0]].tracks.length:0;
    const map=RIG_MAP[P_.rig], miss=Object.keys(map).filter(k=>!m.bones[map[k]]);
    if(m.acts&&m.acts.walk){ m.acts.walk.play(); m.mixer.update(.37); }
    m.g.updateMatrixWorld(true);
    const dy=(s,h)=>{ const a=m.bones[map[s]], b=m.bones[map[h]]; if(!a||!b) return 'n/a'; a.getWorldPosition(v); b.getWorldPosition(w); return (w.y-v.y).toFixed(2); };
    const head=m.bones[map.Head]; head&&head.getWorldPosition(v);
    log(`${n} rig ${P_.rig} scale ${(P_.scale||1).toFixed(4)} clips ${ck.length} tracks ${tr} acts ${Object.keys(m.acts||{}).join('/')} missing [${miss.join(',')}] handL-shoulder ${dy('L_UpperArm','L_Hand')} handR ${dy('R_UpperArm','R_Hand')} headY ${head?v.y.toFixed(2):'?'} ${ms.toFixed(0)}ms`);
  }
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
