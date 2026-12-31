<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  log('raid at '+G.raidAt+' s');
  // death -> hospital
  run(20); G.money=10000; P.hp=0; killPlayer('test'); for(let i=0;i<30*5;i++) frame();
  log('after death: alive '+P.alive+' ended '+G.ended+' at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' money '+G.money+' hp '+P.hp);
  if(!P.alive||G.ended) log('ERR no respawn after death');
  // arrest -> jail scene -> released
  G.money=10000; INV.slots[0]={t:'food',id:'soda'}; WANTED.stars=2; WANTED.hot=true; G.rogue=true; endGame('lose',{mode:'arrested',reason:'test'}); for(let i=0;i<30*3;i++) frame();
  log('jail scene on '+JAIL.on); for(let i=0;i<30*3;i++){ sceneClock(1/30); jailTick(1/30); } log('jail scene visible: fade '+$('fade').style.opacity); if(+$('fade').style.opacity) log('ERR jail scene is black'); for(let i=0;i<30*8;i++){ sceneClock(1/30); if(!jailTick(1/30)) frame(); } /* as loop() does: the simulation stands still during a scene */
  log('after jail: money '+G.money+' items '+INV.slots.filter(Boolean).length+' stars '+WANTED.stars+' ended '+G.ended+' at '+P.x.toFixed(0)+','+P.z.toFixed(0));
  if(G.money!==1000) log('ERR jail fine wrong'); if(G.ended) log('ERR game ended on arrest');
  later(3,()=>crime(2,'a report from before the arrest')); for(let i=0;i<30*20;i++) frame(); log('20 s after release: stars '+WANTED.stars+' hot '+WANTED.hot+' rogue '+!!G.rogue); if(WANTED.stars||WANTED.hot) log('ERR still wanted after jail');
  // delivery job at a fast-food place in the Market District
  P.x=650; P.z=0; for(let i=0;i<300 && wantedUnits(650,0).length;i++) worldTick(.3); run(30);
  startDelivery(); const C=JOB.cur; log('delivery: '+(C?C.label+' from '+C.shop.name+' to '+C.door.name+' pay '+C.pay:'none'));
  if(C){ P.x=C.shop.cx; P.z=C.shop.cz; shopTick.t=0; shopTick(1); run(10); shopCounter(C.shop); const b=[...document.querySelectorAll('#dopts button')].find(x=>x.textContent.includes(C.name)); if(b) b.click(); log('bag '+!!INV.slots.find(s=>s&&s.jobBag)+' stage '+C.stage);
    const m0=G.money; P.x=C.door.x; P.z=C.door.z; run(5); log('delivered: job '+(JOB.cur?'still open':'done')+' paid '+(G.money-m0)); if(JOB.cur) log('ERR delivery not completed'); }
  // garage
  G.money=50000; P.x=GARAGE.x; P.z=GARAGE.z-40; for(let i=0;i<300 && wantedUnits(P.x,P.z).length;i++) worldTick(.3); run(20); log('garage lot built '+!!GARAGE.sale);
  garageBuy(); const bb=[...document.querySelectorAll('#dopts button')][0]; if(bb) bb.click(); run(60); log('garage owned '+GARAGE.owned+' money '+G.money);
  const V=makeVehicle('sedan'); V.owned=true; V.x=GARAGE.bx; V.z=GARAGE.bz-27; placeVehicle(V); VEH.push(V); garagePark(V); log('parked '+!!GARAGE.car); GARAGE.car.upg={}; G.money=20000; for(const [k,,p] of UPGRADES){ GARAGE.car.upg[k]=true; G.money-=p; } garageTakeOut(); log('took out: upgrades '+Object.keys(PCAR.upg).join(',')); 
  // win scene
  G.phase='assault'; win('win1','test'); { const tick=()=>{ sceneClock(1/30); if(WINCUT.on) winCutTick(1/30); else frame(); }; for(let i=0;i<30*4;i++) tick(); log('win scene on '+WINCUT.on+' fade '+$('fade').style.opacity); if(WINCUT.on&&+$('fade').style.opacity) log('ERR win scene is black'); for(let i=0;i<30*22;i++) tick(); if(WINCUT.on) log('ERR win scene never ends'); if(+$('fade').style.opacity) log('ERR still black after the win'); }
  log('after win: phase '+G.phase+' ended '+G.ended+' clearBonus '+(G.clearBonus||0)+' money '+G.money);
  if(G.ended||G.phase!=='free') log('ERR win did not go to free roam');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
