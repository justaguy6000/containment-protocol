<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const run=(s)=>{ for(let i=0;i<s*30;i++) step(1/30); };
  // pursuers from the lab
  doDistrictLoad('lab'); P.x=100; P.z=45; DIST.cur='lab'; WANTED.hot=true; WANTED.lastPos=[100,45]; G.phase='manhunt'; const p0=PURSUERS.length;
  spawnPursuers([['police',0],['interceptor',1]]); L('pursuers right away', PURSUERS.length-p0, 'timers', TIMERS.length, TIMERS.map(t=>(t.t-G.time).toFixed(1)).join(','), 'lab cars', DEPOTS.lab.cars); const _push=PURSUERS.push.bind(PURSUERS); PURSUERS.push=(...a)=>{L('PUSH at', G.time.toFixed(1)); return _push(...a);}; const _sp=PURSUERS.splice.bind(PURSUERS); PURSUERS.splice=(...a)=>{L('SPLICE at', G.time.toFixed(1), new Error().stack.split('\n')[2]); return _sp(...a);};  for(let i=0;i<33;i++){ run(1);} L('phase',G.phase,'hot',WANTED.hot); L('pursuers after 33 s', PURSUERS.length-p0, PURSUERS.slice(p0).map(V=>V.x.toFixed(0)+','+V.z.toFixed(0)).join(' '));
  // carjack traffic
  const t=VEH.find(V=>V.traffic&&!V.gone); t.cur=0; t.g.visible=true; P.x=t.x+1.5; P.z=t.z; const v=carNear(); L('traffic near', v===t, v&&carLabel(v));
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
