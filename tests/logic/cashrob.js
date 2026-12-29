<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=675; P.z=70; for(let i=0;i<300 && wantedUnits(675,70).length;i++) worldTick(.3); run(30); shopTick.t=0; shopTick(1); run(30);
  const E=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',bubbles:true}));
  JOB.robChance=0; JOB.rudeChance=1; startCashier(); const C=JOB.cur, [lx,lz]=C.lane; P.x=lx-.9; P.z=lz+.6; run(10);
  log('stage '+C.stage+' shotgun under counter '+!!C.gunM);
  for(let i=0;i<30*20 && !(C.cust&&C.cust.arrived);i++) frame();
  const Q=C.cust; log('rude customer arrived '+!!(Q&&Q.arrived&&Q.rude));
  for(let i=0;i<Q.items.length;i++){ E(); run(3); } run(30);
  const tot=Q.items.reduce((t,i)=>t+i.p,0), oi=(dlg.opts||[]).findIndex(o=>o[0].includes(money(tot)));
  log('total '+tot+' option '+oi); dlgPick(oi); run(40); log('rude dlg: '+(dlg.opts||[]).map(o=>o[0]).join(' | ')); dlgPick(1); run(30);
  log('served '+C.served+' wage '+C.wage);
  /* robbery 1: grab the shotgun, stop him */
  JOB.rudeChance=0; JOB.robChance=1; JOB.lastRob=null; C.robCheckT=0; const m0=G.money; frame();
  log('robbery started '+!!C.rob); for(let i=0;i<30*15 && C.rob && C.rob.st==='enter';i++) frame(); run(30);
  log('robber stage '+(C.rob&&C.rob.st)+' dlg '+(dlg.opts||[]).map(o=>o[0]).join(' | ')); dlgPick(1); run(5);
  log('holding '+G.prim+' cur '+G.cur+' stars '+WANTED.stars);
  damageActor(C.rob.a,9999,'player'); run(30*5);
  log('after stop: money +'+(G.money-m0)+' rob '+!!C.rob+' gun back '+G.prim+' stars '+WANTED.stars);
  if(G.money-m0!==300) log('ERR manager did not pay 300');
  /* cooldown: no robbery within 4 minutes */
  C.robCheckT=0; frame(); log('second robbery right away (should be false) '+!!C.rob); if(C.rob) log('ERR cooldown ignored');
  /* robbery 2: hand it over, he escapes */
  JOB.lastRob=-1e9; C.robCheckT=0; G.money=5000; frame(); for(let i=0;i<30*15 && C.rob && C.rob.st==='enter';i++) frame(); run(30);
  const cash=C.rob.cash; dlgPick(0); for(let i=0;i<30*20 && C.rob;i++) frame();
  log('escaped: stolen '+cash+' money 5000 -> '+G.money); if(G.money!==5000-cash) log('ERR loss does not match');
  log('job still on '+!!JOB.cur+' stars '+WANTED.stars);
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
