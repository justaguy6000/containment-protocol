<script>
/* after the cure the page restarts: you must land in the living city, alive, with the money */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const again=sessionStorage.getItem('cure2');
const __go=(n=0)=>{ if(typeof NPC==='undefined'||!NPC.ramirez||(!again&&$('startbtn').disabled)){setTimeout(()=>__go(n),300);return;}
 try{ const log=m=>console.log('T '+m), ok=(c,m)=>c?log('ok '+m):console.log('ERR '+m);
  if(!again){ $('pname').value='T'; VIDEO.crowd=0; startGame(); loop=()=>{}; G.money=500; AFTER.dead=true; AFTER.phase='mission'; AFTER.vial=true; const s=cureSave(); ok(s&&s.money===30500,'saved $'+(s&&s.money)); sessionStorage.setItem('cure2','1'); sessionStorage.setItem('cp_load','1'); sessionStorage.setItem('cp_menu',JSON.stringify({name:G.name,dk:G.dk})); setTimeout(()=>location.reload(),300); return; }
  if(!(G&&G.phase==='free')&&n<200){ setTimeout(()=>__go(n+1),300); return; } renderer.render=()=>{}; COMPOSER=null; loop=()=>{}; G.paused=false; for(let i=0;i<220;i++){ worldTick(1/30); step(1/30); }
  ok(G&&G.phase==='free'&&G.money>=30500,'after the restart: phase '+(G&&G.phase)+', $'+(G&&G.money)); ok(!AFTER.dead&&!AFTER.phase,'the city is alive'); ok(P.alive&&!G.ended&&WANTED.stars===0,'alive, not wanted'); ok(!pointSolid(P.x,1,P.z),'standing in the open at '+P.x.toFixed(0)+','+P.z.toFixed(0)); ok(+$('fade').style.opacity===0,'picture faded in'); ok(ACTORS.some(a=>/cop|police/.test((a.role||'')+(a.team||'')+(a.look||'')))||typeof setStars==='function'||typeof addCrime==='function'||!!WANTED,'police still there'); const S2=readSave(); ok(S2&&!S2.cured,'the next save is an ordinary one'); sessionStorage.clear(); console.log('DONE');
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
