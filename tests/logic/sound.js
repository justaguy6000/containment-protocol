<script>
{ const L=window.__snd=new Set(); const P0=AudioScheduledSourceNode.prototype, st=P0.start, sp=P0.stop; P0.start=function(...a){ const e=this; e.__w=new Error().stack.split('\n').slice(2,4).map(s=>s.trim().replace(/\(?file:.*\/js\//,'')).join('<'); e.__loop=e.loop; L.add(e); e.addEventListener('ended',()=>L.delete(e)); return st.apply(this,a); }; P0.stop=function(w){ this.__stop=w||0.0001; return sp.apply(this,arguments); };
 const M=window.__med=new Set(), pl=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ M.add(this); return pl.apply(this,arguments); }; }
</script>
<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.render=3; VIDEO.crowd=.1; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; loop=()=>{};
  const log=m=>console.log('T '+m), ok=(c,m)=>log((c?'ok ':'ERR ')+m), frame=()=>{ worldTick(1/30); step(1/30); G.paused=false; }, run=s=>{ for(let i=0;i<s*30;i++) frame(); }, until=(f,s)=>{ for(let i=0;i<s*30;i++){ if(f()) return true; frame(); } return !!f(); };
  const go=(x,z)=>{ P.x=x; P.z=z; P.y=0; for(let n=0;n<300&&wantedUnits(x,z).length;n++) worldTick(.3); run(.5); };
  AU.init&&AU.init(); damagePlayer=()=>{}; endGame=()=>{}; const list=n=>log(n+' | wanted '+musicWanted()+' indoors '+musicIndoors()+' fight '+musicFight()+' mood '+MUS.mood+' station '+MUS.station+' foot '+VIDEO.musicFoot+' phase '+G.phase+' | el '+(MUS.el?(MUS.el.paused?'paused':'PLAYING '+MUS.el.src.split('/').pop()+' vol '+MUS.el.volume.toFixed(2)):'-')+' frames '+[...document.querySelectorAll('iframe')].map(f=>f.src.slice(-20)+(f===MUS.frame?'':' ORPHAN'))+' | media playing '+[...__med].filter(m=>!m.paused).length+' | endless '+[...__snd].filter(s=>!s.__stop&&(s.loop||s.frequency)).map(s=>s.__w).join(' ; '));
  const mt=s=>{ for(let i=0;i<s*30;i++){ frame(); musicTick(); } }, wait=ms=>new Promise(r=>setTimeout(r,ms));
  (async()=>{ try{ P.x=0;P.z=5; mt(1); await wait(800); list('in the lab'); P.x=0; P.z=60; mt(1); await wait(300); list('outside the lab'); ok(!musicWanted()&&!MUS.frame&&(!MUS.el||MUS.el.paused),'indoor music stops outside');
    P.x=0;P.z=5; G.phase='assault'; AU.alarm(true); MUS.fightT=-1e6; mt(1); ok(musicWanted()&&musicFight(),'raid: fight music inside'); list('raid, inside'); P.x=0;P.z=60; MUS.fightT=-1e6; mt(2); ok(!musicWanted(),'and it stops outside'); list('raid, outside'); log('alarm out here '+AU.alarmFall().toFixed(3)); P.z=75; ok(AU.alarmFall()===0,'alarm silent 50 m away'); AU.alarm(false); G.phase='free'; for(const a of ACTORS) if(a.team==='robber') a.gone=true; MUS.fightT=0; mt(13); list('raid over, outside');
    go(495,452); mt(1); list('downtown street'); const V=VEH.find(v=>!v.gone&&v.g.visible&&VSPEC[v.type]&&VSPEC[v.type].cab&&!v.chauf); P.x=V.x+2; P.z=V.z; takeCar(V); for(let i=0;i<120&&!P.inCar;i++) frame(); mt(1); await wait(500); list('in a car '+!!P.inCar);
    for(const i of [0,1,2,3,0]){ radioSet(i); mt(1); await wait(400); list('station '+(i+1)); const n=(MUS.el&&!MUS.el.paused?1:0)+document.querySelectorAll('iframe').length; ok(n<=1,'one player at most'); } exitCar(); mt(1); list('just got out'); P.x+=60; mt(1); list('60 m away');
    log('DONE'); }catch(e){ log('ERR '+e.stack); } })();

 }catch(e){console.log('ERR '+String(e.stack).split('\n').slice(0,6).join(' | '))} };
setTimeout(__go,500);
</script>
