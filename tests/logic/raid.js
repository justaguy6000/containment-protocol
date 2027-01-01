<script>
/* the raid is not won for you: stand aside and it must not end in a win; stop three gunmen and it can */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; VIDEO.crowd=0; const die=damagePlayer; damagePlayer=()=>{}; loop=()=>{};
  const log=m=>console.log('T '+m), ends=[]; endGame=(k,o)=>{ ends.push(k); }; const alive=()=>ACTORS.filter(a=>a.team==='robber'&&a.alive&&!a.gone&&!a.downed).length, run=(s,f)=>{ for(let i=0;i<s*15;i++){ G.paused=false; if(f&&f()) return; step(1/15); if(i%8===0) worldTick(.5); } };
  P.x=150;P.z=60;P.y=0; G.suvSent=true; startSUV(); run(70,()=>{P.x=150;P.z=60;return G.phase==='assault';}); log('phase '+G.phase+' gunmen '+alive());
  const won=()=>ends.some(k=>/^win/.test(k)); let low=99; run(330,()=>{P.x=150;P.z=60; low=Math.min(low,alive()); return ends.length||G.phase!=='assault';});
  log((won()?'ERR ':'ok ')+'did nothing for '+G.aT.toFixed(0)+' s: phase '+G.phase+' ends '+ends+' gunmen '+alive()+' (fewest '+low+') friendly deaths '+G.friendlyDeaths+' vault '+(G.vaultP||0).toFixed(2));
  ends.length=0; G.phase='assault'; G.carrier=null; G.waveI=99; const L=ACTORS.filter(a=>a.team==='robber'&&a.alive&&!a.gone); while(L.length<4) L.push(spawnRobber(0,30,'assault')); for(const a of L) damageActor(a,999,'player'); SUVS.length=0; updateAssault(.1); log((won()?'ok ':'ERR ')+'stopped '+G.kills+' of them: '+ends);
  log('DONE');
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
