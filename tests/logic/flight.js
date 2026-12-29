<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; CHEAT.god=true; CHEAT.nowanted=true;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=1150; P.z=380; run(30); for(let i=0;i<60&&!AIRPORT.built;i++) run(5);
  log('airport '+AIRPORT.built+' planes '+FLY.planes.map(F=>F.kind+' len '+F.len.toFixed(1)+' span '+F.span.toFixed(1)+' h '+F.h.toFixed(1)).join(' | '));
  const F=FLY.planes.find(F=>F.kind==='cessna'); if(!F){ log('ERR no flyable cessna'); log('DONE'); return; }
  P.x=F.pos.x; P.z=F.pos.z; flyEnter(F); log('flying '+FLY.on);
  // line up on the runway (x 1440, z 230 → 730), nose north (+z)
  F.pos.set(1440,0,250); F.q.set(0,0,0,1); F.vel.set(0,0,0);
  const st=()=>{ const kt=F.vel.length()*1.944, alt=F.pos.y-floorY(F.pos.x,F.pos.z,F.pos.y+.5); return kt.toFixed(0)+'kt alt '+alt.toFixed(1)+'m at '+F.pos.x.toFixed(0)+','+F.pos.z.toFixed(0)+(F.ground?' ground':'')+(F.stall?' STALL':'')+' thr '+F.thr.toFixed(2); };
  KEYS.KeyW=true; let off=null;
  for(let t=0;t<40;t++){ for(let i=0;i<30;i++){ const kt=F.vel.length()*1.944; FLY.my = kt>52 && F.pos.y<60 ? -150 : (F.pos.y>60 ? 30 : 0); frame(); if(!F.ground&&off==null) off=F.pos.z-250; if(F.wreck) break; } if(t%4===3) log('t '+(t+1)+'s '+st()); if(F.wreck) break; }
  log('took off after '+(off==null?'never':off.toFixed(0)+' m of runway'));
  if(off==null) log('ERR never took off'); if(F.wreck) log('ERR crashed during the climb');
  const alt0=F.pos.y; if(!F.wreck && alt0<20) log('ERR did not climb');
  // a banked turn: roll right, then level
  if(!F.wreck){ const h0=Math.atan2(new THREE.Vector3(0,0,1).applyQuaternion(F.q).x,new THREE.Vector3(0,0,1).applyQuaternion(F.q).z); let maxBank=0; for(let i=0;i<30*8;i++){ FLY.mx = i<20?90:0; FLY.my = i>20?-25:0; frame(); const u=new THREE.Vector3(0,1,0).applyQuaternion(F.q); maxBank=Math.max(maxBank,Math.acos(Math.min(1,u.y))*57.3); if(F.wreck) break; } log('max bank '+maxBank.toFixed(0)+'°');
    const f=new THREE.Vector3(0,0,1).applyQuaternion(F.q); log('after the turn: heading change '+((Math.atan2(f.x,f.z)-h0)*57.3).toFixed(0)+'° '+st()); }
  // stall: throttle off, pull back hard
  if(!F.wreck){ KEYS.KeyW=false; F.thr=0; let saw=false; for(let i=0;i<30*12;i++){ FLY.my=-120; frame(); if(F.stall) saw=true; if(F.wreck) break; } log('stall test: stalled '+saw+' '+st()); if(!saw) log('ERR never stalled'); }
  // dive into the ground
  if(!F.wreck){ F.thr=1; for(let i=0;i<30*40&&!F.wreck;i++){ FLY.my=120; frame(); } }
  log('crash: wreck '+F.wreck+' flying '+FLY.on+' wrecks burning '+FLY.wrecks.length+' player hp '+Math.round(P.hp)+' at '+P.x.toFixed(0)+','+P.z.toFixed(0));
  if(!F.wreck) log('ERR did not crash'); if(!FLY.wrecks.length) log('ERR no fire');
  run(60); log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
