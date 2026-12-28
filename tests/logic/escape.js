<script>
// Aftermath, trapped case: blast while inside a downtown tower, get out in time, the city comes apart, second blast, hospital.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; VIDEO.crowd=.25; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  const ends=[]; endGame=(k,o)=>{ ends.push([k,o&&o.mode]); log('endGame '+k+' '+(o&&o.mode)+': '+String(o&&(o.reason||o.text)).slice(0,90)); };
  const wait=(cond,cb,n=0)=>{ run(3); if(cond()||n>500) cb(n); else setTimeout(()=>wait(cond,cb,n+1),40); };
  P.x=675; P.z=430; P.y=0; run(200);
  const named=TOWERS.map(([x,z,n,h])=>{ const r=AFTER.reg.find(r=>Math.hypot(r.x-x,r.z-z)<30); return n+' want '+h+' got '+(r?Math.round(r.h):'-'); }); log('named towers: '+named.join(' | '));
  const hotel=AFTER.reg.find(r=>Math.hypot(r.x-495,r.z-495)<30); if(!hotel||hotel.h<150) log('ERR hotel too small '+(hotel&&hotel.h));
  enterTower(1); wait(()=>INTERIOR.on, ()=>{ run(30); P.x=INTERIOR.ox; P.z=INTERIOR.oz; run(5);
    aftermathStart(); log('inside: trapped '+!!AFTER.trapped+' phase '+AFTER.phase);
    run(30*8); log('8 s later: ends '+ends.length+' falling '+AFTER.falling.length);
    goFloor(0); setTimeout(()=>{ leaveBuilding(); wait(()=>!INTERIOR.on, ()=>{ run(10);
      log('out: escape '+!!AFTER.escape+' panic '+!!AFTER.panic+' trapped.escaped '+!!(AFTER.trapped&&AFTER.trapped.escaped)+' ends '+ends.length+' P '+P.x.toFixed(0)+','+P.z.toFixed(0));
      if(!AFTER.escape) log('ERR escape not detected');
      P.z-=70; run(5); /* run away from the tower */
      let fell=0, maxFall=0; for(let k=0;k<30*20;k++){ frame(); maxFall=Math.max(maxFall,AFTER.falling.length); }
      const crashedAmb=(AMB.loops||[]).reduce((n,L)=>n+L.cars.filter(c=>c.crashed).length,0), crashedT=TRAFFIC.filter(V=>V.crashed).length, panicPeds=(AMB.peds||[]).filter(p=>p.panic>0).length;
      log('20 s outside: towers falling at once (max) '+maxFall+' collapsed '+AFTER.reg.filter(r=>r.down).length+' crashed cars amb '+crashedAmb+' district '+crashedT+' panicking peds '+panicPeds+' ends '+ends.length);
      if(ends.length) log('ERR died after escaping');
      if(!maxFall) log('ERR no towers falling around you');
      wait(()=>AFTER.phase==='hospital'&&INTERIOR.on, (n)=>{ log('second blast → hospital: phase '+AFTER.phase+' in ward '+INTERIOR.on+' fade '+$('fade').style.opacity+' panic '+!!AFTER.panic+' ends '+ends.length);
        if(AFTER.phase!=='hospital') log('ERR did not wake in hospital'); log('DONE'); });
    }); },1500);
  });
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
