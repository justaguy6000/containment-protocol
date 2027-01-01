<script>
/* the taxi with real traffic on the streets, from several places, wanted and not */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.crowd=1; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; loop=()=>{}; G.money=50000;
  const log=m=>console.log('T '+m), ok=(c,m)=>log((c?'ok ':'ERR ')+m), run=(s,f)=>{ for(let i=0;i<s*20;i++){ G.paused=false; G.suvT=0; if(f&&f()) return i/20; step(1/20); if(i%5===0) worldTick(.25); } return f?-1:s; };
  const spots=/*SPOTS*/[['lab front',0,47,0],['lab inside',0,10,0],['Mercy General',180,452,0],['BEH',675,54,0],['downtown',585,549,2],['lab street',-95,100,3]];
  for(const [n,x,z,st] of spots){ P.inCar=null; P.x=x; P.z=z; P.y=0; for(let i=0;i<200&&wantedUnits(x,z).length;i++) worldTick(.3); WANTED.stars=st; WANTED.hot=st>0; P.hp=100;
    run(1); CAB.on=null; callTaxi(); if(!CAB.on){ ok(false,n+': refused'); continue; } const V=CAB.on.D.V; const t=run(100,()=>{ P.x=x;P.z=z; WANTED.stars=st; G.arrest=null; return !CAB.on||CAB.on.st==='wait'; });
    const d=Math.hypot(V.x-x,V.z-z); ok(CAB.on&&t>=0&&t<75,n+' ('+st+' stars): '+(t<0?'never came, '+d.toFixed(0)+' m away, v '+(V.v||0).toFixed(1):'came in '+t.toFixed(0)+' s, '+d.toFixed(0)+' m from you'));
    if(CAB.on&&t>=0){ P.x=V.x+2.4; P.z=V.z; const near=cabNear(); ok(near,n+': can get in'); if(near){ cabIn(); phonePick(495,459); cabGo(PHONE.pick.x,PHONE.pick.z,PHONE.pick.name); const D=CAB.on.D, s0=D.s; run(12); ok(D.s-s0>50,n+': riding, '+(D.s-s0).toFixed(0)+' m in 12 s'); if(CAB.ride) cabOut('early'); } }
    for(const D of CHAUF_OUT.splice(0)) chaufGone(D); if(CAB.on){ chaufGone(CAB.on.D); CAB.on=null; } }
  WANTED.stars=4; callTaxi(); ok(!CAB.on,'four stars: no taxi'); WANTED.stars=0; log('DONE');
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
