<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.crowd=0; startGame(); COMPOSER=null; loop=()=>{}; G.paused=false; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), bad=m=>console.log('ERR '+m);
  const settle=(x,z)=>{ P.x=x; P.z=z; P.y=0; for(let n=0;n<400&&wantedUnits(x,z).length;n++) worldTick(.3); };
  settle(620,620); for(let i=0;i<20;i++) step(1/30);
  const by=k=>BBOARD.list.filter(b=>b.kind===k), down=b=>districtAt(b.x,b.z)==='downtown'&&b.x<940;
  const hw=by('pole').filter(b=>b.x>1000); log('boards: highway '+hw.length+', downtown poles '+by('pole').filter(down).length+', roofs '+by('roof').length+', kiosks '+by('kiosk').length);
  if(hw.length!==HWY_BOARDS.length+1) bad('highway boards missing'); if(!by('pole').filter(down).length||!by('roof').length||!by('kiosk').length) bad('a kind of downtown board is missing');
  /* nothing hangs over the carriageway, and every column has clear ground */
  let over=0; for(const b of BOXES) if(b.x0<HWY.x1+.5&&b.x1>HWY.x1&&b.y0>HWY.y+1.5&&b.z0>HWY.z0&&b.z1<HWY.z1&&b.x1>HWY.x1+3) over++; if(over) bad('something hangs over the highway '+over);
  for(const q of BBOARD.list) if(q.kind!=='roof'){ const r=q.kind==='pole'?.5:.25, hit=BOXES.filter(b=>!b.off&&b.x0<q.x+r&&b.x1>q.x-r&&b.z0<q.z+r&&b.z1>q.z-r&&b.y0<2&&b.y1>.3); if(hit.length>1&&hit.some(b=>b.x1-b.x0>3||b.z1-b.z0>3)) bad(q.kind+' at '+q.x.toFixed(0)+','+q.z.toFixed(0)+' stands in a building or a car'); }
  /* roof boards stand on something: a solid ends right under them */
  for(const q of by('roof')) if(!BOXES.some(b=>b.x0<q.x&&b.x1>q.x&&b.z0<q.z&&b.z1>q.z&&Math.abs(b.y1-(q.y-1.25))<.4)) bad('roof board floating at '+q.x.toFixed(0)+','+q.z.toFixed(0));
  /* the seeded city is the same with and without them */
  { const id=Object.keys(DIST.built).filter(k=>k.startsWith('downtown|')&&BBOARD.list.some(q=>q.kind==='roof'&&DIST.built[k].group.children.length&&BOXES.some(b=>b.dist===k&&b.x0<q.x&&b.x1>q.x&&b.z0<q.z&&b.z1>q.z)))[0]; log('unit compared: '+id);
    if(id){ const seq=on=>{ const rnd=seeded(77), keep=Math.random; Math.random=rnd; const g=new THREE.Group(), prev=scene; scene=g; const n=BOXES.length; try{ if(on){ shopRoofBoard(600,8,500.5,20,18); for(let i=0;i<40;i++) shopRoofBoard(600+i*31,8,500,20,18); cornerBoard(600,600,9.5); blockKiosks(600,600); } const v=[Math.random(),Math.random()].join(); BATCH.clear(); return v; } finally{ Math.random=keep; scene=prev; while(BOXES.length>n) BOXES[BOXES.length-1].off=true, BOXES.pop(); BBOARD.list=BBOARD.list.filter(b=>b.y!==8+1.25); } };
      const a=seq(false), b=seq(true); if(a!==b) bad('building a board shifts the seeded layout'); else log('seeded layout untouched'); } }
  /* night: the ads and their lamps light up; day: off */
  SKY.h=23; skyTick(.01); billboardTick(); const nt=BBOARD.mats.ad.emissiveIntensity; SKY.h=12; skyTick(.01); billboardTick(); const dy=BBOARD.mats.ad.emissiveIntensity; log('ad light night '+nt.toFixed(2)+' day '+dy.toFixed(2)); if(nt<.3||dy>.01) bad('billboard lights');
  let tr=0,ms=0; scene.traverse(o=>{ if(o.isMesh&&BBOARD.mats&&Object.values(BBOARD.mats).includes(o.material)){ ms++; const p=o.geometry.attributes.position; tr+=p.count/3; for(let i=0;i<p.array.length;i+=97) if(!(Math.abs(p.array[i])<1e5)) { bad('NaN in a board'); break; } } }); log('billboard meshes '+ms+', triangles '+Math.round(tr));
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack.replace(/\n/g,' | '))} };
setTimeout(__go,300);
</script>
