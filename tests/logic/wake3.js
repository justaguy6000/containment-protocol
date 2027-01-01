<script>
/* the bomb always leads to the hospital: fired with guards shooting, hunted by police, or with an old mission save lying about */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; VIDEO.crowd=0; const die=damagePlayer; damagePlayer=()=>{}; loop=()=>{};
  const frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{ for(let i=0;i<n;i++) frame(); };
  const log=m=>console.log('T '+m), ok=(c,m)=>log((c?'ok ':'ERR ')+m), wait=(c,f,n=0)=>{ if(c()||n>150) return f(); setTimeout(()=>wait(c,f,n+1),400); };
  const real=console.log; let ending=null; console.log=(...a)=>{ const s=String(a[0]); if(/T ending:/.test(s)) ending=s; if(/^ERR/.test(s)) real('T '+s); real(...a); };
  const reset=()=>{ AFTER.phase=null; AFTER.fx=null; AFTER.throw=null; AFTER.fall=null; G.ended=false; G.pendingEnd=null; G.respawning=false; G.arrest=null; P.alive=true; P.hp=100; ending=null; };
  const seq=[];
  /* an old save from the vial mission, same name */
  const plant=()=>{ localStorage.setItem('cp_save',JSON.stringify({name:G.name,dk:G.dk,after:{phase:'mission'}})); };
  const cut=()=>{ let n=0; while(!CUT.on&&n++<300) frame(); CUT.then='after'; if(CUT.on) cutFinish(); };
  const check=(name,next)=>wait(()=>{ run(30); return (AFTER.phase==='hospital'&&INTERIOR.on)||ending; },()=>{ ok(AFTER.phase==='hospital'&&INTERIOR.on&&!ending,name+': phase '+AFTER.phase+', in the ward '+INTERIOR.on+', alive '+P.alive+(ending?', '+ending:'')); next(); });
  P.x=560;P.z=560;P.y=0; plant(); aftermathStart(); { const N=readSave(); ok(N.pre&&N.pre.hideT===75&&!N.after,'close to the bomb: the retry gives '+(N.pre&&N.pre.hideT)+' s'); }
  reset(); TIMERS.length=0; AFTER.look=null; P.x=0;P.z=30; saveGame('auto'); const H=readSave(); H.pre=null; H.after={phase:'hospital',briefed:false,bites:0,rubble:[]}; applySave(H);
  check('loading the ward checkpoint',()=>log('DONE'));
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
