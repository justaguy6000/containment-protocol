<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const f2=v=>(+v).toFixed(2);
  const who={}; const _cs=canSee; canSee=function(a,t){ const r=_cs(a,t); if(r&&t===P){ if(!window.__n) window.__n=0; if(window.__n++<6) console.log('T first sighting t='+G.time.toFixed(1)+' '+a.name+' role '+a.role+' at '+a.x.toFixed(0)+','+a.z.toFixed(0)+' dist '+Math.hypot(a.x-P.x,a.z-P.z).toFixed(0)+' spawned '+!!a.spawned+' lastPos '+JSON.stringify((WANTED.lastPos||[]).map(v=>+v.toFixed(0)))+' phase '+G.phase+' pursuers '+PURSUERS.map(V=>V.x.toFixed(0)+','+V.z.toFixed(0)).join(' ')); const k=(a.name||'?')+'|'+a.role+'|y'+Math.round(a.y||0); who[k]=(who[k]||0)+1; } return r; };
  P.x=5; P.z=17.4; friendlyHit(NPC.nair, 999); L('stars', WANTED.stars);
  // run upstairs to the far end of the training room and stay there
  const hide=()=>{ P.x=-140; P.z=-182; P.y=0; }; // behind a city block 200 m away hide();
  let t=0, seen=0, lastSeenAt=-1, firstAt=null; const _hs=huntersSee; huntersSee=function(){ const r=_hs(); if(r&&firstAt===null){ firstAt=G.time; console.log('T huntersSee first true t='+G.time.toFixed(1)+' heli '+(HELI?Math.hypot(HELI.x-P.x,HELI.z-P.z).toFixed(0):'none')+' pursuers '+PURSUERS.map(V=>Math.hypot(V.x-P.x,V.z-P.z).toFixed(0)).join(',')); } return r; }; while(t<260 && WANTED.hot && !G.pendingEnd){ step(1/30); t+=1/30; if(WANTED.seen && WANTED.lastSeen>lastSeenAt+.4){ seen++; lastSeenAt=WANTED.lastSeen; } hide(); }
  L('hot', WANTED.hot, 'cold', WANTED.cold, 'after', f2(t), 's; times spotted', seen, 'last spotted at', f2(lastSeenAt), 'phase', G.phase, 'hunters left', ACTORS.filter(a=>a.alive&&!a.gone&&a.role==='hunt').length);
  L('spotters', JSON.stringify(who).slice(0,600));
  run=(s)=>{for(let i=0;i<s*30;i++) step(1/30);}; run(20); L('20 s later: leaving/removed spawned', ACTORS.filter(a=>a.spawned&&!a.gone).length);
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
