<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const T0=performance.now(); const log=m=>console.log('T '+((performance.now()-T0)/1000).toFixed(1)+' '+m);
  window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),30);
  P.x=600; P.z=-5; loop();
  const OFF=/LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title/;
  let ents=[], k=0, bad=0, seen=0;
  const staff=()=>ACTORS.filter(a=>!a.gone&&/Building super|Doorman|Concierge|Front desk/.test(a.name||''));
  const next=()=>{ if(k>=Math.min(6,ents.length)){ log('lobbies '+seen+' missing staff '+bad); log(bad?'FAIL super missing':!seen?'FAIL no lobby checked':'PASS staff present'); log('DONE'); return; }
    const e=ents[k++]; P.x=e.x; P.z=e.z; e.act();
    setTimeout(()=>{ if(!INTERIOR.on){ const E=BLDG.open&&BLDG.open[BLDG.open.length-1]; if(E) enterBuilding(E.T,true); } },700);
    setTimeout(()=>{ const T=INTERIOR.tower; const S=staff(); const it=INTERACTS.filter(i=>i.dyn&&/Talk to the (super|doorman|concierge)/.test(i.dyn()));
      seen++; const ok=S.length>0&&S.every(a=>a.m&&a.m.g?a.m.g.visible!==false:true);
      log((T&&T.name)+' h='+(T&&T.h)+' floors='+(T&&T.floors)+' staff='+S.map(a=>a.name+' @'+a.x.toFixed(1)+','+a.z.toFixed(1)+' home '+(a.home?a.home[0].toFixed(1)+','+a.home[1].toFixed(1):'-')+' y '+(a.y||0).toFixed(1)+' vis '+(a.g?a.g.visible:(a.m&&a.m.g&&a.m.g.visible))+' inScene '+!!((a.g||(a.m&&a.m.g))||{}).parent).join(' | ')+' talkInteracts='+it.length+(it[0]?' at '+it[0].x.toFixed(1)+','+it[0].z.toFixed(1):''));
      if(it.length&&!S.length) bad++; else if(it.length&&S.some(a=>Math.hypot(a.x-it[0].x,a.z-it[0].z)>1)) { bad++; log('  staff far from desk'); }
      exitInteriorNow(); setTimeout(next,800); },5200); };
  const find=(n=0)=>{ ents=INTERACTS.filter(i=>i.dyn&&/^Open the door — /.test(i.dyn())&&!OFF.test(i.dyn())); if(!ents.length&&n<20){ setTimeout(()=>find(n+1),2000); return; } log('apt entrances '+ents.length); next(); }; /* on a real GPU the street can take a while to load */
  setTimeout(find,4000);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
