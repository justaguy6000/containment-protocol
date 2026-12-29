<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  // where the CPU goes per frame (rendering stubbed out): wrap every global *Tick / update* function and time it
  const T={}; const names=Object.getOwnPropertyNames(window).filter(n=>{ try{ return typeof window[n]==='function'&&/^(update[A-Z]|.*Tick$|vehicleSeparation|carHitsPeople|animateAvatar|liteSweep|flashBars|placeVehicle|collideCircle|floorY|vehHeightAt|ragdollStep)/.test(n)&&!/^(requestAnimationFrame)/.test(n);}catch(e){return false;} });
  for(const n of names){ const f=window[n]; try{ window[n]=function(){ const t=performance.now(); try{ return f.apply(this,arguments);} finally{ T[n]=(T[n]||0)+performance.now()-t; } }; }catch(e){} }
  for(const [nm,x,z] of [['downtown',600,600],['stores',650,0],['civic',0,650],['lab',0,0]]){
    P.x=x; P.z=z; run(150); for(const k in T) T[k]=0; const t0=performance.now(), N=300; let ws=0, ss=0;
    for(let i=0;i<N;i++){ const a=performance.now(); worldTick(1/30); const b=performance.now(); step(1/30); ss+=performance.now()-b; ws+=b-a; }
    const tot=(performance.now()-t0)/N; log(nm+': '+tot.toFixed(2)+' ms/frame (worldTick '+(ws/N).toFixed(2)+', step '+(ss/N).toFixed(2)+') actors '+ACTORS.length+' veh '+VEH.length+' boxes '+BOXES.length);
    log('  top: '+Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+(v/N).toFixed(2)).join(', ')); }
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
