<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const log=m=>console.log('T '+m);
  log('veh models '+Object.keys(ASSETS.veh||{}).join(','));
  for (const k in ASSETS.veh) { const M=ASSETS.veh[k]; log(` ${k}: parts ${M.parts.length} paint ${M.parts.some(p=>p.paint)} wheels ${M.wheels.length} len ${M.len.toFixed(2)} h ${M.height.toFixed(2)} eye ${M.eye.x.toFixed(2)},${M.eye.y.toFixed(2)},${M.eye.z.toFixed(2)} tris ${M.parts.reduce((a,p)=>a+p.geo.attributes.position.count/3,0)|0}`); }
  const V=makeVehicle('sedan',0xb32d2a); log('sedan model '+(V.model&&V.model.name)+' hi '+V.hiParts.length+' lo '+V.loParts.length+' wheels '+V.wheels.length+' near '+V.near);
  V.x=10;V.z=40;placeVehicle(V); deformCar(V,0,1,15); log('deform ok dmg '+V.dmg+' dg meshes '+V.g.children.filter(o=>o.userData.dg).length);
  const C=makeVehicle('police'); log('police model '+(C.model&&C.model.name)+' bar '+C.bar.length+' barParts '+C.g.children.filter(o=>o.userData.barPart).length);
  log('PCAR model '+(PCAR.model&&PCAR.model.name)+' eye '+JSON.stringify(driverEye(PCAR)));
  P.x=PCAR.x+1;P.z=PCAR.z; enterCar(); for(let i=0;i<10;i++) step(1/30); log('in car cam y '+camera.position.y.toFixed(2)+' cockpit stub '+!!PCAR.cockpit);
  exitCar(); for(let i=0;i<5;i++) step(1/30);
  P.x=600;P.z=-5; districtTick(); for(let i=0;i<20;i++) step(1/30);
  log('showroom slots '+SHOWROOM.slots.length+' static near '+STATIC_CARS.filter(s=>Math.hypot(s.x-P.x,s.z-P.z)<32).length+' traffic with model '+TRAFFIC.filter(t=>t.model).length+'/'+TRAFFIC.length+' near '+TRAFFIC.filter(t=>t.near).length);
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
