<script>
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null;
  setTimeout(()=>{ const out=[]; for(const k in ASSETS.props){ const P_=ASSETS.props[k]; let t=0; const names=new Set(); for(const p of P_.parts){ const g=p.geo; t+=(g.index?g.index.count:g.attributes.position.count)/3; names.add(p.mat.name); } out.push([t,k,[...names].join('+').slice(0,40)]); }
    out.sort((a,b)=>b[0]-a[0]).slice(0,15).forEach(o=>console.log('T prop '+o[1]+' tris '+o[0]+' mats '+o[2]));
    const fileOf=k=>(typeof PROP_FILES!=='undefined'&&PROP_FILES[k])||(typeof INTERIOR_PROPS!=='undefined'&&INTERIOR_PROPS[k]); out.filter(o=>/tripo/.test(o[2])).forEach(o=>console.log('T TRIPO '+o[1]+' file '+JSON.stringify(fileOf(o[1]))));
    console.log('DONE'); },9000);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
