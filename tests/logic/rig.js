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
  // source vs target: world direction of each limb at the same moment of the same clip
  const dir=(bones,a,b)=>{ if(!a||!b) return null; a.getWorldPosition(v); b.getWorldPosition(w); return w.clone().sub(v).normalize(); };
  for (const n of Object.keys(PEOPLE_FILES)) {
    const P_=ASSETS.people[n]; if(!P_) continue; const fem=PEOPLE_FEM.has(n), src=makeAvatar(fem?'Female_Adult_01':'Male_Adult_05', LOOKS.civilian), tgt=makeAvatar(n, LOOKS.civilian), map=RIG_MAP[P_.rig];
    for(const m of [src,tgt]){ m.acts.walk.play(); m.mixer.update(.37); m.g.updateMatrixWorld(true); }
    const sb={}; src.model.traverse(o=>{ if(o.isBone) sb[o.name]=o; }); const SB=k=>rbBone(sb,k), TB=k=>tgt.bones[map[k]];
    const out=[]; for(const [p,c] of [['L_UpperArm','L_Forearm'],['L_Forearm','L_Hand'],['L_Thigh','L_Calf'],['Spine','Neck'],['L_Clavicle','L_UpperArm']]){ const ds=dir(sb,SB(p),SB(c)), dt=dir(null,TB(p),TB(c)); out.push(p+' '+(ds&&dt?(Math.acos(clamp(ds.dot(dt),-1,1))*57.3).toFixed(0)+'°':'?')+(ds?' src('+ds.x.toFixed(2)+','+ds.y.toFixed(2)+','+ds.z.toFixed(2)+')':'')+(dt?' tgt('+dt.x.toFixed(2)+','+dt.y.toFixed(2)+','+dt.z.toFixed(2)+')':'')); }
    log(n+' :: '+out.join(' | ')); const worst=Math.max(...out.map(t=>+(t.match(/ (\d+)°/)||[0,0])[1])); if(worst>25) console.log('ERR retarget '+n+' limb off by '+worst+'°');
  }
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
