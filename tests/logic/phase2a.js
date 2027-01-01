<script>
// Phase 2a: samples + voices load, voice lines play, punch, robbery (person + shop), climbing.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  AU.init(); P.x=600; P.z=-5; run(200);
  setTimeout(()=>{
    log('audio ctx '+!!AU.ctx+' sfx loaded '+Object.keys(SND.buf).length+'/'+SFX_FILES.length+' voice cats '+(SND.voices?Object.keys(SND.voices).length:0));
    if(Object.keys(SND.buf).length<30) log('ERR samples did not load');
    const civ=ACTORS.find(a=>a.alive&&!a.gone&&a.team==='civ'&&!a.clerk); log('civilian '+(civ&&civ.name));
    if(civ){ SND.lastVoice=0; const ok=voiceLine(civ,'greet',{force:true,range:999}); log('voice line played '+ok); Promise.all(Object.values(SND.vpack||{})).then(ps=>{ const vb=Object.values(SND.vbuf||{}); console.log('T voice packs '+ps.length+' decoded '+ps.map(p=>p.duration.toFixed(1)+'s').join(',')+' slices '+vb.length+' first '+(vb[0]?vb[0].duration.toFixed(2)+' s':'none')); if(!ps.length) console.log('T ERR voice pack did not load'); }).catch(e=>console.log('T ERR voice pack failed '+e)); 
      // punch
      P.x=2000; P.z=2000; const tgt=spawnActor({look:'civilian',name:'Punchee',team:'civ',role:'civ',x:2000,z:1998.8,h:0,hp:60}); tgt.home=null; civ.x=tgt.x; civ.z=tgt.z; P.yaw=Math.atan2(-(civ.x-P.x),-(civ.z-P.z)); const hp0=civ.hp; log('punch pre: cd '+SL.punchCd+' ui '+G.ui+' arrest '+!!G.arrest+' inCar '+!!P.inCar+' dist '+Math.hypot(civ.x-P.x,civ.z-P.z).toFixed(2)+' civ y '+(civ.y||0)+' team '+civ.team); punch(); SL.lastTarget=null; const th=tgt.hp; run(10); const tg=SL.lastTarget; /* a swing takes a moment to land */ log('punch: hit '+(tg&&tg.name)+' hp '+th+' -> '+(tg&&tg.hp)+' fleeing '+(tg&&tg.fleeing)+' stars '+WANTED.stars);
      if(!tg||!(tg.hp<th)) log('ERR punch did not land'); }
    // rob a person
    Object.assign(WANTED,{stars:0,hot:false,cold:false}); const v=ACTORS.find(a=>a.alive&&!a.gone&&a.team==='civ'&&!a.clerk&&a!==civ);
    if(v){ G.money=100; INV.add&&0; equip(G.side||'g17'); G.cur='side'; P.x=v.x; P.z=v.z+2.5; G.aimAt=v; P.ads=1; const t=robTarget(); log('rob target '+!!t); robNow(); run(30*2); log('robbed person: money 100 -> '+G.money+' hands up '+v.scaredPose); if(!(G.money>100)) log('ERR robbery paid nothing'); }
    // climb a low wall: build one in front of the player
    P.x=1000; P.z=1000; P.y=0; P.yaw=0; const b=solid(999,0,999.0,1001,1.2,999.35,{}); const ok=tryClimb(); for(let i=0;i<60;i++){ climbTick(1/30); } log('climb started '+ok+' now at z '+P.z.toFixed(2)+' (wall at 999.2) y '+P.y.toFixed(2));
    if(!(P.z<999.0)) log('ERR did not climb over');
    log('DONE');
  },3000);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
