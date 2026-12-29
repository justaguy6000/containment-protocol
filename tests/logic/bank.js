<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=90; P.z=545; run(240); const s=BANK.s; log('bank built '+!!s+' door '+!!BANK.door+' cash stacks '+BANK.cash.length+' gold '+BANK.gold.length);
  if(!s){ log('ERR no bank'); log('DONE'); return; }
  P.x=s.x0+20; P.z=s.z0+6; run(60); const staff=s.npcs||[]; log('staff '+staff.map(a=>(a.title||a.name)).join(', '));
  const teller=staff.find(a=>a.clerk&&a.alive); equip(G.side||'g17'); G.cur='side'; P.ads=1; G.aimAt=teller; P.x=teller.x; P.z=teller.z-3; const m0=G.money; robNow(); run(90);
  log('heist '+BANK.heist+' money '+m0+' -> '+G.money); run(30*22); log('after alarm: stars '+WANTED.stars);
  const mgr=staff.find(a=>a.bankManager); P.x=mgr.x; P.z=mgr.z-2.5; G.aimAt=mgr; P.ads=1; const rt=robTarget(); log('manager target '+JSON.stringify(rt&&{m:rt.manager})+' alive '+mgr.alive+' team '+mgr.team+' d '+Math.hypot(mgr.x-P.x,mgr.z-P.z).toFixed(1)+' ui '+G.ui+' hostage '+!!G.hostage+' arrest '+!!G.arrest+' curW '+!!curW()); robNow(); run(60); log('keycard '+hasVaultCard());
  P.x=BANK.door.x; P.z=BANK.door.z; bankDoorUse(); run(30*5); log('vault open '+BANK.open.toFixed(2)+' stars '+WANTED.stars+' collider off '+BANK.door.col.off);
  const m1=G.money; for(const it of BANK.cash) bankTake(it); bankTake(BANK.gold[0]); log('cash grabbed: +'+(G.money-m1)+' gold in bag '+INV.slots.some(x=>x&&x.name==='Gold bars'));
  if(!(BANK.open>.9)||!(G.money>m1)) log('ERR heist incomplete');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
