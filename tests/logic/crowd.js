<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=-131; P.z=-100; let tries=0;
  const wait=()=>{ run(6); if(AMB.state<3 && tries++<400){ setTimeout(wait,150); return; } go2(); };
  const go2=()=>{ log('crowd state '+AMB.state+' after '+tries+' waits; VIDEO.crowd '+VIDEO.crowd);
    for(const D of AMB.specs||[]){ const cars=AMB.cars.filter(c=>c.L.D===D).length, peds=AMB.peds.filter(p=>p.path.D===D).length; log(D.dk+': cars '+cars+' peds '+peds+' loops '+AMB.loops.filter(L=>L.D===D).length); }
    run(300); const lab=AMB.cars.filter(c=>c.L.D.dk==='lab'), mv=lab.filter(c=>c.v>2).length; log('lab cars moving '+mv+'/'+lab.length+' drivers drawn '+(AMB.drv?AMB.drv.count:0)+' crowd sprites drawn '+(AMB.crowd?AMB.crowd.mesh.geometry.instanceCount:0)+' signals '+(AMB.signals?AMB.signals.list.length:0)+' real drivers '+DRIVERS.pool.filter(d=>d.V).length);
    if(lab.length<500) log('ERR lab traffic thin'); if(!mv) log('ERR lab traffic not moving'); if(!(AMB.crowd&&AMB.crowd.mesh.geometry.instanceCount>50)) log('ERR no crowd drawn');
    const t0=performance.now(); for(let i=0;i<150;i++) ambientTick(1/30); log('ambientTick '+((performance.now()-t0)/150).toFixed(2)+' ms/frame (lab)');
    P.x=600; P.z=600; run(120); const t1=performance.now(); for(let i=0;i<150;i++) ambientTick(1/30); log('ambientTick '+((performance.now()-t1)/150).toFixed(2)+' ms/frame (downtown)');
    log('DONE'); };
  wait();
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
