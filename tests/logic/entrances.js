<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,4).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  setInterval(()=>{G.paused=false; $('pause').hidden=true;},40);
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  // every building: did it get a door, a renovation hoarding, or nothing?
  const out={door:0,hoard:0,hoardNone:0,tower:0}, seen=new Set(), bare=[], shops=[], regs=[];
  const _me=makeEntrance; makeEntrance=function(b,f,u){ out.door++; regs.push(b); return _me.apply(this,arguments); };
  const _hf=hoardFront; hoardFront=function(b){ const n=BOXES.length; const r=_hf.apply(this,arguments); if(BOXES.length>n) out.hoard++; else { out.hoardNone++; bare.push('reg '+((b.x0+b.x1)/2).toFixed(0)+','+((b.z0+b.z1)/2).toFixed(0)+' '+(b.x1-b.x0).toFixed(0)+'x'+(b.z1-b.z0).toFixed(0)); } regs.push(b); return r; };
  const _rb=registerBuilding; registerBuilding=function(x0,z0,x1,z1){ regs.push({x0,z0,x1,z1}); return _rb.apply(this,arguments); };
  const _ms=makeShop; makeShop=function(t,x0,z0,x1,z1){ shops.push({x0,z0,x1,z1}); return _ms.apply(this,arguments); };
  const inside=(B,r,m)=>B.x0>=r.x0-m&&B.x1<=r.x1+m&&B.z0>=r.z0-m&&B.z1<=r.z1+m;
  for(let x=-330;x<=900;x+=110) for(let z=-330;z<=900;z+=110){ P.x=x; P.z=z; run(45);
    for(const B of BOXES){ const w=B.x1-B.x0,d=B.z1-B.z0; if(w<6||d<6||B.y1-B.y0<5||B.y0>1||B.off) continue; const k=Math.round(B.x0)+','+Math.round(B.z0); if(seen.has(k)) continue; seen.add(k);
      if(regs.some(r=>inside(B,r,1.5))||shops.some(r=>inside(B,r,1.5))) continue; if(TOWERS.some(t=>Math.abs(t[0]-(B.x0+B.x1)/2)<30&&Math.abs(t[1]-(B.z0+B.z1)/2)<30)) { out.tower++; continue; }
      bare.push('box '+((B.x0+B.x1)/2).toFixed(0)+','+((B.z0+B.z1)/2).toFixed(0)+' '+w.toFixed(0)+'x'+d.toFixed(0)+'x'+(B.y1-B.y0).toFixed(0)); } }
  log('doors '+out.door+' hoarded '+out.hoard+' registered-but-bare '+out.hoardNone+' tower parts '+out.tower+' unregistered big solids '+(bare.length-out.hoardNone));
  log('BARE '+bare.slice(0,80).join(' | '));
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
