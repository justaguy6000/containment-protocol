<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.crowd=0; startGame(); loop=()=>{}; G.paused=false; damagePlayer=()=>{}; const log=m=>console.log('T '+m), bad=m=>console.log('ERR '+m);
  let letGo=0; document.exitPointerLock=()=>{ letGo++; };
  const now0=performance.now(); performance.now=()=>now0+G.time*1000; const wallT=()=>G.time; /* the test steps faster than the clock */
  /* street voices: stand-ins for the clips, and a note of what is played */
  AU.ctx=AU.ctx||{}; SND.voices={}; SND.vbuf={}; for(const c of ['greet','chat','night','rain','bump','gunfear','carhit','nearmiss','crashed','crashwitness','punched','robbed','witness','clerk','police']) SND.voices[c]=['m','f'].map(g=>{ const f=c+g; SND.vbuf[f]={duration:1.5}; return {f,t:c+' line',g,p:'x',o:0,d:1.5}; });
  const said=[]; sndBuf=(b,x,z)=>{ said.push([Object.keys(SND.vbuf).find(k=>SND.vbuf[k]===b),x,z,G.time]); return true; }; sfx=()=>true; SKY.h=12; SKY.rain=SKY.tr=0;
  P.x=675; P.z=70; P.y=0; for(let n=0;n<200&&wantedUnits(P.x,P.z).length;n++) worldTick(.3); const run=s=>{ for(let i=0;i<s*30;i++) step(1/30); }; run(1);
  /* the radio is busy the whole time: it must not silence the street */
  SQ.busy=true; speechNext=()=>{};
  const civ=(x,z,role)=>{ const a=spawnActor({look:'civilian',name:'Pedestrian',team:'civ',role,x,z,h:0,hp:60,app:{}}); a.home=[x,z,0]; return a; };
  for(const a of ACTORS) if(a.team==='civ') { a.x+=400; if(a.path2) a.role='idle'; } const spot=[P.x,P.z];
  const idle=civ(P.x+1.6,P.z+1,'idle'); SL.greetT=0; run(6); const g=said.filter(s=>/greet|chat/.test(s[0])); log('beside someone waiting, radio busy: '+JSON.stringify(said.map(s=>s[0]))); if(!g.length) bad('people you walk past say nothing');
  { const dead=said.length; idle.greetVT=0; SL.greetT=0; G.ui='dlg'; run(4); if(said.slice(dead).some(s=>/greet|chat/.test(s[0]))) bad('small talk over a conversation'); G.ui=null; }
  said.length=0; const b=civ(P.x+6,P.z+3,'idle'), c=civ(P.x-7,P.z+4,'idle'); G.lastShot=[P.x,P.z,G.time]; run(2); log('a shot in the street: '+JSON.stringify(said.map(s=>s[0]))); if(!said.some(s=>/gunfear/.test(s[0]))) bad('nobody reacts to gunfire out loud');
  { let most=0; for(const s of said) most=Math.max(most,said.filter(q=>q[3]<=s[3]&&q[3]>s[3]-1.5).length); if(most>3) bad('too many people at once'); }
  said.length=0; run(5); b.scaredT=0; b.fleeing=false; b.carHitT=G.time+1; b.x=P.x+3; b.z=P.z; run(1.5); log('hit by a car: '+JSON.stringify(said.map(s=>s[0]))); if(!said.some(s=>/carhit|crashwitness/.test(s[0]))) bad('hitting someone is silent');
  VIDEO.speech=false; said.length=0; b.voiceT=0; if(voiceLine(b,'punched',{force:true})) bad('spoken dialogue off still talks'); VIDEO.speech=true;
  /* a playlist that won't start never pauses the game: it falls back to the radio */
  MUS.noEmbed=false; MUS.on=true; VIDEO.music=.5; VIDEO.musicFoot=true; MUS.station=1; MUS.local={}; moodUrl=()=>'https://www.youtube.com/playlist?list=PLabcdefghijklmnop'; musicEmbed=()=>'about:blank#youtube'; musicIndoors=()=>false; toast=()=>{}; letGo=0;
  MUS.el={play:()=>Promise.resolve(),pause(){},paused:true,volume:1,src:'x'}; musicTick(); log('player frame '+!!MUS.frame); MUS.api=true; for(let i=0;i<30*20;i++){ G.time+=1/30; musicTick(); } log('after 20 s without starting: mouse released '+letGo+' times, paused '+G.paused+', frame '+!!MUS.frame+', given up '+!!Object.keys(MUS.failed).length); if(letGo||G.paused) bad('the music player pauses the game'); if(MUS.frame||!Object.keys(MUS.failed).length) bad('no fallback to the radio');
  /* fired: the truck cutscene, then the Aftermath, all the way to the hospital */
  musicTick=()=>{}; SQ.busy=false; AU.ctx=null; G.phase='shift'; G.pendingEnd=null; P.x=0; P.z=30; endGame('lose',{mode:'fired',reason:'You are fired.'},.2); for(let i=0;i<30&&!CUT.on;i++) step(1/30); log('fired: cutscene '+CUT.on+' then '+CUT.then); if(!CUT.on||CUT.then!=='after') bad('fired does not lead to the Aftermath');
  cutFinish(); log('after the cutscene: '+AFTER.phase+' game over '+G.ended); if(G.ended||AFTER.phase!=='blast') bad('fired ends the game');
  let n=0; const go=()=>{ for(let i=0;i<30;i++) step(1/30); if(AFTER.phase==='hospital'){ log('woke up in '+(INTERIOR.tower&&INTERIOR.tower.short)+' after '+n+' s'); console.log('DONE'); return; } if(++n>90||G.ended){ bad('never reached the hospital: '+AFTER.phase+' ended '+G.ended); console.log('DONE'); return; } setTimeout(go,30); }; go();
 }catch(e){console.log('ERR '+e.stack.replace(/\n/g,' | '))} };
setTimeout(__go,500);
</script>
