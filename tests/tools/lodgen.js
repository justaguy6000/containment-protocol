<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 const out=document.createElement('pre'); out.id='lodout'; document.body.appendChild(out);
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null;
  defineUnits(); const R={}, keep=new Set(['#5d6166','#4a4f55','#7d7a72']);
  for (const u of WORLD.units) { const m0=MAPR.length; LOD_REC=[]; buildUnit(u); const boxes=LOD_REC; LOD_REC=null;
    const D=R[u.d]||(R[u.d]={boxes:[],flat:[]}); D.boxes.push(...boxes); D.flat.push(...MAPR.slice(m0).filter(r=>keep.has(r[4])).map(r=>[+r[0].toFixed(1),+r[1].toFixed(1),+r[2].toFixed(1),+r[3].toFixed(1),r[4]])); unloadDistrict(u.id); }
  out.textContent='LOD '+JSON.stringify(R)+'\nDONE';
 }catch(e){ out.textContent='ERR '+e.stack; } };
setTimeout(__go,500);
</script>
