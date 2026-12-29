<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  // are there people who exist but can't be seen? (no model, not in the scene, no meshes, zero scale, NaN position, all materials invisible)
  const spots=[[0,60],[-135,-90],[650,0],[0,650],[600,600],[700,700],[90,585]]; let k=0; const bad={}, seen=new Set(); let total=0;
  const check=()=>{ for(const a of ACTORS){ if(a.gone||!a.alive||seen.has(a)) continue; seen.add(a); total++; let why=null;
      if(!a.m) why='no model'; else if(!a.m.g.parent) why='not in scene'; else { let meshes=0, vis=0; a.m.g.traverse(o=>{ if(o.isMesh||o.isSkinnedMesh){ meshes++; const ms=Array.isArray(o.material)?o.material:[o.material]; if(o.visible && ms.some(m=>m&&m.visible!==false&&(m.opacity==null||m.opacity>.05))) vis++; } });
        if(!meshes) why='no meshes'; else if(!vis) why='all meshes hidden'; else if(!isFinite(a.x)||!isFinite(a.z)) why='NaN position'; else if(a.m.g.scale.x<.01) why='zero scale'; else if(!a.m.g.visible && !a.inside && !a.amb) why='group hidden'; }
      if(why){ const key=why+' ('+(a.name||a.role)+'/'+(a.m&&a.m.name||a.look||'')+')'; bad[key]=(bad[key]||0)+1; } } };
  const next=()=>{ if(k>=spots.length){ log('actors checked '+total+'; problems: '+(Object.keys(bad).length?Object.entries(bad).map(([k,v])=>k+' ×'+v).join(' | '):'none')); log('crowd chars baked '+(AMB.okChars?AMB.okChars.length:'-')+' of '+(AMB.chars?AMB.chars.length:'-')+' '+(AMB.chars||[]).filter((c,i)=>!(AMB.okChars||[]).includes(i)).join(',')); log('DONE'); return; }
    P.x=spots[k][0]; P.z=spots[k][1]; k++; run(120); check(); setTimeout(next,300); };
  next();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
