<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const _ce=console.error; console.error=(...a)=>console.log('ERR console.error '+a.map(x=>x&&x.stack||String(x)).join(' ').replace(/\n/g,' | ').slice(0,600));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{}; VIDEO.crowd=0;
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  P.x=675; P.z=70; for(let i=0;i<300 && wantedUnits(675,70).length;i++) worldTick(.3); run(60);
  log('units near built: '+Object.keys(DIST.built).filter(k=>/stores/.test(k)).length+' store block built '+!!DIST.built['stores|b675,90']+' BEH shops '+BEH.shops.length+' floor y here '+floorY(675,70,0).toFixed(2));
  const s=BEH.shops[0]; if(s){ shopTick.t=0; shopTick(1); run(30); log('active '+s.active+' npcs '+s.npcs.length+' shoppers '+(s.shoppers||[]).length+' lanes '+s.lanes.length);
    const a=(s.shoppers||[])[0]; if(a){ const st=[]; for(let i=0;i<30;i++){ frame(); st.push(a.m.cur||a.m.state||'?'); } log('shopper moveSpd '+a.moveSpd.toFixed(2)+' anim states '+[...new Set(st)].join(',')+' pos '+a.x.toFixed(1)+','+a.z.toFixed(1)); } }
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
