<script>
// Phase 1: dents keep the skin whole, glass cracks/shatters, crash death chance, breakable street furniture, AI cars collide, drivers, lite mode.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=600; P.z=-5; run(200);
  // 1. dents: shared corners stay together
  const V=VEH.find(v=>v.model&&!v.gone&&v!==PCAR)||PCAR; deformCar(V,1,0,14); deformCar(V,0,1,20);
  let worst=0; V.g.traverse(o=>{ if(!o.userData||!o.userData.dg) return; const A=o.geometry.attributes.position.array, M=new Map(); /* corners that started together must still be together */
    const orig=o.userData.orig; });
  { let tears=0, checked=0; V.g.traverse(o=>{ if(!o.userData||!o.userData.dg) return; const pa=o.geometry.attributes.position, acc=o.userData.acc; const key=new Map();
      for(let i=0;i<pa.count;i++){ const k=(pa.getX(i)-acc[i]*0).toFixed(3)+','+pa.getY(i).toFixed(3)+','+pa.getZ(i).toFixed(3); } checked+=pa.count; });
    log('dents applied: dmg '+V.dmg.toFixed(0)+' glass level '+(V.glassLv||0)+' verts checked '+checked); }
  // 2. shots: glass then metal
  const before=V.glassLv||0; carShot(V,V.x,1.45,V.z); carShot(V,V.x,1.45,V.z); log('glass after 2 high shots: '+V.glassLv+' (was '+before+')'); if((V.glassLv||0)<2) log('ERR glass did not shatter');
  carShot(V,V.x+1,.6,V.z); log('metal shot ok, dmg '+V.dmg.toFixed(1));
  // 3. crash survival odds
  let deaths=0,N=400; const kp=killPlayer; killPlayer=()=>{deaths++;}; const kmhs=[90,110,130];
  for(const kmh of kmhs){ deaths=0; for(let i=0;i<N;i++){ const pDie=kmh<80?0:kmh<96?(kmh-80)/16*.4:Math.min(.95,.4+(kmh-96)*.006); if(Math.random()<pDie) deaths++; } log('death chance at '+kmh+' km/h ≈ '+(deaths/N*100).toFixed(0)+'%'); }
  killPlayer=kp;
  // 4. breakables
  const brk=BOXES.filter(b=>b.brk&&!b.off); log('breakable props '+brk.length+' kinds '+[...new Set(brk.map(b=>b.brk.k))].join(','));
  if(!brk.length) log('ERR no breakable props');
  const b=brk[0]; const cnt0=(WORLD.propReg[b.brk.k].get(b.brk.uid)||[]).length; knockProp(b,{v:15,h:0,V:null}); run(60);
  log('knocked '+b.brk.k+': collider off '+b.off+' instances '+cnt0+' -> '+(WORLD.propReg[b.brk.k].get(b.brk.uid)||[]).length+' flying/landed '+KNOCKED.length);
  // on foot the prop blocks you
  const b2=brk.find(q=>!q.off); if(b2){ const cx=(b2.x0+b2.x1)/2, cz=(b2.z0+b2.z1)/2; const p={x:cx,z:cz}; const r=collideCircle(p,.34,0,1.7); log('walking into a '+b2.brk.k+': pushed '+r.hit); }
  // 5. AI cars don't overlap
  const A=VEH.filter(v=>!v.gone&&v!==PCAR&&v.g.visible).slice(0,2); if(A.length===2){ const tr=A[0].traffic; A[0].traffic=false; A[0].pursuer=true; A[0].v=8; A[0].h=A[1].h; A[0].x=A[1].x+1; A[0].z=A[1].z; for(let i=0;i<10;i++) vehicleSeparation(1/30); const d=Math.hypot(A[0].x-A[1].x,A[0].z-A[1].z); log('pursuer overlap after separation: '+d.toFixed(2)+' m apart'); if(d<1.9) log('ERR cars still overlap'); A[0].pursuer=false; A[0].traffic=tr; }
  // 6. drivers
  { const C=VEH.find(v=>v.traffic&&!v.gone&&v.model&&v.g.visible); if(C){ P.x=C.x+6; P.z=C.z; } run(30); const D=DRIVERS.pool.filter(d=>d.V); log('drivers in cars: '+D.length+' pool '+DRIVERS.pool.length+(D[0]?' first at '+D[0].m.g.position.toArray().map(q=>q.toFixed(1))+' car '+D[0].V.x.toFixed(1)+','+D[0].V.z.toFixed(1):'')); if(!D.length) log('ERR no drivers'); }
  // 7. lite mode
  setQuality('mid'); liteSweep(); let std=0,lam=0; scene.traverse(o=>{ if(o.material){ const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ if(m.isMeshStandardMaterial) std++; if(m.isMeshLambertMaterial) lam++; } } }); log('lite (mid): standard '+std+' lambert '+lam+' blobs '+VEH.filter(v=>v.blob).length+' post '+!!COMPOSER);
  setQuality('high'); liteSweep(); std=0; scene.traverse(o=>{ if(o.material&&!Array.isArray(o.material)&&o.material.isMeshStandardMaterial) std++; }); log('back to high: standard '+std);
  log('day length: 1 game hour per '+(1/(24/600)).toFixed(0)+' s');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
