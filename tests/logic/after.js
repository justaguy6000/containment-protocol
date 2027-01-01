<script>
// Aftermath: blast in the real downtown, towers collapse, outcomes, hospital, checkpoint loadout, dead city, infected, lab doors, vial, win.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; VIDEO.crowd=.25; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  const realEnd=endGame; const ends=[]; endGame=(k,o)=>{ ends.push([k,o&&o.mode,o&&(o.reason||o.text)]); log('endGame '+k+' '+(o&&o.mode)+': '+String(o&&(o.reason||o.text)).slice(0,90)); };
  const wait=(cond,cb,n=0)=>{ run(3); if(cond()||n>500) cb(n); else setTimeout(()=>wait(cond,cb,n+1),40); };
  // A) outside close to the blast: thrown, dies
  P.x=700; P.z=640; P.y=0; run(150);
  log('NaN actors '+JSON.stringify(ACTORS.filter(a=>!a.gone&&!Number.isFinite(a.x+a.z)).slice(0,4).map(a=>[a.name,a.role,a.team,a.x,a.z,!!a.ambP,a.alive])));
  aftermathStart(); log('case A ctx d '+AFTER.ctx.d.toFixed(0)+' inside '+AFTER.ctx.inside+' damaged towers queued '+AFTER.pending+' registry '+AFTER.reg.length);
  run(120); log('after 4 s: thrown '+!!AFTER.throw+' ends '+ends.length+' plume '+!!AFTER.plume+' fx '+!!AFTER.fx); if(!ends.some(e=>e[1]==='after')) log('ERR case A did not die');
  // let the towers come down (3 min)
  const reg0=AFTER.reg.filter(r=>r.down).length; for(let k=0;k<6;k++){ run(900); } log('after 3 min: collapsed '+AFTER.reg.filter(r=>r.down).length+' falling now '+AFTER.falling.length+' rubble keys '+AFTER.rubble.size+' rubble groups '+(AFTER.rubbleGroups||[]).length);
  if(!(AFTER.rubbleGroups||[]).length) log('ERR no tower came down');
  // B) far away: knocked down, hospital
  ends.length=0; AFTER.phase=null; AFTER.fx=null; G.ended=false; G.pendingEnd=null; P.alive=true; P.x=-200; P.z=-200; P.y=0; run(100);
  aftermathStart(); log('case B ctx d '+AFTER.ctx.d.toFixed(0)); run(30*9);
  wait(()=>AFTER.phase==='hospital'&&INTERIOR.on, ()=>{
    log('case B: phase '+AFTER.phase+' in ward '+INTERIOR.on+' dead city '+AFTER.dead+' actors '+ACTORS.length+' cars '+VEH.length+' ends '+ends.length);
    if(AFTER.phase!=='hospital') log('ERR case B did not wake in hospital');
    run(60); closeUI(); AFTER.briefed=true; leaveBuilding(); wait(()=>!INTERIOR.on, ()=>{ run(60);
    log('left the ward: at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' interior '+INTERIOR.on+' checkpoint '+!!AFTER.cp+' soldiers '+(AFTER.soldiers||[]).length);
    // loadout
    giveKit('r870','r357',6,{shield:true}); log('kit: prim '+G.prim+' side '+G.side+' mags '+G.mags.r870+' ammo '+JSON.stringify(G.ammo.r870)+' shield '+JSON.stringify(AFTER.shield)+' hazmat '+P.hazmat+' stamMax '+stamMax().toFixed(0)+' ifak '+G.ifak);
    // the dead city near the lab: infected spawn, chase, bite
    P.x=40; P.z=60; P.y=0; run(240);
    wait(()=>ASSETS.inf&&Object.keys(ASSETS.inf).length>=6, ()=>{
      log('infected models '+Object.keys(ASSETS.inf).map(k=>k+':'+Object.keys(ASSETS.inf[k].clips).length).join(' '));
      run(300); log('infected near you '+AFTER.inf.filter(z=>z.alive).length+' types '+[...new Set(AFTER.inf.map(z=>z.type))].join(','));
      const z_=spawnInfected('normal',P.x+3,P.z,0); for(let k=0;k<60;k++) frame(); log('a normal one 3 m away: state '+z_.state+' dist '+Math.hypot(z_.x-P.x,z_.z-P.z).toFixed(1)+' bites '+AFTER.bites+' hp '+Math.round(P.hp)+' anim '+(z_.cur&&z_.cur.getClip().name));
      // shoot it in the head
      const o={x:P.x,y:1.6,z:P.z}, d={x:z_.x-P.x,y:(z_.y+1.62)-1.6,z:z_.z-P.z}; const L=Math.hypot(d.x,d.y,d.z); d.x/=L; d.y/=L; d.z/=L; const h=infectedRayHit(o,d,300); log('ray hit '+(h&&h.part)); if(h){ infectedShot(h,WMAP.akm,d); infectedShot(h,WMAP.akm,d); } log('after 2 headshots alive '+z_.alive+' hp '+Math.round(z_.hp));
      // shield type blocks from the front
      const s_=spawnInfected('shield',P.x,P.z+6,0); if(s_){ s_.h=Math.PI; const d2={x:0,y:0,z:1}; const h2=infectedRayHit({x:P.x,y:1.2,z:P.z},d2,300); const hp0=s_.hp; if(h2) infectedShot(h2,WMAP.akm,d2); log('shield infected shot from the front: hp '+hp0+' -> '+s_.hp+' (expect unchanged)'); }
      // bites -> infected
      AFTER.bites=5; biteHit(1,'test',true); log('6 bites: infected '+AFTER.infected+' spdMul '+P.spdMul);
      // lab doors and the vial
      labAfterDoors(); const ld=DOORS.filter(d=>inNavArea(d.x,d.z)); log('lab doors '+ld.length+' jammed '+ld.filter(d=>d.jammed).length+' stuck half-open '+ld.filter(d=>d.stuck).length);
      takeVial(); log('vial '+AFTER.vial+' in inventory '+INV.slots.some(it=>it&&it.vial));
      /* dying out there: back at the army checkpoint, kit kept, bites treated, the vial where you fell */
      { const stub=endGame; endGame=realEnd; G.ended=false; G.pendingEnd=null; P.x=200; P.z=90; P.y=0; AFTER.bites=6; P.hp=1; for(const z of AFTER.inf) z.alive=false; damagePlayer(50,{reason:'test'}); log('died '+!P.alive+' respawning '+!!G.respawning); run(30*5); log('respawned: alive '+P.alive+' hp '+P.hp+' at '+P.x.toFixed(0)+','+P.z.toFixed(0)+' phase '+AFTER.phase+' bites '+AFTER.bites+' infected '+AFTER.infected+' vial '+AFTER.vial+' drop '+JSON.stringify(AFTER.vialDrop)+' prim '+G.prim+' shield '+(AFTER.shield&&AFTER.shield.hp)+' ended '+G.ended);
        if(!P.alive||Math.hypot(P.x-AFTER_CP.x,P.z-AFTER_CP.z)>12) log('ERR not back at the checkpoint'); if(AFTER.vial||!AFTER.vialDrop||AFTER.phase!=='mission') log('ERR the vial should be where you fell'); if(AFTER.infected||AFTER.bites) log('ERR still infected');
        P.x=AFTER.vialDrop.x; P.z=AFTER.vialDrop.z; dropVial.it.act(); log('picked the vial up again '+AFTER.vial+' drop '+AFTER.vialDrop); if(!AFTER.vial) log('ERR cannot pick the vial up'); endGame=stub; }
      P.x=AFTER_CP.x-4; P.z=AFTER_CP.z; run(5); log('at the checkpoint with the vial: phase '+AFTER.phase+' ends '+JSON.stringify(ends.map(e=>e[0]))); if(AFTER.phase!=='won') log('ERR no win at the checkpoint');
      log('DONE');
    });
  }); });
 }catch(e){console.log('ERR '+String(e.stack).split('\n').slice(0,6).join(' | '))} };
setTimeout(__go,500);
</script>
