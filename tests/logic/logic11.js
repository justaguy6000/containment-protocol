<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const f2=v=>(+v).toFixed(2); const run=(s)=>{ for(let i=0;i<s*30;i++){ if(G.ended||(G.pendingEnd&&G.pendingEnd.t<=0)) break; step(1/30);} };
  // wounds: statistics on fresh dummies
  const dummy=(look)=>spawnActor({look, name:'Dummy', team:'robber', role:'hold', x:200, z:200, hp:100});
  let k=0; for(let i=0;i<200;i++){ const d=dummy('civilian'); applyShot(d,'head','9×19mm','x'); if(!d.alive) k++; removeActor(d);} L('head unarmoured death %', k/2);
  k=0; for(let i=0;i<200;i++){ const d=dummy('robber'); applyShot(d,'head','9×19mm','x'); if(!d.alive) k++; removeActor(d);} L('head helmet death %', k/2);
  k=0; for(let i=0;i<200;i++){ const d=dummy('civilian'); applyShot(d,'chest','9×19mm','x'); if(!d.alive) k++; removeActor(d);} L('chest unarmoured death %', k/2);
  k=0; for(let i=0;i<200;i++){ const d=dummy('robber'); applyShot(d,'chest','9×19mm','x'); if(!d.alive) k++; removeActor(d);} L('chest vest death %', k/2);
  const d1=dummy('civilian'); for(let i=0;i<6;i++) applyShot(d1,'leg','9×19mm','x'); L('6 leg hits: alive', d1.alive, 'downed', !!d1.downed); removeActor(d1);
  const d2=dummy('civilian'); applyShot(d2,'arm','9×19mm','x'); applyShot(d2,'arm','9×19mm','x'); L('2 arm hits: alive', d2.alive, 'disarmed/accMul', !!d2.disarmed, f2(d2.accMul||1)); removeActor(d2);
  // vehicles block bullets
  const V=makeVehicle('sedan'); V.x=100; V.z=100; V.h=0; placeVehicle(V); VEH.push(V);
  L('ray through car t', f2(vehicleBlockT(100,1,90, 0,0,1, 30)), 'ray over car', vehicleBlockT(100,3,90,0,0,1,30)===Infinity, 'losVeh blocked', !losVeh(100,1,92,100,1,108));
  // crime → stars, hide 3 minutes → lose them
  P.x=5; P.z=17.4; const vic=NPC.nair; friendlyHit(vic, 999); L('after murder stars', WANTED.stars, 'hot', WANTED.hot, 'phase', G.phase, 'crime', WANTED.crime);
  P.x=-7.5; P.z=-12; P.y=0; // hide at the back of Storage
  let t=0; while(t<200 && WANTED.hot && !G.pendingEnd){ step(1/30); t+=1/30; if(WANTED.seen){ P.x=-7.5; P.z=-12; } }
  L('lost them after', f2(t), 's: hot', WANTED.hot, 'cold', WANTED.cold, 'phase', G.phase, 'seen at end', WANTED.seen);
  // walk into a guard: recognised
  const g=ACTORS.find(a=>a.alive&&!a.gone&&a.team==='guard'); if(g){ P.x=g.x+Math.sin(g.h)*3; P.z=g.z+Math.cos(g.h)*3; P.y=g.y||0; run(2); } L('recognised: hot', WANTED.hot);
  // save/load
  Object.assign(WANTED,{hot:false,cold:false,stars:0}); G.rogue=false; G.phase='shift'; for(const a of ACTORS) if(a.team==='robber') removeActor(a);
  G.money=1234; L('save ok', saveGame()); const S=readSave(); G.money=1; applySave(S); L('load money', G.money);
  // cutscene
  truckEnding(); let ct=0; while(CUT.on && ct<40){ updateCut(1/30); ct+=1/30; } L('cutscene ran', f2(CUT.t), 'boom', CUT.boom, 'parts', CUT.parts? CUT.parts.length:0);
  setTimeout(()=>{ L('ending', G.pendingEnd && G.pendingEnd.kind, G.pendingEnd && G.pendingEnd.o.mode); console.log('DONE2'); }, 2500);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
