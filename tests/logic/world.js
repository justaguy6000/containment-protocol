<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const T0=performance.now(); const log=m=>console.log('T '+((performance.now()-T0)/1000).toFixed(1)+' '+m);
  window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),30);
  const st=()=>{const u=Object.keys(DIST.built).filter(k=>k.includes('|')); return `units ${u.length}/${WORLD.units.length} vis ${u.filter(k=>DIST.built[k].group.visible).length} last ${WORLD.lastMs.toFixed(0)}ms boxes ${BOXES.length} traffic ${TRAFFIC.length} actors ${ACTORS.length} lod ${WORLD.lodGroup?WORLD.lodGroup.children.length:0} cur ${DIST.cur}`;};
  log('start '+st());
  let n=0; const iv=setInterval(()=>{ n++; log(st()); if(n===4){ P.x=600;P.z=600; log('teleport downtown'); } if(n===8){ P.x=-300;P.z=700; } if(n>=12){ clearInterval(iv); const by={}; for(const k in DIST.built){const d=unitDistrict(k); by[d]=(by[d]||0)+1;} log('by district '+JSON.stringify(by)); log('DONE'); } },2500);
  loop();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
