<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.crowd=1; VIDEO.render=4; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), run=n=>{for(let i=0;i<n;i++)step(1/30);};
  P.x=621; P.z=600; P.y=0; for(let n=0;n<300 && wantedUnits(P.x,P.z).length;n++) worldTick(.3);
  log('downtown real traffic '+TRAFFIC.filter(V=>V.x>400&&V.z>400).length+' (expect 0 — ambient takes over)');
  const wait=(cond,cb,n=0)=>{ run(3); if(cond()||n>400) cb(n); else setTimeout(()=>wait(cond,cb,n+1),50); };
  wait(()=>AMB.state>=3,(n)=>{
    log('ambient state '+AMB.state+' after '+n+' polls; lod '+Object.keys(AMB.lod).length+' loops '+AMB.loops.length+' cars '+AMB.cars.length+' peds '+AMB.peds.length+' chars '+AMB.chars.join(','));
    const overl=()=>{ let o=0; for(const L of AMB.loops){ const n=L.cars.length; for(let i=0;i<n&&n>1;i++){ const c=L.cars[i],d=L.cars[(i+1)%n]; const g=((d.s-c.s)%L.len+L.len)%L.len-(c.len+d.len)/2; if(g<-.05) o++; } } return o; };
    log('overlaps at start '+overl());
    const t0=performance.now(); run(600); const ms=(performance.now()-t0)/600;
    const vs=AMB.cars.map(c=>c.v), moving=vs.filter(v=>v>3).length, stopped=vs.filter(v=>v<.3).length;
    AMB.dead0=AMB.peds.filter(p=>p.dead).length; log('after 20 s: overlaps '+overl()+' moving '+moving+' stopped '+stopped+' avg v '+(vs.reduce((a,b)=>a+b,0)/vs.length).toFixed(1)+' ms/step '+ms.toFixed(1));
    // stopped cars should mostly be waiting at a red (or queued behind someone who is)
    let atRed=0; for(const L of AMB.loops) for(const c of L.cars) if(c.v<.3) for(const st of L.stops){ const d=((st.s-c.s)%L.len+L.len)%L.len-c.len/2; if(d>=-.6&&d<3&&ambLight(st.axis,st.off)!==0) atRed++; }
    log('front-of-queue cars at a red/amber '+atRed);
    // junction safety: never cars from both directions inside the same junction (sampled over 10 s)
    let clash=0; for(let k=0;k<300;k++){ step(1/30); ambOccupancy(); for(let i=0;i<256;i++) if(AMB.occ[i]===3) clash++; }
    log('junction clashes (frames x junctions) '+clash);
    log('promoted cars '+AMB.carProm.size+' peds '+AMB.pedProm.size+' ACTORS '+ACTORS.length+' VEH amb '+VEH.filter(V=>V.amb).length);
    const pc=[...AMB.carProm][0]; if(pc){ log('promoted car model '+(pc.V.model&&pc.V.model.name)+' = '+pc.model+' dist '+Math.hypot(pc.x-P.x,pc.z-P.z).toFixed(1)); }
    const pp=[...AMB.pedProm][0]; if(pp){ log('promoted ped avatar '+pp.a.m.name+' = '+AMB.chars[pp.ch]+' dist '+Math.hypot(pp.x-P.x,pp.z-P.z).toFixed(1)+' role '+pp.a.role); }
    // carjack a real one
    if(pc){ const V=pc.V; carjack(V); run(5); log('carjacked: inCar '+P.inCar+' PCAR is it '+(PCAR===V)+' car.dead '+pc.dead+' still promoted '+AMB.carProm.has(pc)+' in loop '+pc.L.cars.includes(pc)); exitCar(); run(5); }
    // shots scare the crowd
    G.lastShot=[P.x,P.z,G.time]; run(3); log('panicking impostors '+AMB.peds.filter(p=>p.panic>0).length);
    // walk away and come back: people go back into the crowd, the pool is reused
    const a0=ACTORS.length; P.x=-200; P.z=-200; run(20); log('away: promoted '+AMB.carProm.size+'+'+AMB.pedProm.size+' visible '+AMB.group.visible);
    P.x=621; P.z=600; for(let n=0;n<300 && wantedUnits(P.x,P.z).length;n++) worldTick(.3); run(30); log('back: promoted '+AMB.carProm.size+'+'+AMB.pedProm.size+' ACTORS '+a0+' -> '+ACTORS.length+' released '+AMB.released.length+' peds lost '+AMB.peds.filter(p=>p.dead).length);
    // crash: hit a promoted car
    const pc2=[...AMB.carProm][0]; if(pc2){ deformCar(pc2.V,0,1,10); run(10); log('crashed: '+pc2.crashed+' v '+pc2.v.toFixed(2)); }
    // density slider
    VIDEO.crowd=.5; run(3); wait(()=>AMB.state>=3,()=>{ log('crowd 50%: cars '+AMB.cars.length+' peds '+AMB.peds.length); run(30); log('overlaps '+overl()); log('DONE'); });
  });
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
