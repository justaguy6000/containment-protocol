<script>
/* bringing the vial back: the lab, the news, and a save that puts you in the living city with $30,000 more */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ const real=renderer.render.bind(renderer); renderer.render=()=>{}; COMPOSER=null; $('pname').value='T'; VIDEO.crowd=0; startGame(); loop=()=>{}; G.paused=false; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), ok=(c,m)=>c?log('ok '+m):console.log('ERR '+m), run=n=>{ for(let i=0;i<n;i++){ worldTick(1/30); step(1/30); } };
  const wait=(c,f,n=0)=>{ if(c()||n>300) return f(); run(2); setTimeout(()=>wait(c,f,n+1),40); };
  AFTER.phase='blast'; aftermathWake();
  wait(()=>AFTER.phase==='hospital'&&INTERIOR.on,()=>{ closeUI(); AFTER.briefed=true; leaveBuilding(); wait(()=>!INTERIOR.on,()=>{ try{ main(); }catch(e){ console.log('ERR '+e.stack.replace(/\n/g,' | ')); } }); });
  const main=()=>{ AFTER.spawnT=1e9; giveKit('akm','g17',6,{}); G.money=1234; AFTER.vial=true; P.x=AFTER_CP.x-5; P.z=AFTER_CP.z; P.y=0; let n=0; while(!CURE.on&&n++<200) run(1); ok(CURE.on,'the scene starts inside the gate');
   speechBusy=()=>false; const heard=[], shots=new Set(); const _s=say; say=(w,t)=>{ if(CURE.mine) heard.push(w+': '+t); }; let drawn=0; renderer.render=(S,c)=>{ drawn++; if(S!==CURE.lab.S&&S!==CURE.news.S) ok(false,'wrong picture'); }; n=0; while(!CURE.done&&n++<4000){ sceneClock(1/30); if(!jailTick(1/30)) { ok(false,'the scene lets go too early'); break; } shots.add(CURE.shot); }
   log('ran '+(n/30).toFixed(0)+' s, drew '+drawn+', shots '+[...shots].join(',')); for(const h of heard) log('  '+h); ok(heard.length===8&&shots.has('lab')&&shots.has('news'),'lab, then the news'); ok(CURE.lab.vials.every(v=>v.userData.lq.visible),'every vial filled');
   setTimeout(()=>{ try{ const S=readSave(); ok(S&&S.money===31234&&S.phase==='free'&&S.raidDone&&!S.after&&!S.pre&&S.cured,'save: $'+(S&&S.money)+' '+(S&&S.phase)); ok(S&&S.wanted.stars===0&&S.p.hp===100,'healthy, not wanted');
     if(S) { S.cured=true; AFTER.phase=null; AFTER.dead=false; const sg=saveGame; saveGame=()=>{}; say=_s; applySave(S); saveGame=sg; ok(G.phase==='free'&&G.money===31234&&!P.inCar&&P.alive,'loaded: free roam with $'+G.money); ok(!AFTER.phase,'no Aftermath'); ok(typeof WANTED==='object'&&G.raidDone,'police and the rest as before'); } console.log('DONE'); }catch(e){ console.log('ERR '+e.stack.replace(/\n/g,' | ')); } },2500); };
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
