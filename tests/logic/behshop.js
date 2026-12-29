<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=675; P.z=70; for(let i=0;i<300 && wantedUnits(675,70).length;i++) worldTick(.3); run(30); shopTick.t=0; shopTick(1); run(30);
  const s=BEH.shops[0]; log('shelves '+s.shelves.length+' coolers '+s.coolers.length+' pick interacts '+INTERACTS.filter(i=>i.dyn&&/Take/.test(i.dyn())).length);
  behPick('snacks'); behPick('fridge'); behPick('freezer'); log('basket '+BEH.basket.map(i=>i.n+' $'+i.price).join(', '));
  const m0=G.money, inv0=INV.slots.filter(Boolean).length; P.x=s.lanes[0][0]-1; P.z=s.lanes[0][1]+1;
  behCheckout(s, s.lanes[0]); run(30*5);
  log('paid '+(m0-G.money)+' basket now '+BEH.basket.length+' inventory items '+inv0+' -> '+INV.slots.filter(Boolean).length+' : '+INV.slots.filter(x=>x&&x.t==='food').map(x=>FOOD[x.id].name).join(', '));
  if(m0-G.money<=0) log('ERR did not pay');
  behPick('candy'); P.x=675; P.z=s.z0-2; run(10); log('walked out: basket '+BEH.basket.length+' stars '+WANTED.stars);
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
