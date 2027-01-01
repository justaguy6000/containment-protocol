<script>
/* no car may end up inside the institute (or any building) by itself; a raid isn't won for you; taxi and gun store while wanted */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; VIDEO.crowd=0; const die=damagePlayer; damagePlayer=()=>{}; loop=()=>{};
  const log=m=>console.log('T '+m), seen=new Set(), inLab=V=>V.x>-33&&V.x<33&&V.z>-36&&V.z<24; let bad=0;
  const scan=n=>{ for(const V of VEH) if(!V.gone&&!V.player&&inLab(V)){ const k=n+V.type+['arr','pursuer','traffic','chauf','patrol','arrive','parked'].filter(f=>V[f]); if(!seen.has(k)){ seen.add(k); bad++; log('ERR car inside the lab: '+k+' at '+V.x.toFixed(0)+','+V.z.toFixed(0)); } } };
  const run=(s,n,f)=>{ for(let i=0;i<s*20;i++){ G.paused=false; if(f) f(i); step(1/20); if(i%5===0){ worldTick(.25); scan(n); } } };
  P.x=0;P.z=0;P.y=0; run(5,'start');
  /* police called to you while you are inside */
  P.hp=100; WANTED.lastPos=[2,-6]; WANTED.stars=3; WANTED.hot=true; depotReset(); arriveRogueCops(); run(75,'called in',()=>{P.x=2;P.z=-6;P.y=0;}); log('police called in: cars at the kerb '+VEH.filter(V=>V.depot&&!V.gone).map(V=>V.x.toFixed(0)+','+V.z.toFixed(0)).join(' '));
  { const C=VEH.filter(V=>V.depot&&!V.gone); for(let i=0;i<C.length;i++) for(let j=i+1;j<C.length;j++) if(Math.hypot(C[i].x-C[j].x,C[i].z-C[j].z)<4.5) log('ERR police cars parked in each other'); if(C.length<3) log('ERR only '+C.length+' came'); }
  Object.assign(WANTED,{stars:0,hot:false,cold:false}); for(const a of ACTORS) if(a.spawned) removeActor(a);
  { const q=[[0,0],[675,70],[90,570],[20,-30]].map(([x,z])=>kerbFor(x,z)); log('kerbs '+JSON.stringify(q)); if(q.some(([x,z])=>pointSolid(x,.8,z))) log('ERR a kerb is inside something'); }
  WANTED.stars=5; WANTED.hot=true; let sold=false; const oa=openArmory; openArmory=()=>{sold=true;}; SERVICES.gunstore({}); openArmory=oa; log((sold?'ok ':'ERR ')+'gun store sells to a wanted player'); WANTED.stars=0; WANTED.hot=false;
  log('DONE');
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
