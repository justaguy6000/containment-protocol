<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c); addEventListener('unhandledrejection',e=>console.log('ERR rejection '+(e.reason&&e.reason.stack||e.reason)));
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  const f2=v=>(+v).toFixed(2); const run=(s)=>{ for(let i=0;i<s*30;i++){ if(G.ended||(G.pendingEnd&&G.pendingEnd.t<=0)) break; step(1/30);} };
  // 1) free roam: walk out the front and loiter in the lot for 60 s
  P.x=0; P.z=30; run(60); L('outside 60s: phase', G.phase, 'ended', !!G.pendingEnd, 'objective', $('obj')? $('obj').textContent.slice(0,60):'');
  // 2) the raid arrives on the clock with no warning
  for(let i=0;i<250*30 && G.phase!=='suv' && !G.ended;i++) step(1/30); L('t', f2(G.time), 'phase', G.phase, 'suvSent', !!G.suvSent);
  // 3) stand in the lobby: no instant execution — they open fire / breach instead
  P.x=0; P.z=20; const hp0=P.hp; let t=0; while(t<40 && G.phase==='suv' && !G.pendingEnd){ step(1/30); t+=1/30; } L('after approach phase', G.phase, 'player alive', P.alive, 'hp', f2(P.hp));
  console.log('DONE1');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
