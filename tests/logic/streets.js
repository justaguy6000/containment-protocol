<script>
// Traffic lights (nobody runs a red), patrol cars, reckless-driving reports, cars hurting people, taser-only police at ≤3 stars.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; VIDEO.crowd=.5; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  // ---- Market district traffic and lights
  P.x=560; P.z=-100; P.y=0; run(240);
  const tr=TRAFFIC.filter(V=>districtAt(V.x,V.z)==='stores'&&!V.patrol), pat=VEH.filter(V=>V.patrol);
  log('market traffic '+tr.length+' patrol cars loaded '+pat.length);
  let runners=0, entries=0; const inJ=new Map();
  for(let k=0;k<1500;k++){ frame(); for(const V of TRAFFIC){ if(V.patrol||V.pursuer) continue; const J=sigJunction(V.x,V.z), key=J?J.x+','+J.z:null, was=inJ.get(V); if(key&&key!==was){ entries++; const axis=Math.abs(Math.sin(V.h))>Math.abs(Math.cos(V.h))?'x':'z'; if(sigLight(axis,sigOff(J.x,J.z))===2 && was===null) runners++; } inJ.set(V,key); } }
  const moving=TRAFFIC.filter(V=>!V.patrol&&(V.cur||0)>2).length;
  log('50 s of market traffic: junction entries '+entries+' red-light runners '+runners+' moving now '+moving+'/'+TRAFFIC.filter(V=>!V.patrol).length);
  if(runners>entries*.05) log('ERR too many red-light runners');
  if(!entries) log('ERR no traffic moved through junctions');
  // ---- car hits you
  damagePlayer.orig=damagePlayer; P.hp=100; const car=TRAFFIC.find(V=>!V.patrol); P.x=car.x+Math.sin(car.h)*1.6; P.z=car.z+Math.cos(car.h)*1.6; car.g.visible=true; car.v=12; car.cur=12; const hp0=P.hp; vehiclesHitPlayer(); log('hit by a car at 43 km/h: hp '+hp0+' -> '+Math.round(P.hp)+' stunned '+(P.stunT>0)); if(!(P.hp<hp0)) log('ERR a car hit did no damage');
  P.hp=100; P.alive=true; G.ended=false; damagePlayer=()=>{}; killPlayer=(r)=>console.log('T killPlayer '+r);
  // ---- your car hits a person
  P.x=560; P.z=-100; run(30); let V=TRAFFIC.find(U=>!U.patrol&&Math.hypot(U.x-P.x,U.z-P.z)<120); takeCar(V,false,true); P.inCar=PCAR; run(2);
  const a=spawnActor({ look:'civilian', name:'Walker', team:'civ', role:'civ', x:PCAR.x+Math.sin(PCAR.h)*((PCAR.l||4.6)/2-.4), z:PCAR.z+Math.cos(PCAR.h)*((PCAR.l||4.6)/2-.4), y:PCAR.y||0, h:0, hp:60, speed:1.3, app:{} });
  PCAR.v=12; carHitsPeople(); log('ran into a person at 43 km/h ('+PCAR.type+' l '+(PCAR.l||0).toFixed(1)+'): alive '+a.alive+' downed '+!!a.downed+' hp '+Math.round(a.hp)); if(a.alive&&!a.downed) log('ERR the person shrugged off a car');
  // ---- reckless driving: no witnesses = no stars; a patrol car watching = stars + pursuit
  WANTED.stars=0; WANTED.hot=false; for(const b of ACTORS) if(b.team==='civ'&&b!==a) b.gone=true; RECK.cd=0; const near=VEH.filter(U=>U!==PCAR&&Math.hypot(U.x-PCAR.x,U.z-PCAR.z)<60).length;
  const r0=Math.random; Math.random=()=>.99; recklessEvent('speed'); Math.random=r0; log('reckless with no one watching (rng high): stars '+WANTED.stars+' (other cars within 60 m '+near+')');
  const pc=VEH.find(isPatrol); if(pc){ PCAR.x=pc.x+Math.sin(pc.h)*14; PCAR.z=pc.z+Math.cos(pc.h)*14; placeVehicle(PCAR); pc.g.visible=true; log('witness check: copWitness '+!!copWitness(PCAR.x,PCAR.z,65)+' los '+los(pc.x,2.1,pc.z,PCAR.x,1.2,PCAR.z)+' inCar '+!!P.inCar+' dist '+Math.hypot(pc.x-PCAR.x,pc.z-PCAR.z).toFixed(1)); RECK.cd=0; recklessEvent('red'); run(3); log('reckless in front of a patrol car: stars '+WANTED.stars+' crime '+WANTED.crime+' patrol now pursuing '+!!pc.pursuer+' lights '+!!pc.lightsOn); if(!WANTED.stars||!pc.pursuer) log('ERR patrol did not react'); }
  // ---- ≤3 stars: officers chase and tase, no gunfire unless you shoot
  PCAR.v=0; exitCar(); run(5); WANTED.stars=0; G.copKilled=false; G.firedOnCops=null; crime(2,'test assault');
  let shots=0; const _tr=tracer; tracer=function(x0,y0,z0,x1,y1,z1,col){ if(col!==0x9fd8ff) shots++; return _tr.apply(this,arguments); };
  const cops=spawnPolice(P.x+16,P.z+4,2,false); cops.forEach(o=>{o.role='hunt';}); const d0=Math.hypot(cops[0].x-P.x,cops[0].z-P.z);
  let tased=0; for(let k=0;k<240;k++){ frame(); if(P.stunT>2.5) tased++; }
  log('2 stars, 8 s near two officers: closest went '+d0.toFixed(1)+' -> '+Math.min(...cops.map(o=>Math.hypot(o.x-P.x,o.z-P.z))).toFixed(1)+' m, bullets at you '+shots+', taser frames '+tased+' nonLethal '+nonLethal());
  if(shots) log('ERR officers shot at a ≤3-star suspect who never fired');
  G.lastShot=null; firedNearCops(); log('after you shoot near them: nonLethal '+nonLethal()+' (expect false)');
  // ---- ambient downtown: police cars in the traffic
  P.x=621; P.z=560; G.firedOnCops=null; WANTED.stars=0; WANTED.hot=false; run(200);
  const wait=(cond,cb,n=0)=>{ run(3); if(cond()||n>400) cb(n); else setTimeout(()=>wait(cond,cb,n+1),50); };
  wait(()=>AMB.state>=3,()=>{
    log('downtown ambient police cars '+AMB.cars.filter(c=>c.model==='cop').length+' of '+AMB.cars.length);
    let red=0; const prev=new Map(); for(let k=0;k<600;k++){ frame(); for(const L of AMB.loops) for(const c of L.cars){ const ps=prev.get(c); if(ps!=null) for(const st of L.stops){ const a0=((st.s-ps)%L.len+L.len)%L.len, a1=((st.s-c.s)%L.len+L.len)%L.len; if(a0<5&&a1>L.len-5&&ambLight(st.axis,st.off)===2) red++; } prev.set(c,c.s); } }
    log('downtown 20 s: cars crossing a stop line on red '+red); if(red>3) log('ERR downtown cars running reds');
    log('DONE');
  });
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
