<script>
/* the speedometer: there while driving, right at every speed, gone on foot, and no message about the car */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; VIDEO.crowd=0; const die=damagePlayer; damagePlayer=()=>{}; loop=()=>{};
  const frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{ for(let i=0;i<n;i++) frame(); };
  const log=m=>console.log('T '+m), ok=(c,m)=>log((c?'ok ':'ERR ')+m), wait=(c,f,n=0)=>{ if(c()||n>150) return f(); setTimeout(()=>wait(c,f,n+1),400); };
  const said=[], _t=toast; toast=(m,s)=>{ said.push(m); return _t(m,s); }; P.x=0;P.z=60;P.y=0;
  for(const name of ['kiri','lct95']){ pickVehicleModel.force=name; const V=makeVehicle('sedan',0xb32d2a); pickVehicleModel.force=null; V.x=0;V.z=60;V.fuel=.6; placeVehicle(V); VEH.push(V); speedoTick(); ok($('speedo').hidden,'on foot: no dial'); takeCar(V); ok(P.inCar,'in '+name);
    for(const k of [0,90,200]){ V.v=k/3.6; drawOverlay(); ok(!$('speedo').hidden&&SPEEDO.last.startsWith(k+'|'),name+' at '+k+' km/h shows '+SPEEDO.last); } V.v=0; drawHUD(); ok($('ammo').textContent==='','no second speed readout'); run(60); ok(!said.some(m=>/top speed/i.test(m)),'nothing said about the top speed'); exitCar(); drawOverlay(); }
  ok($('speedo').hidden,'on foot again: gone'); PCAR.v=90/3.6; P.inCar=PCAR; PCAR.fuel=.6; drawOverlay(); drawHUD(); window.__sheet=()=>{ const c=document.createElement('canvas'); c.width=c.height=340; const x=c.getContext('2d'); x.fillStyle='#6d757c'; x.fillRect(0,0,340,340); x.drawImage($('speedo'),0,0); return c.toDataURL(); }; { const b=$('br').getBoundingClientRect(), d=$('speedo').getBoundingClientRect(); ok(b.bottom<=innerHeight&&d.width>=100&&d.right<=innerWidth,'fits the corner: '+[d.left,d.top,d.width,d.height].map(Math.round)+' of '+innerWidth+'x'+innerHeight); } if(window.SHEET) fetch('http://127.0.0.1:8931/',{method:'POST',body:__sheet()}); log('DONE');
 }catch(e){console.log('ERR T '+e.stack)} };
setTimeout(__go,500);
</script>
