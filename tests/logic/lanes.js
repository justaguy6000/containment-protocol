<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), run=n=>{for(let i=0;i<n;i++){ worldTick(1/30); step(1/30);} };
  const bad=[]; for(const [px,pz] of [[0,0],[-200,-200],[200,-200],[-200,200],[200,200]]){ P.x=px; P.z=pz; for(let i=0;i<300 && wantedUnits(px,pz).length;i++) worldTick(.3); run(5);
    for(const c of ROADS) for(const o of [2.1,5.7,-2.1,-5.7]) for(let t=-322;t<=322;t+=3){ for(const [x,z,k] of [[t,c+o,'x'],[c+o,t,'z']]){ if(Math.abs(x-px)>200||Math.abs(z-pz)>200) continue; if(pointSolid(x,1,z)) bad.push(k+' road '+c+' lane '+o+' at '+x.toFixed(0)+','+z.toFixed(0)); } } }
  const u=[...new Set(bad)]; log('blocked lane points '+u.length+': '+u.slice(0,40).join(' | '));
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
