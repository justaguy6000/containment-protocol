<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true;
  const log=m=>console.log('T '+m);
  log('guns '+Object.keys(ASSETS.guns||{}).length);
  for (const id of GUN_FILES) { const M=ASSETS.guns[id]; const i=gunModel(id); log(`${id}: len ${M.len.toFixed(2)} bore ${M.boreY.toFixed(3)} sight ${M.sightY.toFixed(3)} parts ${M.parts.length} real ${!!i.real} sight ${i.sight.toFixed(3)} muzzle ${i.muzzle.map(v=>v.toFixed(2))}`); }
  G.prim='akm'; switchWeapon('prim'); for(let i=0;i<20;i++) step(1/30); log('viewmodel real '+!!(VMINFO&&VMINFO.real));
  setTimeout(()=>{ log('semi '+!!ASSETS.semi+' parts '+(ASSETS.semi&&ASSETS.semi.length)); log('DONE'); },15000);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
