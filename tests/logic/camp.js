<script>
/* the checkpoint always has its people and its cart, holds off a horde, hides its marker when you arrive; and noise brings the infected */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+l+' '+(e&&e.stack||'').split('\n').slice(1,4).join('|'));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 renderer.render=()=>{}; COMPOSER=null; $('pname').value='T'; VIDEO.crowd=0; startGame(); loop=()=>{}; G.paused=false; const realSave=saveGame; saveGame=()=>{};
 const log=m=>console.log('T '+m), ok=(c,m)=>c?log('ok '+m):console.log('ERR '+m), run=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);worldTick(1/30);step(1/30);}}, wait=(c,f,n=0)=>{ if(c()||n>400) return f(); run(2); setTimeout(()=>wait(c,f,n+1),40); };
 const shown=o=>{ for(let p=o;p;p=p.parent){ if(!p.visible) return false; if(p===scene) return true; } return false; };
 const whole=t=>{ const V=CART.V; ok(CPG.people.length===11&&CPG.people.every(a=>!a.gone&&shown(a.m.g)&&canChat(a))&&CPG.guards.length===3&&AFTER.sgt===CPG.people.find(a=>a.cast==='okafor'),t+': everyone is there'); ok(V&&!V.gone&&shown(V.g)&&VEH.includes(V)&&Math.hypot(V.x-cartSpot()[0],V.z-cartSpot()[1])<1,t+': the golf cart is there'); };
 const mark=()=>objectiveMarks().some(m=>/checkpoint/i.test(m[2])), beam=()=>!!(CPMARK.g&&CPMARK.g.visible);
 /* loaded from a save made out on the mission */
 const S0=(()=>{ AFTER.phase='mission'; AFTER.kit={id:'akm',side:'g17',mags:6}; P.x=420; P.z=450; localStorage.removeItem('cp_save'); realSave('auto'); const S=readSave(); AFTER.phase=null; AFTER.kit=null; return S; })(); applySave(S0);
 wait(()=>AFTER.phase==='mission'&&ASSETS.inf&&Object.keys(ASSETS.inf).length>=6,()=>{ try{ AFTER.spawnT=1e9; FALLS.t=1e9; run(40); log('loaded at '+P.x.toFixed(0)+','+P.z.toFixed(0)); placePlayer(460,450,0); run(5); ok(mark()&&beam(),'marker shows from 76 m away'); whole('loaded save');
  placePlayer(374,450,0); run(5); ok(!mark()&&!beam(),'marker gone at the checkpoint'); placePlayer(410,450,0); run(5); ok(!mark(),'still gone just outside'); placePlayer(460,450,0); run(5); ok(mark()&&beam(),'back once you have left');
  /* the gate open, a horde, and you standing just inside it */
  for(const px of [381,378]){ infClear(); placePlayer(px,450,0); P.hp=100; let in_=0,hurt=0; const rd=damagePlayer; damagePlayer=()=>{hurt++;}; for(let i=0;i<14;i++){ const q=spawnInfected(i%3?'normal':'runner',396+i*1.5,444+i%8*1.5,0); if(q){ q.alerted=40; q.state='chase'; } } run(540,()=>{ AFTER.spawnT=1e9; if(AFTER.inf.some(q=>q.alive&&q.x<AFTER_CP.x)) in_++; }); damagePlayer=rd; ok(!in_&&!hurt&&!AFTER.grabbed&&P.alive,'horde at the open gate, you at '+px+': frames inside '+in_+', hits '+hurt); ok(!AFTER.inf.some(q=>q.alive&&q.x<430),'all shot'); }
  /* the cart left behind comes back */
  const V=CART.V; V.x=560; V.z=450; placeVehicle(V); placePlayer(374,450,0); run(45); whole('cart left downtown');
  /* quiet against loud */
  const hold=(k,n)=>{ infClear(); AFTER.spawnT=0; let sum=0; placePlayer(560,360,0); run(n,i=>{ P.hp=100; P.x=560; P.z=360; NOISE.lvl=k; NOISE.hold=9; if(AFTER.grabbed) endGrab(AFTER.grabbed); for(const q of AFTER.inf) q.atkT=9; }); return AFTER.inf.filter(q=>q.alive).length; }; damagePlayer=()=>{};
  const q0=hold(0,500), q1=hold(1,500); log('setting '+infectedCap()+': silent '+q0+', loud '+q1); ok(q0<=noiseCap.call(null,0)+Math.ceil(infectedCap()*.25)&&q1>=q0*2.5&&q1>5,'noise brings more of them');
  NOISE.lvl=0; NOISE.hold=0; for(let i=0;i<10;i++){ G.lastShot=[P.x,P.z,G.time]; run(2); } const peak=NOISE.lvl; ok(peak>.7,'ten shots: '+peak.toFixed(2)); run(30*26,()=>{ if(AFTER.grabbed) endGrab(AFTER.grabbed); P.hp=100; }); ok(NOISE.lvl<.05,'quiet again after 26 s: '+NOISE.lvl.toFixed(2));
  /* begun again in the same session (this used to empty the camp for good) */
  AFTER.phase='blast'; aftermathWake(); wait(()=>AFTER.phase==='hospital'&&INTERIOR.on,()=>{ try{ run(5); ok(!AFTER.kit,'started over'); closeUI(); AFTER.briefed=true; exitInteriorNow(); placePlayer(374,450,0); run(40); whole('second time'); placePlayer(CPG.desk[0],CPG.desk[1]+2,0); P.yaw=0; run(3); const it=findInteract(); ok(it&&/Okafor/.test((it.dyn?it.dyn():it.label)||''),'Okafor will suit you up: '+(it&&(it.dyn?it.dyn():it.label))); localStorage.removeItem('cp_save'); }catch(e){ console.log('ERR '+e.stack); } console.log('DONE'); });
 }catch(e){ console.log('ERR '+e.stack.replace(/\n/g,'|')); console.log('DONE'); } });
};
setTimeout(__go,500);
</script>
