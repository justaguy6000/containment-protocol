<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  run(60); log('highway built '+HWY.built+' cars '+(HWY.cars||[]).length+' airport '+AIRPORT.built);
  const hc=(HWY.cars||[])[0]; if(hc) log('deck car at '+hc.x.toFixed(0)+','+hc.z.toFixed(0)+' y '+(hc.y||0).toFixed(2)+' v '+hc.v.toFixed(1));
  // highway traffic uses the ramps: follow every car for 60 s (sim range moved with it)
  { const cs=(HWY.cars||[]).slice(), lo=cs.map(()=>99), hi=cs.map(()=>-1), exitB=cs.map(()=>false); for(let i=0;i<30*60;i++){ const k=Math.floor(i/90)%cs.length; P.x=cs[k].x+30; P.z=cs[k].z; frame(); cs.forEach((v,j)=>{ lo[j]=Math.min(lo[j],v.y||0); hi[j]=Math.max(hi[j],v.y||0); if(v.x>1019&&(v.y||0)<4) exitB[j]=true; }); }
    log('highway cars: y ranges '+cs.map((v,j)=>lo[j].toFixed(0)+'-'+hi[j].toFixed(0)).join(' ')+' took exit 4 '+exitB.filter(Boolean).length+' at '+cs.map(v=>v.x.toFixed(0)+','+v.z.toFixed(0)+'/'+(v.y||0).toFixed(1)).join(' '));
    if(!cs.some((v,j)=>lo[j]<.5&&hi[j]>8.5)) log('ERR no highway car went both down and up a ramp');
    if(!exitB.some(Boolean)) log('ERR no car took the exit');
    if(cs.some(v=>{ const f=floorY(v.x,v.z,v.y||0); return Math.abs(f-(v.y||0))>.6; })) log('ERR a highway car is floating or sunk'); }
  P.x=1010; P.z=-440;
  // drive up the south ramp
  P.inCar=PCAR; PCAR.x=1010; PCAR.z=-440; PCAR.h=0; PCAR.y=0; PCAR.v=18; placeVehicle(PCAR); KEYS.KeyW=true; let maxY=0;
  for(let i=0;i<30*9;i++){ frame(); maxY=Math.max(maxY,PCAR.y||0); }
  KEYS.KeyW=false; log('player car after 9 s: at '+PCAR.x.toFixed(0)+','+PCAR.z.toFixed(0)+' y '+(PCAR.y||0).toFixed(2)+' max y '+maxY.toFixed(2)+' pitch '+(PCAR.pitch||0).toFixed(3));
  if(!(maxY>8.5)) log('ERR did not climb onto the deck');
  { const R=VIDEO.sim*CHUNK, near=(HWY.cars||[]).filter(v=>Math.max(Math.abs(v.x-PCAR.x),Math.abs(v.z-PCAR.z))<R), mv=near.filter(v=>v.v>3).length; log('deck cars within sim range '+near.length+', moving '+mv); if(near.length&&!mv) log('ERR highway traffic stuck'); }
  // under the deck at the airport road: stay on the ground
  PCAR.x=990; PCAR.z=450; PCAR.y=0; PCAR.h=Math.PI/2; PCAR.v=12; KEYS.KeyW=true; for(let i=0;i<30*3;i++) frame(); KEYS.KeyW=false; log('under the deck: at '+PCAR.x.toFixed(0)+','+PCAR.z.toFixed(0)+' y '+(PCAR.y||0).toFixed(2));
  if((PCAR.y||0)>1) log('ERR jumped onto the deck from below');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
