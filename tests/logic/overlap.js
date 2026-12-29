<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  run(60); const near=VEH.filter(V=>!V.gone&&Math.hypot(V.x,V.z-20)<90);
  log('vehicles near the institute: '+near.map(V=>V.type+(V===PCAR?'(yours)':'')+(V.traffic?'T':'')+(V.parked?'P':'')+'@'+V.x.toFixed(1)+','+V.z.toFixed(1)).join(' | '));
  const pairs=[]; for(let i=0;i<VEH.length;i++) for(let j=i+1;j<VEH.length;j++){ const A=VEH[i],B=VEH[j]; if(A.gone||B.gone) continue; if(Math.hypot(A.x-B.x,A.z-B.z)<2.2 && Math.abs((A.y||0)-(B.y||0))<1.5) pairs.push(A.type+(A===PCAR?'*':'')+'@'+A.x.toFixed(1)+','+A.z.toFixed(1)+' ~ '+B.type+(B===PCAR?'*':'')+'@'+B.x.toFixed(1)+','+B.z.toFixed(1)+' '+(A.cutscene||A.story||'')+(B.cutscene||B.story||'')); }
  log('overlapping pairs '+pairs.length+': '+pairs.slice(0,10).join(' || '));
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
