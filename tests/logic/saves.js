<script>
// Checkpoints: the pre-blast autosave, the Aftermath autosaves, the retry button — across real page reloads. Also: zombie run clips, tree impostors.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const stage=+(sessionStorage.getItem('t_stage')||0);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  { const ce=console.error; console.error=(...a)=>{ console.log('ERR ce '+a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,300)); ce.apply(console,a); }; }
  setInterval(()=>{ if(G){ G.paused=false; } $('pause').hidden=true; },40);
  const log=m=>console.log('T s'+stage+' '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  const wait=(cond,cb,n=0)=>{ run(3); if(cond()||n>400) cb(n); else setTimeout(()=>wait(cond,cb,n+1),40); };
  const next=k=>{ sessionStorage.setItem('t_stage',k); sessionStorage.setItem('cp_load','1'); sessionStorage.setItem('cp_menu',JSON.stringify({name:'Tester',dk:'normal'})); location.reload(); };
  if(stage===0){ localStorage.removeItem('cp_save'); $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
    run(60); P.x=300; P.z=200; run(30); G.hideT=31; G.money=777;
    saveGame('preblast'); const S=readSave(); log('preblast save: pre '+JSON.stringify(S&&S.pre)+' money '+(S&&S.money)+' p '+(S&&S.p.x.toFixed(0))+','+(S&&S.p.z.toFixed(0)));
    if(!S||!S.pre) log('ERR no preblast save');
    // trees and impostors
    const imp=treeImpostor(); log('tree impostor '+!!imp+' tree meshes '+(WORLD.propMeshes.treeM||[]).length);
    next(1); return; }
  // stages 1+: the menu's Continue runs on load (cp_load); wait for the game
  const waitGame=cb=>{ if(!G||!G.time&&G.time!==0) return setTimeout(()=>waitGame(cb),200); setTimeout(cb,800); };
  waitGame(()=>{ G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
   if(stage===1){ log('loaded: phase '+G.phase+' preBlastT '+(G.preBlastT|0)+' money '+G.money+' P '+P.x.toFixed(0)+','+P.z.toFixed(0));
     if(G.preBlastT==null) log('ERR preblast countdown not restored');
     run(30*33); log('after 33 s: cut '+CUT.on+' then '+CUT.then);
     if(!CUT.on) log('ERR the bomb did not come after the checkpoint');
     // skip to the ward
     CUT.on=false; const b=$('cinebars'); if(b) b.remove(); $('hud').hidden=false; AFTER.phase='blast'; aftermathWake();
     wait(()=>AFTER.phase==='hospital'&&INTERIOR.on, ()=>{ run(30*3); const S=readSave(); log('ward autosave: '+JSON.stringify(S&&S.after&&{phase:S.after.phase}));
       if(!S||!S.after||S.after.phase!=='hospital') log('ERR no ward checkpoint');
       // run clips
       const I=ASSETS.inf||{}; log('run clips: '+Object.keys(I).map(n=>n+':'+(I[n].def.run||'-')).join(' '));
       closeUI(); AFTER.briefed=true; exitInteriorNow(); P.x=AFTER_CP.x-6; P.z=AFTER_CP.z-8; giveKit('akm','r357',5,{shield:false}); run(60);
       const S2=readSave(); log('kit autosave: '+JSON.stringify(S2&&S2.after&&{phase:S2.after.phase,kit:S2.after.kit}));
       P.hp=41; AFTER.bites=2; P.x=AFTER_CP.x+30; P.z=AFTER_CP.z+5; G.paused=false; const ok=saveGame(); log('manual save in aftermath: '+ok);
       // an Aftermath death: no lose screen — a card, then a reload straight back to the checkpoint
       showEnding('lose',{mode:'after',reason:'test'}); setTimeout(()=>{
       log('lose screen gone: retry '+!!$('retry')+' card '+!!$('respawnCard')+' ended '+G.ended);
       if($('retry')||!$('respawnCard')) log('ERR old lose screen still shown');
       next(2); },900); }); }
   else if(stage===2){ wait(()=>AFTER.phase==='mission'&&AFTER.dead, n=>{ run(30);
       log('restored: phase '+AFTER.phase+' dead '+AFTER.dead+' kit '+JSON.stringify(AFTER.kit)+' prim '+G.prim+' hp '+P.hp+' bites '+AFTER.bites+' P '+P.x.toFixed(0)+','+P.z.toFixed(0)+' hazmat '+P.hazmat+' rubble '+AFTER.rubble.size+' fade '+$('fade').style.opacity);
       if(AFTER.phase!=='mission'||G.prim!=='akm'||P.hp!==41) log('ERR aftermath state not restored');
       run(30*8); log('infected around '+AFTER.inf.filter(z=>z.alive).length+' running anims '+AFTER.inf.filter(z=>z.cur===z.act.run).length);
       sessionStorage.removeItem('t_stage'); localStorage.removeItem('cp_save'); log('DONE'); }); }
  });
 }catch(e){console.log('ERR '+e.stack)} };
if(stage===0) setTimeout(__go,500); else { const w=()=>{ if(typeof G==='undefined'||!G){ setTimeout(w,300); return; } __go(); }; setTimeout(w,500); }
</script>
