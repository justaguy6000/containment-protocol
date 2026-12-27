<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c); addEventListener('unhandledrejection',e=>console.log('ERR rejection '+(e.reason&&e.reason.stack||e.reason)));
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  const f2=v=>(+v).toFixed(2); const run=(s)=>{ for(let i=0;i<s*30;i++){ if(G.ended||(G.pendingEnd&&G.pendingEnd.t<=0)) break; step(1/30);} };
  openCheats(); L('cheat panel open', G.ui, !!$('cheats') && !$('cheats').hidden);
  cheatCmd('god'); cheatCmd('ammo'); cheatCmd('oneshot'); cheatCmd('money'); cheatCmd('speed:4'); cheatCmd('tp:3'); L('god', CHEAT.god, 'money', G.money, 'speed', CHEAT.speed, 'pos', f2(P.x), f2(P.z), 'ui', G.ui);
  const hp0=P.hp; damagePlayer(50,{}); L('god mode hp', P.hp===hp0);
  cheatCmd('raid'); run(2); L('raid now phase', G.phase);
  cheatCmd('stars:3'); L('stars', WANTED.stars, WANTED.hot); cheatCmd('stars:0'); L('cleared', WANTED.stars, WANTED.hot);
  // robbers fight: shoot one with one-shot
  run(30); L('after 30s phase', G.phase, 'robbers alive', ACTORS.filter(a=>a.team==='robber'&&a.alive&&!a.gone).length, 'player alive', P.alive);
  closeUI(); L('closed', G.ui);
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
