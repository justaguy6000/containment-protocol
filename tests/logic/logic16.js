<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c); addEventListener('unhandledrejection',e=>console.log('ERR rejection '+(e.reason&&e.reason.stack||e.reason)));
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const f2=v=>(+v).toFixed(2); const run=(s)=>{ for(let i=0;i<s*30;i++){ if(G.ended||(G.pendingEnd&&G.pendingEnd.t<=0)) break; step(1/30);} };
  const load=()=>{ const t0=performance.now(); let n=0; while(districtTick() && n<5) n++; return f2((performance.now()-t0)/1000)+'s'; };
  run(2); L('inside: labCity', DIST.labCity, 'boxes', BOXES.length, 'traffic', TRAFFIC.length);
  P.x=0; P.z=30; L('step outside, load', load(), 'labCity', DIST.labCity, 'traffic', TRAFFIC.length, 'boxes', BOXES.length);
  P.x=600; P.z=0; L('stores load', load(), 'cur', DIST.cur, 'built', Object.keys(DIST.built).join(','), 'shops', SHOPLIST.length, 'traffic', TRAFFIC.length, 'boxes', BOXES.length, 'labCity', DIST.labCity);
  const sh=SHOPLIST.find(s=>!s.svc&&s.type==='convenience')||SHOPLIST[0]; P.x=sh.reg[0]; P.z=sh.reg[1]-1.5; run(1); L('shop', sh.name, sh.type, 'clerk', !!(sh.clerk&&sh.clerk.alive), 'npcs', sh.npcs.length);
  G.money=100; G.cur='none'; shopCounter(sh); L('counter dlg', $('dname').textContent, '|', [...document.querySelectorAll('#dopts button')].map(b=>b.textContent).slice(0,3).join(' / ')); dlg.opts[0][1](); L('bought, money', G.money); closeUI();
  sh.armed=false; G.cur='side'; shopCounter(sh); let t=0; while(G.robbing && t<8){ step(1/30); t+=1/30; } L('robbery: money', G.money, 'stars', WANTED.stars, 'robbed', sh.robbedAt>0);
  Object.assign(WANTED,{stars:0,hot:false,cold:false}); G.rogue=false; G.phase='shift'; for(const a of ACTORS) if((a.team==='police'||a.team==='guard')&&a.spawned&&!a.gone) removeActor(a); ARRIVALS.length=0;
  P.x=0; P.z=470; L('commerce load', load(), 'cur', DIST.cur, 'built', Object.keys(DIST.built).join(','), 'services', SHOPLIST.filter(s=>s.svc).map(s=>s.svc).join(','), 'station depot', DEPOTS.station.x, DEPOTS.station.z);
  const hosp=SHOPLIST.find(s=>s.svc==='hospital'); P.hp=40; G.money=5000; SERVICES.hospital(hosp); dlg.opts[0][1](); L('hospital: hp', P.hp, 'money', G.money);
  INV.add({t:'loot',name:'Smartphone',value:120,wt:.2}); SERVICES.pawn(SHOPLIST.find(s=>s.svc==='pawn')); const m0=G.money; dlg.opts[0][1](); L('pawn sold +', G.money-m0); closeUI();
  // police come from depots
  P.x=100; P.z=600; crime(2,'test'); const before=DEPOTS.station.cars+DEPOTS.lab.cars; startManhunt(); L('pursuers', PURSUERS.length, 'from depots', PURSUERS.map(V=>V.depot+'@'+Math.round(Math.hypot(V.x-DEPOTS[V.depot].x,V.z-DEPOTS[V.depot].z))+'m').join(' '), 'cars used', before-(DEPOTS.station.cars+DEPOTS.lab.cars));
  // non-lethal at 2 stars: taser then arrest
  const cop=spawnPolice(P.x+5,P.z,1,false)[0]; cop.role='hunt'; G.graceT=0; G.surrendered=false; cop.nlT=0; aiShoot(cop,P); L('tased? stunT', f2(P.stunT||0));
  P.stunT=3; cop.x=P.x+1.5; cop.z=P.z; policeArrestTick(); L('arrest', !!G.arrest, G.arrest&&G.arrest.by);
  G.arrest=null; G.surrendered=false; Object.assign(WANTED,{stars:0,hot:false}); G.rogue=false;
  // car theft
  const pv=VEH.find(V=>V.parked&&!V.gone); if(pv){ P.x=pv.x+2; P.z=pv.z; P.stunT=0; G.picking={V:pv,t:0}; let k=0; while(G.picking&&k<200){ step(1/30); k++; } L('stole car', PCAR===pv, 'inCar', !!P.inCar, 'stars', WANTED.stars); } else L('no stealable car here');
  P.inCar=null; P.x=600; P.z=600; L('downtown load', load(), 'cur', DIST.cur, 'built', Object.keys(DIST.built).join(','), 'boxes', BOXES.length, 'traffic', TRAFFIC.length, 'peds', ACTORS.filter(a=>a.role==='ped'&&!a.gone).length);
  P.x=0; P.z=30; L('back to lab', load(), 'labCity', DIST.labCity, 'built', Object.keys(DIST.built).join(','));
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
