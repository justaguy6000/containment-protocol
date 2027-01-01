<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const T0=performance.now(); const log=m=>console.log('T '+((performance.now()-T0)/1000).toFixed(1)+' '+m);
  window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),30);
  P.x=600; P.z=-5; loop();
  const steps=[];
  const at=(t,f)=>steps.push([t,f]);
  const enter=e=>{ e.act(); setTimeout(()=>{ const E=BLDG.open&&BLDG.open.find(o=>Math.hypot(o.W(0,.75)[0]-e.x,o.W(0,.75)[1]-e.z)<.5)||BLDG.open[BLDG.open.length-1]; if(E&&!INTERIOR.on) enterBuilding(E.T,true); },700); };
  at(4,()=>{ const ents=INTERACTS.filter(i=>i.dyn&&/^Open the door — /.test(i.dyn())).map(i=>Object.assign(i,{label:'Enter '+i.dyn().replace('Open the door — ','')})); log('entrances '+ents.length+' e.g. '+ents.slice(0,4).map(e=>e.label).join(' | '));
    const apt=ents.find(e=>!/LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title/.test(e.label)); window.__off=ents.find(e=>e!==apt&&/LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title/.test(e.label));
    log('apt '+(apt&&apt.label)+' office '+(window.__off&&window.__off.label)); P.x=apt.x; P.z=apt.z; enter(apt); });
  at(8,()=>{ log('inside '+INTERIOR.on+' kind '+(INTERIOR.tower&&INTERIOR.tower.kind)+' floors '+(INTERIOR.tower&&INTERIOR.tower.floors)+' doors '+DOORS.length+' inter '+INTERACTS.length); goFloor(2); });
  at(11,()=>{ const ds=DOORS.filter(d=>d.room&&d.locked); log('floor '+INTERIOR.floor+' locked doors '+ds.length+' styled '+DOORS.filter(d=>d.styled).length+' actors '+ACTORS.filter(a=>!a.gone).length+' lights '+LIGHTPTS.length);
    const d=ds[0]; window.__d=d; P.x=d.x+(d.axis==='x'?0:0); P.z=d.z-Math.sign(d.z-INTERIOR.oz)*1.0; startLockpick(d); });
  at(13,()=>{ const R=G.doorPick; log('picking t='+(R&&R.t.toFixed(1))+' pins '+(R&&R.set)+' crouch '+P.crouch.toFixed(2)+' LPICK vis '+(LPICK&&LPICK.visible)); const pk=setInterval(()=>{ const R=G.doorPick; if(!R){ KEYS.KeyW=false; clearInterval(pk); return; } R.ang=R.ang0=R.sweet; KEYS.KeyW=true; },40); });
  at(19,()=>{ log('after pick: doorPick '+!!G.doorPick+' locked '+__d.locked+' open '+__d.open.toFixed(2)+' broken '+__d.room.st.broken+' stars '+WANTED.stars);
    const ds=DOORS.filter(d=>d.room&&d.locked&&d!==__d); const d=ds[ds.length-1]; window.__d2=d; if(!d){ log('no second locked door — skipping kick'); leaveBuilding(); return; } P.x=d.x; P.z=d.z-Math.sign(d.z-INTERIOR.oz)*1.0; startKick(d); });
  at(23,()=>{ log('after kick: kick '+!!G.kickDoor+' locked '+__d2.locked+' open '+__d2.open.toFixed(2)+' stars '+WANTED.stars); leaveBuilding(); });
  at(26,()=>{ log('outside '+!INTERIOR.on+' pos '+P.x.toFixed(1)+','+P.z.toFixed(1)+' cityvis '+Object.values(DIST.built).filter(r=>r.group.visible).length); const o=window.__off; if(o){P.x=o.x;P.z=o.z;enter(o);} });
  at(30,()=>{ log('office inside '+INTERIOR.on+' kind '+(INTERIOR.tower&&INTERIOR.tower.kind)); goFloor(2); });
  at(33,()=>{ log('office floor actors '+ACTORS.filter(a=>!a.gone&&a.sit).length+' locked '+DOORS.filter(d=>d.locked).length+' inter '+INTERACTS.filter(i=>/desk|safe|Water/.test(i.label||'')).length); exitInteriorNow(); log('DONE'); });
  let i=0; const tk=setInterval(()=>{ const t=(performance.now()-T0)/1000; while(i<steps.length&&t>=steps[i][0]){ try{steps[i][1]();}catch(e){log('ERRS '+e.stack.slice(0,300));} i++; } if(i>=steps.length) clearInterval(tk); },100);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
