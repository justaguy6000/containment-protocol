<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.crowd=0; startGame(); loop=()=>{}; G.paused=false; const log=m=>console.log('T '+m), bad=m=>console.log('ERR '+m);
  const base=performance.now(); let T=0; performance.now=()=>base+T; const line=(t,d)=>({t,o:0,d}); const cats=['ident','next','track0','track1','track2','cruise','crime','chase','morning','afternoon','evening','night','rain','clear','cloud','traffic','news','wanted','raid','after','ads'];
  let live=0, most=0; const node=()=>({connect(){},gain:{value:0}}); AU.ctx={currentTime:0,createGain:node,createBufferSource(){ return {connect(){},start(){ live++; most=Math.max(most,live); },stop(){ live--; }}; }}; AU.master={}; DJ.loading=true; DJ.idx={}; for(const c of cats) DJ.idx[c]=[line(c+' one',5),line(c+' two',5)]; DJ.buf={};
  MUS.noEmbed=true; MUS.local={}; VIDEO.music=.5; MUS.on=true; let playing=false; MUS.el={src:'x',volume:1,get paused(){return !playing;},play(){playing=true;return Promise.resolve();},pause(){playing=false;}}; musicIndoors=()=>false; speechBusy=()=>false; const subs=[]; const _s=say; say=(w,t,r,d)=>{ if(w==='Helix FM') subs.push([T/1000,t]); }; toast=()=>{};
  const run=(s,f)=>{ for(let i=0;i<s*20;i++){ T+=50; G.time+=.05; f&&f(); musicTick(); if(DJ.src===null) live=0; } }; const take=()=>{ const r=subs.map(x=>x[1].split(' ')[0]); subs.length=0; return r; };
  P.inCar=null; VIDEO.musicFoot=false; run(60); const foot=take(); log('on foot, no radio: '+foot.length+' lines'); if(foot.length) bad('he talks without a radio');
  P.inCar=PCAR; SKY.rain=0; SKY.h=12; run(30); const first=take(); log('first half minute in the car: '+first); if(!first.length) bad('he never starts');
  let dip=1; run(600,()=>{ dip=Math.min(dip,MUS.el.volume); }); const ten=take(); log('ten minutes of driving: '+ten.length+' lines ('+ten+'), music dips to '+dip.toFixed(2)+' and back to '+MUS.el.volume.toFixed(2)); if(ten.length<4||ten.length>9) bad('too often or too rarely'); if(dip>.2) bad('the music does not dip'); if(!ten.includes('news')) bad('no news'); if(most>1) bad('he talks over himself');
  run(10); subs.length=0; WANTED.stars=3; run(9); const ch=take(); log('a chase starts: '+ch); if(!ch.includes('chase')) bad('the new station is not announced'); WANTED.stars=0; run(120); take();
  /* he waits while someone is talking to you */
  speechBusy=()=>true; run(200); const w=take(); speechBusy=()=>false; run(5); const after=take(); log('while people talk: '+w.length+', right after: '+after.length); if(w.length) bad('he talks over people'); if(!after.length) bad('he gave up waiting');
  /* getting out cuts him off; the switch in the settings works */
  run(8); DJ.next=T+base; run(2); if(!DJ.src) bad('no line to cut off'); P.inCar=null; run(.5); if(DJ.src) bad('he keeps talking after you get out'); P.inCar=PCAR; VIDEO.dj=false; take(); run(300); const off=take(); log('switched off: '+off.length); if(off.length) bad('the switch does nothing');
  VIDEO.dj=true; P.inCar=PCAR; playing=true; DJ.moodT=0; MUS.station=0; run(1); take(); const r=Math.random; Math.random=()=>.1; musicNext(true); Math.random=r; run(3); const nx=take(); log('song ends: '+nx); if(!/^track/.test(nx[0]||'')) bad('the next song is not named');
  AU.ctx=null; /* the stand-in must not reach the real game loop */ console.log('DONE');
 }catch(e){console.log('ERR '+e.stack.replace(/\n/g,' | '))} };
setTimeout(__go,500);
</script>
