<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,7).join(' | ').replace(/file:\S*\/js\//g,''));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const T0=performance.now(); const log=m=>console.log('T '+((performance.now()-T0)/1000).toFixed(1)+' '+m);
  window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),30);
  P.x=600; P.z=-5; loop();
  const steps=[]; const at=(t,f)=>steps.push([t,f]);
  const OFF=/LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title/;
  at(3,()=>{ SKY.h=22; skyTick(.01); log('night: sun '+SUN.intensity.toFixed(2)+' hemi '+HEMI.intensity.toFixed(2)+' clock '+($('clock')&&$('clock').textContent)); SKY.tr=1;SKY.tc=1;SKY.rain=1;SKY.cloud=1; skyTick(.1); log('rain vis '+SKY.rainObj.visible+' road rough '+MAT.road.roughness.toFixed(2)); SKY.h=12; SKY.rain=0;SKY.tr=0;SKY.cloud=0;SKY.tc=0; skyTick(.1); log('noon sun '+SUN.intensity.toFixed(2));
    const e=INTERACTS.find(i=>i.dyn&&/Open the door — /.test(i.dyn())&&!OFF.test(i.dyn())); window.__e=e; log('entrance '+e.dyn()); P.x=e.x;P.z=e.z; e.act(); });
  at(4.5,()=>{ log('after open: '+__e.dyn()); const E=BLDG.open[0]; const [ex,ez]=E.W(0,.15); P.x=ex+Math.sin(E.ry)*.6; P.z=ez+Math.cos(E.ry)*.6; P.yaw=Math.atan2(Math.sin(E.ry),Math.cos(E.ry)); KEYS.KeyW=true; P.moving=true; });
  at(5.5,()=>{ KEYS.KeyW=false; });
  at(9,()=>{ log('inside '+INTERIOR.on+' kind '+(INTERIOR.tower&&INTERIOR.tower.kind)+' streetdoor '+!!STREETDOOR+' lifts '+ELEVS.length+' stairs '+STAIRS.length+' nav '+(INAV&&INAV.nx+'x'+INAV.nz)+' pois '+(INAV&&INAV.pois.length));
    const p=interiorPath(INTERIOR.ox-5,INTERIOR.oz,INTERIOR.ox+5,INTERIOR.oz+3); log('path pts '+(p&&p.length));
    const E=ELEVS[0]; if(E){ liftCall(E); } });
  at(12,()=>{ const E=ELEVS[0]; log('lift open '+(E&&E.open.toFixed(2))); if(E){ P.x=E.cab[0];P.z=E.cab[1]; floorMenu(false); dlgPick(1); } else { goFloor.stairs=true; goFloor(2);} });
  at(17,()=>{ log('floor '+INTERIOR.floor+' in cab '+(ELEVS[0]&&Math.hypot(P.x-ELEVS[0].cab[0],P.z-ELEVS[0].cab[1]).toFixed(2))+' lift open '+(ELEVS[0]&&ELEVS[0].open.toFixed(2))+' cams '+ICAMS.length+' routines '+ACTORS.filter(a=>!a.gone&&a.routine).length);
    window.__pos=ACTORS.filter(a=>!a.gone&&a.routine).map(a=>[a,a.x,a.z]); });
  at(32,()=>{ const moved=__pos.filter(([a,x,z])=>!a.gone&&Math.hypot(a.x-x,a.z-z)>1).length; log('npcs that walked: '+moved+'/'+__pos.length+' commuters '+ACTORS.filter(a=>!a.gone&&a.routine&&a.routine.commuter).length);
    const d=DOORS.find(d=>d.room&&d.locked); window.__d=d; const side=Math.sign(d.z-INTERIOR.oz); P.x=d.x; P.z=d.z-side*1; startKick(d); });
  at(37,()=>{ log('kick done '+!__d.locked+' stars '+WANTED.stars+' resp '+!!G.bldgResp);
    const a=ACTORS.find(a=>!a.gone&&a.alive&&a.team==='civ'&&a.x>3000); if(a){ P.x=a.x+.8;P.z=a.z; if(!G.prim){ G.prim='akm'; refill('akm'); } takeHostage(a); log('hostage '+(G.hostage===a)+' stars '+WANTED.stars); hostageTick(.1); log('hostage pos d '+Math.hypot(a.x-P.x,a.z-P.z).toFixed(2)); releaseHostage(true); } });
  at(40,()=>{ const a=ACTORS.find(a=>!a.gone&&a.team==='civ'&&a.x>3000); if(a){ a.hp=1; damageActor(a,5,'npc'); P.x=a.x+.6;P.z=a.z; searchBody(a); log('searching '+!!G.searching); } onDischarge(); log('fleeing '+ACTORS.filter(a=>!a.gone&&a.fleeing).length); });
  at(44,()=>{ log('looted '+ACTORS.filter(a=>a.looted).length+' money '+G.money+' fled/despawned check '+ACTORS.filter(a=>!a.gone&&a.x>3000).length);
    G.bldgResp && (G.bldgResp.at=G.time); });
  at(46,()=>{ log('police inside '+ACTORS.filter(a=>!a.gone&&a.team==='police'&&a.x>3000).length); goFloor.stairs=true; goFloor(0); });
  at(50,()=>{ log('lobby '+INTERIOR.floor+' at stairs '+(STAIRS[0]&&Math.hypot(P.x-STAIRS[0].x,P.z-STAIRS[0].z).toFixed(2))); const S=STREETDOOR; openDoor(S.d,P.x,P.z,9); P.x=S.x+S.nx*.4; P.z=S.z+S.nz*.4; P.yaw=Math.atan2(S.nx,S.nz); KEYS.KeyW=true; P.moving=true; });
  at(52,()=>{ KEYS.KeyW=false; });
  at(55,()=>{ log('outside '+!INTERIOR.on+' phase '+G.phase+' pursuers '+PURSUERS.length+' arrivals '+ARRIVALS.length); log('DONE'); });
  let i=0; const tk=setInterval(()=>{ const t=(performance.now()-T0)/1000; while(i<steps.length&&t>=steps[i][0]){ try{steps[i][1]();}catch(e){log('ERRS '+e.stack.slice(0,400));} i++; } if(i>=steps.length) clearInterval(tk); },100);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
