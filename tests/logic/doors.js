<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c+' '+(e&&e.stack||'').split('\n').slice(1,5).join(' | '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null; $('pname').value='Tester'; VIDEO.render=3; VIDEO.crowd=.1; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; loop=()=>{};
  const log=m=>console.log('T '+m), ok=(c,m)=>log((c?'ok ':'ERR ')+m), frame=()=>{ worldTick(1/30); step(1/30); G.paused=false; }, run=s=>{ for(let i=0;i<s*30;i++) frame(); }, until=(f,s)=>{ for(let i=0;i<s*30;i++){ if(f()) return true; frame(); } return !!f(); };
  const go=(x,z)=>{ P.x=x; P.z=z; P.y=0; for(let n=0;n<300&&wantedUnits(x,z).length;n++) worldTick(.3); run(.5); };
  damagePlayer=()=>{}; go(600,-5); G.phase='free';
  const src=DOORS.filter(d=>d.swing&&!d.auto&&!d.heavy&&!d.level&&d.panels.length); ok(src.length,'swinging doors '+src.length); const near=src.filter(d=>!d.locked), D0=near[0]; const face=(d,dist)=>{ P.y=0; if(d.axis==='x'){ P.x=d.x; P.z=d.z+dist; P.yaw=0; } else { P.x=d.x+dist; P.z=d.z; P.yaw=Math.PI/2; } P.vy=0; };
  const shut=d=>{ d.locked=false; d.target=0; d.hold=0; d.open=0; d.ang=0; d.vel=0; d._o=0; d.burst=false; DOORU.on=false; updateDoorMesh(d); };
  shut(D0); face(D0,1.1); doorUse(D0); run(.15); ok(!(D0.open>.05),'waits for the hand'); run(.9); ok(D0.open>.5,'opens by hand '+D0.open.toFixed(2)+' ang '+(+D0.ang).toFixed(2)); ok(Math.sign(D0.ang)!==0&&Math.abs(D0.ang)<=1.75,'angle in range');
  shut(D0); face(D0,1.0); startKick(D0); let t=0; const hit=until(()=>D0.open>.5,1); ok(hit,'kick opens it'); run(1); ok(!G.kickDoor,'kick over');
  shut(D0); D0.locked=true; face(D0,1.0); startLockpick(D0); run(.6); ok(G.doorPick,'picking'); const R=G.doorPick; R.ang=R.sweet>0?-1.2:1.2; R.ang0=null; KEYS.KeyW=true; ok(until(()=>R.snaps>0,6),'forcing the wrong spot snaps the pick'); KEYS.KeyW=false; run(1.3); R.ang=R.sweet; R.ang0=null; KEYS.KeyW=true; ok(until(()=>!G.doorPick,5),'sweet spot turns the lock'); KEYS.KeyW=false; ok(!D0.locked,'unlocked'); run(.5); ok(Math.abs(D0.ang)>.05&&Math.abs(D0.ang)<.6,'ajar '+(+D0.ang).toFixed(2));
  /* gun finish follows the light */
  { G.prim='m4'; G.cur='prim'; G.owned.add('m4'); refill('m4'); setViewWeapon('m4'); const at=(h,cl)=>{ const r0={}; for(let i=0;i<120;i++){ SKY.h=h; SKY.cloud=SKY.tc=cl; SKY.rain=SKY.tr=0; step(1/30); G.paused=false; } let c=0,r=0,n=0; vmScene.traverse(o=>{ const m=o.material; if(m&&m.userData&&m.userData.own&&!m.transparent){ c+=m.color.r; r+=m.roughness; n++; } }); return [GUNL.lv,c/n,r/n]; }; P.x=600; P.z=-60; P.y=0; const a=at(12,0), b=at(12,1), c=at(0,0); log('gun light noon '+a.map(v=>v.toFixed(2))+' cloudy '+b.map(v=>v.toFixed(2))+' night '+c.map(v=>v.toFixed(2))); ok(a[0]>b[0]&&b[0]>c[0],'level noon > cloudy > night'); ok(a[1]>c[1]&&a[2]<c[2],'brighter and shinier by day'); G.cur='none'; setViewWeapon(null); SKY.h=12; }
  /* bodies */
  P.x=600; P.z=-5; const a=spawnActor({look:'guard',name:'B',team:'guard',role:'x',x:P.x,z:P.z-1,h:0}); damageActor(a,999,'npc'); run(3); WANTED.hot=false; const c=bodyAt(a,new THREE.Vector3()); P.x=c.x; P.z=c.z+.8; const m=G.money; searchBody(a); ok(G.searching,'searching'); run(.5); INPUT.rdown=true; frame(); INPUT.rdown=false; ok(!G.searching&&!a.looted,'aiming cancels'); searchBody(a); run(1.7); ok(a.looted&&G.money>m,'looted, +'+(G.money-m)); searchBody(a); ok(!G.searching,'only once');
  /* NPC reload: whole, and cancelled */
  const b=spawnActor({look:'police',name:'C',team:'police',role:'x',weapon:'rifle',x:P.x+4,z:P.z,h:0}); b.drawn=true; run(.5); b.reloadT=2; run(.8); ok(b.m.npg&&b.m.npg.rl,'reload plays'); const cut=b.rlCut||0; npcReloadCancel(b); ok(!(b.reloadT>0)&&!b.m.npg.rl&&b.rlCut===cut+1,'reload cancelled');
  /* your own reload, shield and legs */
  G.prim='m4'; G.cur='prim'; G.owned.add('m4'); refill('m4'); setViewWeapon('m4'); run(1); ok(VMINFO.parts&&VMINFO.parts.mag,'m4 has a loose magazine'); G.ammo.m4.mag=0; startReload(); ok(P.reloadT>0,'reloading'); run(WMAP.m4.reload+.3); ok(G.ammo.m4.mag>0&&!(P.reloadT>0),'loaded '+G.ammo.m4.mag); const M=VMINFO.parts.mag; ok(M.g.position.distanceTo(M.p0)<1e-4,'magazine back in the gun'); P.pitch=-1; run(.3); ok(LEGS.m&&LEGS.m.g.visible,'legs seen looking down'); P.pitch=0; run(.2); ok(!LEGS.m.g.visible,'legs hidden looking ahead');
  log('DONE');
 }catch(e){console.log('ERR '+String(e.stack).split('\n').slice(0,6).join(' | '))} };
setTimeout(__go,500);
</script>
