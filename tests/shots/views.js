<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ if(/low=1/.test(location.search)){ QUALITY.tier='low'; console.log('OK view forcing low tier'); } if(/novtf/.test(location.search)&&renderer){ console.log('DIAG bone texture OFF (chosen at boot) '+!renderer.capabilities.floatVertexTextures); } const v=location.hash.slice(1); if(!/watch/.test(location.search)) { const qq=(location.search.match(/[?&]q=(\w+)/)||[])[1]||'mid'; document.querySelectorAll('.q').forEach(b=>b.classList.toggle('on',b.dataset.q===qq)); }
  const eng=['ctrl','panel','hall','hallfloor','turb'].includes(v); document.querySelectorAll('.role').forEach(b=>b.classList.toggle('on',b.dataset.r===(eng?'engineer':'guard')));
  VIDEO.render=+(new URLSearchParams(location.search).get('rd')||4); VIDEO.builder='threaded';
  VIDEO.crowd=+(new URLSearchParams(location.search).get('crowd')||0); /* crowds only when a view asks: the software renderer is slow with thousands of them */
  if(/nohud/.test(location.search)){ const st=document.createElement('style'); st.textContent='body>*:not(canvas){visibility:hidden!important}'; document.head.appendChild(st); }
  $('pname').value='Alex'; startGame(); G.paused=false; INPUT.locked=!/watch=1/.test(location.search); /* watching: click the window to lock the mouse for real */ damagePlayer=()=>{};
  const run=n=>{for(let i=0;i<n;i++)step(1/30);};
  const at=(x,z,y,tx,tz,p)=>{P.x=x;P.z=z;P.y=y;P.yaw=Math.atan2(-(tx-x),-(tz-z));P.pitch=p||0;};
  if(v.startsWith('cut')){ const X=+v.slice(3); run(5); if(!ASSETS.semi){ const gl=new THREE.GLTFLoader(); gl.load('assets/vehicles/semi.glb',g=>{ASSETS.semi=prepSemi(g.scene);}); } }
  if(v.startsWith('cut')) { const go=()=>{ if(!ASSETS.semi) { setTimeout(go,500); return; } const X=+v.slice(3); truckEnding(); let n=0; while(CUT.t<X && n<5000){ updateCut(1/30); n++; } updateCut=()=>{}; }; setTimeout(go,1000); }
  if(v==='wanted'){ at(0,20,0,0,12.2,0); run(10); friendlyHit(NPC.nair, 999); run(4); }
  if(v==='inv'){ at(-11.3,13.2,0,-17,21,.02); run(20); G.money=900; buyOutfit('hoodie'); closeUI(); INV.add({t:'mask'}); INV.add({t:'gun',id:'akm',mags:1}); P.mask=true; refreshLook(); openInv(); invSel='s2'; drawInv(); }
  const goD=(x,z)=>{ P.x=x; P.z=z; P.y=0; for(let n=0;n<300 && wantedUnits(x,z).length;n++) worldTick(.3); WORLD.t=0; worldTick(.3); flushWorldProps(); };
  const enterRe=(re,cb)=>{ goD(600,-5); const e=INTERACTS.find(i=>i.dyn?(/Open the door — /.test(i.dyn())&&re.test('Enter '+i.dyn().replace('Open the door — ',''))):re.test(i.label||'')); window.__E=e; P.x=e.x;P.z=e.z; e.act(); e.act(); setTimeout(()=>{ if(!INTERIOR.on){ const E=BLDG.open&&BLDG.open[0]; if(E) enterBuilding(E.T,true); } },600); setTimeout(cb,3800); };
  const fixUI=()=>{ G.paused=false; $('pause').hidden=true; };
  const flatAt=(d)=>{ const side=Math.sign(d.z-INTERIOR.oz), rx0=d.x-1.3; return (u,v)=>[rx0+u, d.z+side*v]; };
  const look=(F,u,v,tu,tv,p)=>{ const [x,z]=F(u,v),[tx,tz]=F(tu,tv); at(x,z,0,tx,tz,p||0); };
  const OFF=/LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title/;
  if(v==='entr'){ goD(600,-5); const e=INTERACTS.find(i=>/^Enter /.test(i.label||'')&&!OFF.test(i.label)); const T=e; at(e.x,e.z,0,e.x,e.z,0); const dx=e.x-P.x; /* step back from the door along the way out */ const out=e; const inter=INTERACTS.indexOf(e); const tt=e; const b=(()=>{let best=null,bd=1e9; for(const k of INTERACTS) if(k===e){} return null;})(); const vx=e.x-600, vz=e.z+5; P.x=e.x; P.z=e.z; const T2=null; setTimeout(()=>{},0); const ex=e.x, ez=e.z; const nrm=(()=>{ for(const [nx,nz] of [[0,-1],[0,1],[-1,0],[1,0]]) if(!pointSolid(ex+nx*3,1,ez+nz*3)&&pointSolid(ex-nx*1.2,1,ez-nz*1.2)) return [nx,nz]; return [0,-1]; })(); at(ex+nrm[0]*5.5+nrm[1]*1.5, ez+nrm[1]*5.5+nrm[0]*1.5, 0, ex-nrm[0]*.6, ez-nrm[1]*.6, .14); run(20); }
  if(v==='flatL'||v==='flatK'||v==='flatB'||v==='flatR'||v==='pick'||v==='kick'){ enterRe(/^Enter (?!.*(LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title))/, ()=>{ goFloor(2); setTimeout(()=>{ fixUI(); const d=DOORS.find(d=>d.room&&d.locked); const F=flatAt(d);
      if(v==='pick'){ const side=Math.sign(d.z-INTERIOR.oz); at(d.x+.25,d.z-side*.85,0,d.x+.4,d.z,0); startLockpick(d); for(let i=0;i<70;i++) step(1/30); G.paused=true; }
      else if(v==='kick'){ const side=Math.sign(d.z-INTERIOR.oz); at(d.x,d.z-side*1.1,0,d.x+.4,d.z,0); startKick(d); for(let i=0;i<12;i++) step(1/30); G.paused=true; }
      else { breakIn(d,false); for(const a of ACTORS) if(a.resident) removeActor(a); for(const dd of DOORS) if(dd.styled&&!dd.room) { dd.locked=false; openDoor(dd,P.x,P.z,999); }
        if(v==='flatL') look(F,5.0,3.0,9.6,7.6,.02); if(v==='flatK') look(F,8.4,4.6,5.6,.4,.18); if(v==='flatB') look(F,4.3,3.4,0,3.0,-.1); if(v==='flatR') look(F,4.2,5.2,-.2,7.4,.12); run(12); fixUI(); } },3200); }); }
  if(v==='hotelB'){ goD(600,600); enterTower(0); setTimeout(()=>{goFloor(9); setTimeout(()=>{ fixUI(); const d=DOORS.find(d=>d.room); breakIn(d,false); for(const a of ACTORS) if(a.resident) removeActor(a); const side=Math.sign(d.z-INTERIOR.oz), rx0=d.x-2.9; for(const dd of DOORS) if(dd.styled&&!dd.room){dd.locked=false;openDoor(dd,P.x,P.z,999);} at(rx0+1.9+.9,d.z+side*1.45,0,rx0-.3,d.z+side*2.2,.2); run(12); fixUI(); },3200);},3200); }
  if(v==='office'){ enterRe(OFF, ()=>{ goFloor(2); setTimeout(()=>{ fixUI(); at(INTERIOR.ox-24,INTERIOR.oz-8,0,INTERIOR.ox+6,INTERIOR.oz+4,.06); run(12); fixUI(); },3200); }); }
  if(v==='alobby'){ enterRe(/^Enter (?!.*(LLP|Insurance|Analytics|Engineering|Capital|Media|Partners|Logistics|Architects|Software|Accounting|Brokers|Consulting|Title))/, ()=>{ fixUI(); at(INTERIOR.ox-1,INTERIOR.oz-4.5,0,INTERIOR.ox+3,INTERIOR.oz+5,.05); run(12); fixUI(); }); }
  if(v==='olobby'){ enterRe(OFF, ()=>{ fixUI(); at(INTERIOR.ox-6,INTERIOR.oz-7,0,INTERIOR.ox+2,INTERIOR.oz+7,.06); run(12); fixUI(); }); }
  if(v==='opts'){ run(5); openOptions('video'); }
  if(/nolite/.test(location.search)&&typeof LITE!=='undefined'){ LITE=false; }
  if(typeof liteSweep==='function'){ liteSweep(); setTimeout(liteSweep,200); setTimeout(()=>{ let miss=0,n=0; scene.traverse(o=>{ const m=o.material; if(m&&!Array.isArray(m)&&m.userData&&m.userData.liteOf){ n++; if(m.map!==m.userData.liteOf.map) miss++; } }); console.log('OK view lite twins '+n+' map mismatches '+miss+' LITE '+LITE+' q '+QUALITY.cur); },400); }
  if(v==='edge'){ goD(-300,-300); at(-315,-300,0,-420,-300,.05); run(20); }
  if(v==='storesS'){ goD(600,-330); at(560,-322,0,640,-380,.08); run(20); }
  if(v==='drive'){ at(PCAR.x+1,PCAR.z,0,PCAR.x,PCAR.z,0); enterCar(); run(15); }
  if(v==='chase'){ at(PCAR.x+1,PCAR.z,0,PCAR.x,PCAR.z,0); enterCar(); camMode=0; run(40); }
  if(v==='carsSt'){ goD(600,-5); const V=TRAFFIC.slice().sort((a,b)=>Math.hypot(a.x-600,a.z+5)-Math.hypot(b.x-600,b.z+5))[0]; V.spd=0; V.cur=0; const sx=V.x+Math.cos(V.h)*5.5+Math.sin(V.h)*3, sz=V.z-Math.sin(V.h)*5.5+Math.cos(V.h)*3; at(sx,sz,0,V.x,V.z,.08); for(let i=0;i<8;i++) step(1/30); camera.position.set(sx,1.6,sz); vehicleDetailTick(1); }
  if(v==='nightSt'){ goD(600,-5); SKY.h=21.7; SKY.cloud=SKY.tc=0; SKY.rain=SKY.tr=0; skyTick(.01); at(628,-60,0,700,-40,.04); run(20); SKY.envT=0; skyTick(.01); updateLighting(camera.position.x,camera.position.y,camera.position.z); }
  if(v==='nightLamp'){ goD(600,-5); SKY.h=21.7; SKY.cloud=SKY.tc=0; SKY.rain=SKY.tr=0; skyTick(.01); at(628,-54,0,633,-95,.06); run(20); SKY.envT=0; skyTick(.01); updateLighting(camera.position.x,camera.position.y,camera.position.z); }
  if(/^wet(15|60|Full|N|Car)$/.test(v)){ const N=v==='wetN'; goD(600,-5); SKY.h=N?21.7:14; SKY.cloud=SKY.tc=N?.7:1; SKY.rain=SKY.tr=.75; SKY.next=99; PUD.age={wet15:15,wet60:60}[v]||120; PUD.lvl={wet15:.125,wet60:.5}[v]||1; skyTick(.01); if(v==='wetCar'){ at(628,-54,0,633,-95,-.12); run(20); let V=null; try{ V=makeVehicle('sedan',0xb32d2a); V.x=632; V.z=-62; V.h=2.3; V.y=0; placeVehicle(V); VEH.push(V); }catch(e){ console.log('OK no car '+e); } run(3); } else { at(628,-54,0,633,-95,-.16); run(20); } SKY.envT=0; skyTick(.01); updateLighting(camera.position.x,camera.position.y,camera.position.z); for(let k=0;k<8;k++) probeTick(); }
  if(v==='rough'){ goD(600,-5); at(1005.5,310.5,0,1010,315,.02); run(20); updateLighting(camera.position.x,camera.position.y,camera.position.z); }
  if(v==='fxStreet'){ goD(600,-5); at(628,-54,0,633,-95,.02); run(20); const f=new THREE.Vector3(); camera.getWorldDirection(f); const X=k=>camera.position.x+f.x*k, Z=k=>camera.position.z+f.z*k; for(let i=0;i<14;i++){ debris('metal',X(5),1.6,Z(5),1,.1,2.4,0,.5,0,[0xb32d2a,0x2a2d30]); debris('glass',X(4),1.6,Z(4),2,.05,2,0,.4,0,[0xd8ecf2]); } run(12); for(let i=0;i<10;i++){ emit('dark',X(9)-3,.6,Z(9),2,.2,1.4,0,.4,1.3); emit('smoke',X(8)+2,.5,Z(8),2,0,1.1,0,.4); step(1/30); } emit('spark',X(5),.9,Z(5),60,0,2.5,0,3.5); emit('dust',X(5),.2,Z(5),12,0,.4,0,1.2,1.5); run(3); }
  if(v==='bbHwy'||v==='bbHwyN'){ goD(940,360); at(1012,372,9,1026,330,.13); run(40); at(1012,366,9,1026,330,.13); if(v==='bbHwyN'){ SKY.h=21.7; SKY.cloud=SKY.tc=0; SKY.rain=SKY.tr=0; skyTick(.01); run(5); SKY.envT=0; skyTick(.01); } else run(2); updateLighting(camera.position.x,camera.position.y,camera.position.z); }
  if(/^bb(Pole|Roof|Kiosk|KioskN)$/.test(v)){ goD(620,620); const kind=v.replace('bb','').replace('N','').toLowerCase(), q=BBOARD.list.filter(b=>b.kind===kind&&b.x<930&&b.x>400&&b.z>400).sort((a,b)=>Math.hypot(a.x-620,a.z-620)-Math.hypot(b.x-620,b.z-620))[0]; console.log('OK board '+JSON.stringify(q)); goD(q.x,q.z-20); if(kind==='kiosk') at(q.x+4.6,q.z-1.6,0,q.x,q.z,.02); else if(kind==='roof') at(q.x+7,q.z-24,0,q.x,q.z,.3); else at(q.x-9,q.z-24,0,q.x,q.z,.36); if(v==='bbKioskN'){ SKY.h=21.7; SKY.cloud=SKY.tc=0; SKY.rain=SKY.tr=0; skyTick(.01); } run(8); SKY.envT=0; skyTick(.01); updateLighting(camera.position.x,camera.position.y,camera.position.z); }
  if(v==='rainSt'){ goD(600,-5); SKY.h=15; SKY.cloud=SKY.tc=1; SKY.rain=SKY.tr=1; skyTick(.01); at(628,-60,0,700,-40,.04); run(20); SKY.envT=0; skyTick(.01); }
  if(v==='entrOpen'){ goD(600,-5); const e=INTERACTS.find(i=>i.dyn&&/Open the door — /.test(i.dyn())&&!OFF.test(i.dyn())); e.act(); for(let i=0;i<30;i++) step(1/30); const E=BLDG.open[0]; const [ex,ez]=E.W(1.2,4.2), [tx,tz]=E.W(0,0); at(ex,ez,0,tx,tz,.06); run(5); }
  if(v==='liftIn'){ enterRe(OFF, ()=>{ fixUI(); const E=ELEVS[0]; E.target=1; E.hold=99; E.open=1; liftTick(.01); at(E.cab[0]-E.nx*.6,E.cab[1]-E.nz*.6,0,E.cab[0]+E.nx*6,E.cab[1]+E.nz*6,.02); run(10); fixUI(); }); }
  if(v==='liftOut'){ enterRe(OFF, ()=>{ fixUI(); const E=ELEVS[0]; E.target=1; E.hold=99; E.open=.55; liftTick(.01); at(E.x+E.nx*3.5+E.tx*1.2,E.z+E.nz*3.5+E.tz*1.2,0,E.x,E.z,.0); run(10); fixUI(); }); }
  if(v==='stairs'){ enterRe(/^Enter |Walk in|Open the door/, ()=>{ fixUI(); const S=STAIRS[0]; at(S.x+S.nx*.9,S.z+S.nz*.9,0,S.x-S.nx*4,S.z-S.nz*4,-.15); run(10); fixUI(); }); }
  if(v==='crawl'){ goD(600,-5); const a=ACTORS.find(a=>!a.gone&&a.alive&&a.role==='ped'&&Math.hypot(a.x-600,a.z+5)<120); a.role='civ'; a.path2=null; downActor(a); a.downT=2; P.x=a.x-4; P.z=a.z-4; for(let i=0;i<45;i++) step(1/30); at(a.x-3.2,a.z-3.2,0,a.x,a.z,-.25); run(3); }
  if(v==='vmGun'){ G.prim='hk416'; switchWeapon('prim'); at(5,17.4,0,5,10,0); run(40); }
  if(v==='vmAds'){ G.prim='akm'; switchWeapon('prim'); at(5,17.4,0,5,10,0); run(30); INPUT.rdown=true; run(30); }
  if(v==='vmPistol'){ G.side='g17'; switchWeapon('side'); at(5,17.4,0,5,10,0); run(40); }
  if(v==='semiTest'){ at(0,48,0,0,70,.05); new THREE.GLTFLoader().load('assets/vehicles/semi.glb',g=>{ const P_=prepSemi(g.scene); const grp=new THREE.Group(); for(const p of P_){ const m=new THREE.Mesh(p.geo,p.mat); grp.add(m);} const m2=new THREE.Mesh(P_[0].geo,new THREE.MeshBasicMaterial({map:P_[0].mat.map})); m2.position.x=6; grp.add(m2); grp.position.set(-3,0,64); grp.rotation.y=Math.PI/2; scene.add(grp); console.log('OK semi '+P_[0].mat.type+' map '+(P_[0].mat.map&&P_[0].mat.map.image&&P_[0].mat.map.image.width)); run(10); }); }
  if(v==='libStores'){ goD(600,-5); at(570,-46,0,640,-40,.06); run(20); }
  if(v==='labSt1'){ goD(-135,-90); at(-131,-60,0,-160,-95,.06); run(20); }
  if(v==='labSt2'){ goD(225,-120); at(229,-150,0,250,-115,.06); run(20); }
  if(v==='labRing'){ goD(-180,-315); at(-200,-312,0,-170,-335,.08); run(20); }
  if(v==='hwyShot'){ goD(1010,560); at(1040,610,12,1008,500,-.08); run(60); }
  if(v==='bankExt'){ goD(90,585); at(118,548,0,90,585,.12); run(30); }
  if(v==='pcar'){ goD(PCAR.x,PCAR.z); run(10); const h=PCAR.h; at(PCAR.x+Math.cos(h)*6+Math.sin(h)*2, PCAR.z-Math.sin(h)*6+Math.cos(h)*2,0,PCAR.x,PCAR.z,-.1); run(10); console.log('OK view pcar '+PCAR.type+' model '+(PCAR.model&&PCAR.model.name)+' children '+PCAR.g.children.map(o=>(o.name||o.type)+(o.geometry?'/'+o.geometry.attributes.position.count:'')).join(',')); }
  if(v==='pcarDrive'){ goD(PCAR.x,PCAR.z); run(10); takeCar(PCAR,false,true); P.inCar=PCAR; KEYS.KeyW=true; run(90); KEYS.KeyW=false; run(30); const h=PCAR.h; P.inCar=null; at(PCAR.x+Math.cos(h)*6+Math.sin(h)*2, PCAR.z-Math.sin(h)*6+Math.cos(h)*2,0,PCAR.x,PCAR.z,-.1); run(3); }
  if(v==='labCrowd'){ goD(-135,-90); for(let i=0;i<60&&!(AMB.state>=3);i++) run(10); run(60); at(-131,-120,0,-140,-60,.04); run(5); console.log('OK view labCrowd amb '+AMB.state+' cars '+AMB.cars.length+' peds '+AMB.peds.length); }
  if(v==='beh'){ goD(675,90); run(20); at(690,38,0,675,62,.12); run(10); }
  if(v==='behIn'){ goD(675,90); run(20); shopTick.t=0; shopTick(1); run(40); at(667.5,66.5,0,667.5,92,.05); run(10);
    scene.updateMatrixWorld(true); const bad=[]; scene.traverse(o=>{ if(o.isSkinnedMesh){ const b=o.skeleton.bones.find(b=>!isFinite(b.matrixWorld.elements[0])||!isFinite(b.matrixWorld.elements[12])); if(b){ let p=o, path=[]; while(p){ path.push((p.name||p.type).slice(0,24)); p=p.parent; } bad.push(path.slice(0,7).join('<')+' bone '+b.name); } } });
    console.log('OK view behIn NaN skeletons '+bad.length+' '+bad.slice(0,6).join(' || ')); for(const A of ACTORS){ if(!A.m||A.gone) continue; let nan=false; A.m.g.traverse(o=>{ if(o.isBone&&!isFinite(o.matrixWorld.elements[12])) nan=true; }); if(!nan) continue; const mx=A.m.mixer; const acts=mx?mx._actions.filter(x=>x.isRunning()).map(x=>x._clip.name+'@'+x.time.toFixed(2)+'w'+x.getEffectiveWeight().toFixed(2)+'ts'+x.getEffectiveTimeScale().toFixed(2)):[]; console.log('OK view nanActor '+A.name+' role '+A.role+' team '+A.team+' xyz '+[A.x,A.y,A.z,A.h].map(n=>Number(n).toFixed(2))+' spd '+A.moveSpd+' animAcc '+A.animAcc+' mixerTime '+(mx&&mx.time)+' acts '+acts.join(',')+' sit '+A.sit+' crouch '+A.crouch+' drag '+!!A.drag+' shopWalk '+!!A.shopWalk+' inner '+(A.m.inner?A.m.inner.position.toArray().concat([A.m.inner.rotation.x]).map(n=>Number(n).toFixed(2)):'')+' gpos '+A.m.g.position.toArray().map(n=>Number(n).toFixed(1))); } const D=typeof DRIVERS!=='undefined'?DRIVERS.pool:[]; console.log('OK view drivers '+D.map(d=>(d.V?'V':'-')+' pos '+d.m.g.position.toArray().map(n=>n.toFixed(1))).join(' | ')); }
  if(v==='behFresh'){ goD(675,90); run(20); shopTick.t=0; shopTick(1); run(40); at(683,64,0,694,76,.08); run(10); }
  if(v==='behCarts'){ goD(675,90); run(20); at(684,60.5,0,692,59.5,.25); run(10); }
  if(v==='npcdiag'){ goD(-6,60); run(20); const names=Object.keys(ASSETS.avatars||{}).slice(0,4).concat(Object.keys(ASSETS.people||{}).slice(0,4)); const made=[];
    names.forEach((n,i)=>{ try{ const a=spawnActor({look:'civilian',name:'D'+i,team:'civ',role:'idle',x:-9+i*1.2,z:54,h:0,app:{model:n}}); a.home=null; made.push([n,a]); }catch(e){ console.log('DIAG spawn fail '+n+' '+e.message); } });
    { const n=Object.keys(ASSETS.avatars)[0]; const raw=THREE.SkeletonUtils.clone(ASSETS.avatars[n].scene); raw.position.set(-1,0,54); scene.add(raw); /* untouched model, never animated */
      const bx=new THREE.Mesh(new THREE.BoxGeometry(.5,1.8,.5),new THREE.MeshStandardMaterial({color:0xff2020})); bx.position.set(-11,.9,54); scene.add(bx);
      made.slice(0,2).forEach(([n,a])=>a.m.g.traverse(o=>{ if(o.isMesh) o.frustumCulled=false; })); /* first two: never culled */ }
    at(-5,60,0,-5,54,0); run(30);
    setTimeout(()=>{ const gl=renderer.getContext(); for(const [n,a] of made){ let info=[]; a.m.g.traverse(o=>{ if(!o.isMesh) return; const ms=Array.isArray(o.material)?o.material:[o.material]; for(const m of ms){ const pr=renderer.properties.get(m); const prog=pr&&(pr.currentProgram||pr.program); let link='none'; if(prog&&prog.program) link=gl.getProgramParameter(prog.program,gl.LINK_STATUS)?'ok':'FAIL '+gl.getProgramInfoLog(prog.program).slice(0,120); info.push((o.isSkinnedMesh?'skin':'mesh')+':'+(o.skeleton?o.skeleton.bones.length+'b':'')+':'+m.type+':'+link+':vis'+o.visible+':op'+(m.opacity).toFixed(2)); } }); console.log('DIAG npc '+n+' model '+(a.m.name||'')+' fem '+!!a.m.fem+' | '+info.slice(0,4).join(' | ')); } console.log('DIAG maxVU '+gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)+' floatVTex '+renderer.capabilities.floatVertexTextures+' tier '+QUALITY.tier); },4000); }
  if(v==='libLab'){ goD(180,90); at(140,52,0,200,60,.08); run(20); }
  if(v==='crowd'||v==='crowdX'||v==='crowdNight'){ VIDEO.crowd=1; if(v==='crowdNight'&&typeof SKY!=='undefined'){ SKY.h=21.5; } goD(621,600); if(v==='crowdX') at(621,622.5,0,660,640,.04); else at(621,560,0,629,700,.03);
    const w=(n)=>{ run(2); if(AMB.state<3&&n<300){ setTimeout(()=>w(n+1),80); return; } run(240); if(v==='crowdNight') SKY.h=21.5; run(2); fixUI(); }; w(0); }
  if(v==='libDowntown'){ goD(600,600); at(452,452,0,585,560,.22); run(20); }
  if(v==='libCivic'){ goD(-100,600); at(-120,553,0,-40,560,.1); run(20); }
  if(v==='people'||v==='peopleWalk'){ at(0,48,0,0,56,.02); const walk=v==='peopleWalk'; Object.keys(PEOPLE_FILES).forEach((n,i)=>{ const a=spawnActor({look:/police/.test(n)?'police':'civilian',name:'Test',team:'civ',role:'civ',x:-6.3+i*1.4,z:54,h:Math.PI,hp:60,app:{avatar:n,fem:PEOPLE_FEM.has(n)}}); a.home=null; if(walk){ a.moveSpd=1.3; } }); for(let i=0;i<20;i++){ for(const a of ACTORS) if(a.name==='Test'){ a.moveSpd=walk?1.3:0; animateActor(a,1/30);} } }
  if(v==='storesSt'){ goD(600,0); at(628,-60,0,700,-40,.04); run(30); }
  if(v==='site'){ goD(905,700); const c=[...(WORLD.propReg.crane||new Map()).values()].flat()[0]; if(c){ at(c[0]-48,c[2]-48,70,c[0],c[2],-.62); } run(20); }
  if(v==='siteSt'){ goD(905,700); const c=[...(WORLD.propReg.crane||new Map()).values()].flat()[0]; if(c){ at(c[0]-38,c[2]-4,0,c[0],c[2]-4,.12); } run(20); }
  if(v==='fridge'){ goD(600,0); const fr=(KITS.fridges||[])[0]; if(fr){ const p=fr.piv.position; const it=INTERACTS.find(i=>i.dyn&&/fridge/.test(i.dyn())&&Math.hypot(i.x-p.x,i.z-p.z)<2); if(it) it.act(); for(let i=0;i<40;i++) step(1/30); closeUI(); fr.hold=99; at(p.x+.45,p.z-2.7,0,p.x+.45,p.z,-.05); } run(5); closeUI(); }
  if(v==='aisle'){ goD(600,0); const it=INTERACTS.find(i=>i.dyn&&/Browse snacks/.test(i.dyn())); if(it){ at(it.x,it.z-3,0,it.x,it.z+2,.05); } run(10); }
  if(v==='towerEnt'){ goD(495,440); const fz=TOWER_DEF_FRONT[0]||469; at(492,fz-16,0,495,fz,.18); run(20); }
  if(v==='skyline'){ goD(630,396); at(630,396,0,640,760,.34); run(30); }
  { const ce=console.error; console.error=(...a)=>{ const t=a.map(String).join(' '); const nm=(t.match(/SHADER_NAME \S+/)||[''])[0], er=(t.match(/ERROR:[^\n]*/g)||[]).slice(0,3).join(' ¦ '); console.log('ERR ce '+nm+' '+er+' '+t.replace(/\n/g,' ¦ ').slice(0,300)); ce.apply(console,a); }; }
  if(v==='crumple'){ goD(600,-5); run(60); const C=VEH.filter(q=>q.model&&!q.gone&&q!==PCAR&&q.g.visible).sort((a,b)=>Math.hypot(a.x-600,a.z+5)-Math.hypot(b.x-600,b.z+5))[0]||PCAR; C.traffic=false; C.v=0; C.cur=0; C.parkedTest=true;
    const fx=Math.sin(C.h), fz=Math.cos(C.h); deformCar(C,fx,fz,27.8); deformCar(C,fx,fz,41.7); const c=Math.cos(C.h), s_=Math.sin(C.h); const ex=C.x+fx*5.5+c*3.2, ez=C.z+fz*5.5-s_*3.2; at(ex,ez,0,C.x,C.z,-.15); run(6); console.log('OK view crumple on '+C.type+' crush '+JSON.stringify(C.crush)); window.step=()=>{}; }
  if(v==='dents'){ goD(600,-5); run(60); const C=VEH.filter(q=>q.model&&!q.gone&&q!==PCAR&&q.g.visible).sort((a,b)=>Math.hypot(a.x-600,a.z+5)-Math.hypot(b.x-600,b.z+5))[0]||PCAR; C.traffic=false; C.v=0; C.cur=0; C.parkedTest=true;
    deformCar(C,1,0,16); deformCar(C,-.3,1,22); carShot(C,C.x+.2,1.4,C.z+.5); const c=Math.cos(C.h), s_=Math.sin(C.h); const ex=C.x+(4.5*c+3*s_), ez=C.z+(-4.5*s_+3*c); at(ex,ez,0,C.x,C.z,-.12); run(6); console.log('OK view dents on '+C.type+' dmg '+C.dmg.toFixed(0)+' glass '+(C.glassLv||0)); window.step=()=>{}; }
  if(v==='ragdoll'){ if(/norag/.test(location.search)) window.ragdollStep=()=>false; goD(1700,1700); run(30);
    const vs=[0,1,2].map(i=>{ const a=spawnActor({ look:'civilian', name:'Test '+i, team:'civ', role:'civ', x:1698+i*2, z:1706, h:Math.PI, hp:60, app:{fem:i===1} }); a.home=null; return a; });
    run(5); P.x=1699.5; P.z=1700; vs.forEach(a=>damageActor(a,999,'player')); run(100);
    vs.forEach(a=>console.log('OK view ragdoll '+a.name+' rag '+!!a.rag+' fail '+!!a.ragFail+' pelvis '+(a.rag?a.rag.pts.pelvis.p.toArray().map(q=>q.toFixed(1)).join(','):'-')+' head '+(a.rag?a.rag.pts.head.p.toArray().map(q=>q.toFixed(1)).join(','):'-')));
    at(1703.5,1701.5,0,1700,1706.5,-.5); P.pitch=-.5; run(1); window.step=()=>{}; }
  if(v==='newcars'){ goD(600,0); run(30); for(const V of VEH) if(Math.hypot(V.x-650,V.z+52)<18) V.g.visible=false;
    ['x_model3','x_corolla','x_smart','x_cybertruck','x_escalade'].forEach((n,i)=>{ pickVehicleModel.force=n; const V=makeVehicle(i>2?'suv':'sedan',[0xb32d2a,0x2a4f8f,0xd9d6cf,0x8a8d91,0x1f1f22][i]); pickVehicleModel.force=null; V.x=640+i*4.2; V.z=-52; V.h=.6; placeVehicle(V); VEH.push(V); setVehicleDetail(V,true); console.log('OK view car '+n+' l '+V.l.toFixed(2)+' w '+V.w.toFixed(2)); });
    for(const n of ['scooter','bicycle']) console.log('OK view prop '+n+' '+!!ASSETS.props[n]);
    at(649,-62,0,649,-52,-.12); run(3); window.step=()=>{}; }
  if(v==='airport'){ goD(1150,380); run(30); for(let i=0;i<40&&!AIRPORT.built;i++) run(5); console.log('OK view airport built '+AIRPORT.built+' children '+(AIRPORT.g?AIRPORT.g.children.length:0)); at(1180,395,0,1290,520,.02); P.y=0; run(3); }
  if(v==='hotelExt'){ goD(495,420); at(495,420,0,495,495,.42); run(10); }
  if(v==='towers2'){ goD(560,330); at(560,330,0,640,560,.3); run(10); }
  if(v==='afterWindow'){ goD(600,560); enterTower(1); setTimeout(()=>{ goFloor(5); setTimeout(()=>{ fixUI(); let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const b of BOXES) if(b.dist==='interior'&&b.y1>2){x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1);}
    const zc=(z0+z1)/2; at(x0+1.6,zc,0,x0-5,zc,.05); run(5); endGame=()=>{}; setInterval(()=>{ try{ G.paused=false; $('pause').hidden=true; step(1/30); }catch(e){} },33); aftermathStart(); setTimeout(()=>{ console.log('OK view afterWindow phase '+AFTER.phase+' shards '+(AFTER.flyers||[]).length); if(!/watch/.test(location.search)) window.step=()=>{}; },450); },3000); },3500); }
  if(v==='afterClose'||v==='afterFar'){ const [bx,bz]=AFTER.blast, dd=v==='afterClose'?260:700, px=bx-dd*.72, pz=bz-dd*.69; goD(px,pz); at(px,pz,0,bx,bz,.1); run(5);
    endGame=()=>{}; setInterval(()=>{ try{ G.paused=false; $('pause').hidden=true; for(let i=0;i<2;i++) step(1/30); }catch(e){ console.log('ERR drive '+e.stack.slice(0,300)); } },50);
    setTimeout(()=>aftermathStart(),800); setTimeout(()=>{ console.log('OK view '+v+' frozen t='+AFTER.t.toFixed(1)+' throw '+!!AFTER.throw+' flyers '+(AFTER.flyers||[]).length+' wall '+!!AFTER.dustWall); const ps=AFTER.plume?AFTER.plume.children:[]; const cd=new THREE.Vector3(); camera.getWorldDirection(cd); const wp=new THREE.Vector3(); const smp=ps.filter((q,i)=>i%9===0).map(q=>{q.getWorldPosition(wp); const to=wp.clone().sub(camera.position); return 'd'+to.length().toFixed(0)+' y'+wp.y.toFixed(0)+' sc'+q.scale.x.toFixed(0)+' dot'+(to.normalize().dot(cd)).toFixed(2)+' op'+q.material.opacity.toFixed(2)+' vis'+q.visible; }); console.log('OK view plume far='+camera.far+' cam='+camera.position.x.toFixed(0)+','+camera.position.y.toFixed(1)+','+camera.position.z.toFixed(0)+' rot='+camera.rotation.x.toFixed(2)+','+camera.rotation.y.toFixed(2)+','+camera.rotation.z.toFixed(2)+' n='+ps.length+' plumeVis='+(AFTER.plume&&AFTER.plume.visible)+' parent='+(AFTER.plume&&AFTER.plume.parent&&AFTER.plume.parent.type)+' '+smp.join(' | ')); window.step=()=>{}; }, v==='afterClose'?800+2200:800+7000); }
  if(v==='afterReal'||v==='afterSeq'){
    goD(150,330); at(150,330,0,630,630,.15); run(5);
    const rep=()=>console.log('OK view '+v+' t='+(G.time|0)+' phase='+AFTER.phase+' cut='+CUT.on+' cutT='+(CUT.t|0)+' inside='+INTERIOR.on+' fade='+$('fade').style.opacity+' flash='+($('aftflash')||{style:{}}).style.opacity+' hud='+!$('hud').hidden+' ended='+G.ended+' P='+P.x.toFixed(0)+','+P.z.toFixed(0));
    setInterval(rep,2500);
    setInterval(()=>{ try{ if(CUT.on) updateCut(1/15); else { G.paused=false; $('pause').hidden=true; for(let i=0;i<2;i++) step(1/30); } }catch(e){ console.log('ERR drive '+e.stack.slice(0,300)); } },50);
    if(v==='afterReal') setTimeout(()=>aftermathStart(),1000);
    else setTimeout(()=>{ truckEnding('after'); CUT.t=23; },1000); }
  if(v==='afterBlast'){ goD(150,330); at(150,330,0,630,630,.2); run(5); aftermathStart(); run(80); window.step=()=>{}; }
  if(v==='afterCollapse'){ goD(450,410); at(450,410,0,640,640,.3); run(5); shockwaveHitsPlayer=()=>{}; aftermathStart(); for(let i=0;i<26;i++) run(30); AFTER.shake=null; window.step=()=>{}; }
  const afterReady=(cb,n=0)=>{ for(let i=0;i<3;i++) step(1/30); if(INTERIOR.on&&AFTER.phase==='hospital'&&ASSETS.inf&&Object.keys(ASSETS.inf).length>=6) cb(); else if(n<300) setTimeout(()=>afterReady(cb,n+1),60); };
  if(v==='zpose'||v==='zpose2'){ AFTER.phase='blast'; aftermathWake(); const ready=(n=0)=>{ if(INTERIOR.on&&AFTER.phase==='hospital'&&ASSETS.inf&&Object.keys(ASSETS.inf).length>=6&&ASSETS.inf.zr4&&('run' in ASSETS.inf.zr4.def||n>200)){ go(); } else setTimeout(()=>ready(n+1),80); };
    const go=()=>{ for(let i=0;i<3;i++) step(1/30); closeUI(); exitInteriorNow(); goD(560,-92); AFTER.lying=0; AFTER.spawnT=99; at(560,-92,0,560,-80,.04); run(150); for(const V of VEH) if(Math.hypot(V.x-560,V.z-86)<14) V.g.visible=false; console.log('OK view sky h='+SKY.h.toFixed(1)+' after='+SKY.after+' rain='+SKY.rain.toFixed(2)+' sun='+SUN.intensity.toFixed(2)+' hemi='+HEMI.intensity.toFixed(2)+' fires='+(AFTER.fires||[]).length+' grimed='+!!AFTER.grimed+' dead='+AFTER.dead); P.pitch=.04; camera.rotation.set(0,0,0);
      const list=[['zr1','normal'],['zr2','axe'],['zr3','runner'],['zr4','weak'],['zr5','normal'],['zhaz','shield']]; const T0=v==='zpose'?.35:.9;
      list.forEach(([m,t],i)=>{ const keep=INF_TYPES[t].models; INF_TYPES[t].models=[m]; const z=spawnInfected(t,560-6.2+i*2.5,-86.5,0); INF_TYPES[t].models=keep; if(!z) return; z.h=Math.PI/2; z.g.position.set(z.x,0,z.z); z.g.rotation.y=z.h; z.state='frozen'; playInf(z,'run'); z.mixer.update(T0); z.g.updateMatrixWorld(true); const bb=new THREE.Box3().setFromObject(z.g); console.log('OK view zpose '+m+' clip '+(z.cur&&z.cur.getClip().name)+' inScene '+(z.g.parent===scene)+' vis '+z.g.visible+' box '+bb.min.toArray().map(q=>q.toFixed(1))+' / '+bb.max.toArray().map(q=>q.toFixed(1))); });
      window.step=()=>{}; };
    ready(); }
  if(v==='zdiag'||v==='grab'||v==='zcheck'){ AFTER.phase='blast'; aftermathWake(); const ready=(n=0)=>{ if(INTERIOR.on&&AFTER.phase==='hospital'&&ASSETS.inf&&Object.keys(ASSETS.inf).length>=6&&ASSETS.infRunMixamo!==undefined&&ASSETS.inf.zr4&&('run' in ASSETS.inf.zr4.def||n>200)){ go(); } else setTimeout(()=>ready(n+1),80); };
    const go=()=>{ for(let i=0;i<3;i++) step(1/30); closeUI(); AFTER.briefed=true; exitInteriorNow(); giveKit('akm','g17',6,{}); goD(560,-92); AFTER.lying=0; at(560,-92,0,560,-60,.05); run(v==='grab'?150:20); P.pitch=.02; camera.rotation.set(0,0,0); AFTER.spawnT=99;
      const types=['normal','runner','axe','weak','shield','pistol']; for(let k=0;k<6;k++) spawnInfected(types[k],548+k*4.5,-68,0); for(const z of AFTER.inf){ z.state='chase'; z.alerted=9; }
      const d0=AFTER.inf.map(z=>Math.hypot(z.x-P.x,z.z-P.z));
      if(v==='zcheck'){ run(20); const wp=new THREE.Vector3();
        for(const z of AFTER.inf){ let nan=0, bones=0, hipY=null, headY=null, maxD=0; z.g.updateMatrixWorld(true);
          z.g.traverse(o=>{ if(o.isBone){ bones++; const q=o.quaternion; if(!(Number.isFinite(q.x+q.y+q.z+q.w))) nan++; o.getWorldPosition(wp); if(!Number.isFinite(wp.x+wp.y+wp.z)) nan++; else { maxD=Math.max(maxD, Math.hypot(wp.x-z.x, wp.z-z.z)); if(/hip|pelvis|root/i.test(o.name)&&hipY==null) hipY=wp.y; if(/head/i.test(o.name)&&headY==null) headY=wp.y; } } });
          let sk=null; z.g.traverse(o=>{ if(o.isSkinnedMesh&&!sk) sk=o; }); let vtx='-'; if(sk){ const v3=new THREE.Vector3(); v3.fromBufferAttribute(sk.geometry.attributes.position,0); sk.boneTransform(0,v3); v3.applyMatrix4(sk.matrixWorld); vtx=v3.toArray().map(q=>q.toFixed(1)).join(','); }
          console.log('OK view zcheck '+z.model+'/'+z.type+' clip '+(z.cur&&z.cur.getClip().name)+' bones '+bones+' nan '+nan+' hipY '+(hipY==null?'-':hipY.toFixed(2))+' headY '+(headY==null?'-':headY.toFixed(2))+' maxBoneDist '+maxD.toFixed(1)+' vtx0 '+vtx+' at '+z.x.toFixed(1)+','+z.z.toFixed(1)+' vis '+z.g.visible); }
        AFTER.inf.forEach((z,i)=>{ const info=[]; z.g.traverse(o=>{ if(o.isMesh){ const m=Array.isArray(o.material)?o.material[0]:o.material; info.push((o.isSkinnedMesh?'S':'M')+':'+m.type+' sk'+m.skinning+' at'+m.alphaTest+' tr'+m.transparent+' op'+m.opacity+' map'+!!m.map+' vis'+o.visible+' side'+m.side+' fc'+o.frustumCulled); } }); console.log('OK view zmat '+z.model+' '+info.slice(0,3).join(' | ')); });
        const z0=AFTER.inf.find(z=>z.type==='runner')||AFTER.inf[0]; z0.g.traverse(o=>{ if(o.isMesh) o.material=new THREE.MeshBasicMaterial({color:0xff0000, skinning:!!o.isSkinnedMesh}); }); for(const z of AFTER.inf){ z.x=P.x+(AFTER.inf.indexOf(z)-3.5)*1.6; z.z=P.z+7; z.g.position.set(z.x,0,z.z); } const box=new THREE.Mesh(new THREE.BoxGeometry(.8,1.8,.8),new THREE.MeshBasicMaterial({color:0x00ff00})); box.position.set(P.x+4,0.9,P.z+7); scene.add(box);
        const root=o=>{ let q=o; while(q.parent) q=q.parent; return q; }; const z1=AFTER.inf[0]; console.log('OK view zroot root===scene '+(root(z1.g)===scene)+' parent '+(z1.g.parent&&(z1.g.parent.name||z1.g.parent.type))+' gvis '+z1.g.visible+' chain '+(()=>{let q=z1.g,c=[];while(q){c.push((q.name||q.type)+':'+q.visible);q=q.parent;}return c.join('>');})()+' scene children '+scene.children.length+' DIST groups vis '+Object.values(DIST.built).filter(r=>r.group.visible).length); renderer.info.autoReset=false; renderer.info.reset(); renderFrame(true); console.log('OK view zrender calls '+renderer.info.render.calls+' tris '+renderer.info.render.triangles+' cam '+camera.position.toArray().map(q=>q.toFixed(1))+' rotY '+camera.rotation.y.toFixed(2)+' far '+camera.far+' fogD '+(scene.fog&&(scene.fog.density||scene.fog.far))); renderer.info.autoReset=true;
        { const agg={}; scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; let vis=true,q=o; while(q){ if(!q.visible){vis=false;break;} q=q.parent; } if(!vis) return; const g=o.geometry, t=(g.index?g.index.count:g.attributes.position.count)/3, n=o.isInstancedMesh?o.count:1, m=Array.isArray(o.material)?o.material[0]:o.material;
            const k=(o.isInstancedMesh?'I:':'')+(m.name||m.type)+(o.name?'/'+o.name:''); const a=agg[k]||(agg[k]={tris:0,objs:0,inst:0}); a.tris+=t*n; a.objs++; a.inst+=n; });
          Object.entries(agg).sort((a,b)=>b[1].tris-a[1].tris).slice(0,14).forEach(([k,a])=>console.log('OK view tri '+(a.tris/1e6).toFixed(2)+'M objs '+a.objs+' inst '+a.inst+' '+k)); console.log('OK view regs '+AFTER.reg.length+' fires '+AFTER.fires.length+' treeImp '+!!treeImpostor()+' treeMeshes '+(WORLD.propMeshes.treeM||[]).map(m=>m.count).join(',')); }
        window.step=()=>{}; return; }
      if(v==='grab'){ run(10); const sh=AFTER.inf.find(q=>q.type==='shield'); if(sh){ sh.x=P.x+1.6; sh.z=P.z+3.2; sh.h=Math.PI; } const z=AFTER.inf[0]; z.x=P.x; z.z=P.z+1.2; startGrab(z); run(15); console.log('OK view grab: grabbed '+!!AFTER.grabbed+' cam '+camera.position.toArray().map(q=>q.toFixed(2))+' near '+camera.near+' hitflash '+getComputedStyle($('hitflash')).opacity+' fade '+$('fade').style.opacity+' crack '+($('aftcrack')?$('aftcrack').style.opacity:'-')+' vign '+getComputedStyle($('vign')).opacity+' flash '+(typeof SKY!=='undefined'?SKY.flash:'')); window.step=()=>{}; return; }
      run(24); AFTER.inf.forEach((z,i)=>{ const c=z.cur&&z.cur.getClip(); console.log('OK view zdiag '+z.model+'/'+z.type+' state '+z.state+' clip '+(c&&c.name)+' runIs '+(z.act.run&&z.act.run.getClip().name)+' fake '+z.fakeRun+' moved '+(d0[i]-Math.hypot(z.x-P.x,z.z-P.z)).toFixed(2)+' m in 0.8 s, ts '+(z.cur&&z.cur.getEffectiveTimeScale().toFixed(2))+' w '+(z.cur&&z.cur.getEffectiveWeight().toFixed(2))); });
      console.log('OK view zdiag defs '+Object.keys(ASSETS.inf).map(n=>n+':'+(ASSETS.inf[n].def.run||'-')).join(' ')); window.step=()=>{}; };
    ready(); }
  if(/^cp(Desk|Gate|Wall|Cars|Fallen|Cart)$/.test(v)){ AFTER.phase='blast'; aftermathWake(); afterReady(()=>{ closeUI(); AFTER.briefed=true; exitInteriorNow(); AFTER.lying=0; AFTER.spawnT=v==='cpWall'?99:0; if(v!=='cpDesk') giveKit('mp5','g17',6,{}); const X=AFTER_CP.x, Z=AFTER_CP.z, rt=s=>routeAt(s); let c;
      if(v==='cpDesk') c=[X-9.2,Z+1.2,X-13.4,Z-5,.02]; if(v==='cpGate') c=[X-22,Z+.5,X,Z-.5,.06]; if(v==='cpWall') c=[X+20,Z+3,X,Z,.08]; if(v==='cpCars'){ const p=rt(96), q=rt(125); c=[p.x,p.z,q.x,q.z,.0]; } if(v==='cpFallen'){ const p=rt(300), q=rt(335); c=[p.x,p.z,q.x,q.z,.06]; } if(v==='cpCart') c=[X-14,Z+.4,X-8.5,Z+3.6,-.1];
      goD(c[0],c[1]); at(c[0],c[1],0,c[2],c[3],c[4]); if(v==='cpWall') for(let k=0;k<4;k++) spawnInfected('normal',X+8+k*1.5,Z-3+k*2,0); run(v==='cpWall'?14:40); at(c[0],c[1],0,c[2],c[3],c[4]); AFTER.lying=0; P.kick=0; camera.position.set(c[0],1.65,c[1]); camera.rotation.set(c[4],P.yaw,0); run(1); updateLighting(camera.position.x,camera.position.y,camera.position.z); console.log('OK view '+v); window.step=()=>{}; }); return; }
  if(v==='ward'||v==='checkpoint'||v==='deadSt'){ AFTER.phase='blast'; aftermathWake(); afterReady(()=>{
    if(v==='ward'){ for(let i=0;i<150;i++) step(1/30); closeUI(); const d=AFTER.doc; at(P.x,P.z,0,d.x,d.z,.12); AFTER.lying=0; for(let i=0;i<5;i++) step(1/30); window.step=()=>{}; return; }
    closeUI(); AFTER.briefed=true; exitInteriorNow(); giveKit('akm','g17',6,{});
    if(v==='checkpoint'){ AFTER.lying=0; goD(AFTER_CP.x-40,AFTER_CP.z-3); at(AFTER_CP.x-40,AFTER_CP.z-3,0,AFTER_CP.x,AFTER_CP.z,.06); run(120); AFTER.lying=0; P.pitch=.05; P.kick=0; camera.rotation.set(.05,P.yaw,0); run(2); window.step=()=>{}; return; }
    goD(560,-92); AFTER.lying=0; at(560,-92,0,560,-60,.05); run(20); P.pitch=.02; camera.rotation.set(0,0,0); AFTER.spawnT=99; for(let k=0;k<6;k++) spawnInfected(['normal','runner','axe','weak','shield','pistol'][k],553+k*2.6,-72+(k%2)*5,0); for(const z of AFTER.inf){ z.state='chase'; z.alerted=9; } run(30); if(/watch/.test(location.search)){ AFTER.spawnT=0; setInterval(()=>{ G.paused=false; $('pause').hidden=true; step(1/30); },33); } else window.step=()=>{}; }); }
  if(v==='gas'){ goD(495,-140); at(507,-133,0,495,-160,.1); run(20); }
  if(v==='gasIn'){ goD(495,-150); at(495-21,-150+(-1.0),0,495-26,-150-5,.02); run(20); }
  if(v==='shopIn'){ goD(600,0); const sh=SHOPLIST.find(s=>!s.svc&&s.type==='convenience')||SHOPLIST[0]; at(sh.cx, sh.z0+1.2, 0, sh.cx, sh.z1, .02); run(30); }
  if(v==='policeSt'){ goD(0,470); at(-20,444,0,0,472,.1); run(30); }
  if(v==='downtownSt'){ goD(600,600); at(452,452,0,585,560,.22); run(30); }
  if(v==='lobbyT'){ goD(600,600); enterTower(0); setTimeout(()=>{ at(INTERIOR.ox+1, INTERIOR.oz-10.5, 0, INTERIOR.ox-6, INTERIOR.oz+6, .12); run(10); G.paused=false; $('pause').hidden=true; },3000); }
  if(v==='corrT'){ goD(600,600); enterTower(0); setTimeout(()=>goFloor(9),3000); setTimeout(()=>{ at(INTERIOR.ox-29, INTERIOR.oz+.3, 0, INTERIOR.ox+30, INTERIOR.oz, .02); run(10); G.paused=false; $('pause').hidden=true; },5200); }
  if(v==='roomT'){ goD(600,600); enterTower(0); setTimeout(()=>goFloor(9),3000); setTimeout(()=>{ const d=DOORS.find(d=>d.room); breakIn(d,false); const sgn=Math.sign(d.z-INTERIOR.oz); at(d.x-.3, d.z+sgn*.9, 0, d.x+3.6, d.z+sgn*6.5, .05); run(10); G.paused=false; $('pause').hidden=true; },5200); }
  if(v==='lodV'){ goD(600,600); at(546,432,0,560,250,.06); run(20); }
  if(v==='lodM'){ goD(600,0); at(546,355,0,560,560,.12); run(20); }
  if(v==='lobby2'){ at(3,21,0,-4.6,16,.05); run(30); }
  if(v==='cafe3'){ at(-11.3,13.2,0,-17,21,.02); run(30); }
  if(v==='storage'){ at(-11,7,0,-6,-6,.05); run(30); }
  if(v==='lab'){ at(-22,6.5,0,-22,-3,-.2); run(30); }
  if(v==='armory'){ at(-22,22.5,0,-28,15,-.12); run(30); }
  if(v==='front'){ at(-6,30.5,0,-30,22,.1); run(40); }
  if(v==='back'){ at(16,-36.3,0,2,-34.3,.06); run(30); }
  if(v==='corr'){ at(-4,10,0,-20,11.6,.0); run(30); }
  if(v==='blood2'){ at(0.6,16,0,0,12.2,-.05); run(20); const b=()=>{bloodBurst(0.2,1.35,13.3, -.1,0,-1, 1.8,0); woundSpray(0.2,1.35,13.3,-.1,0,-1,NPC.nair,'5.56×45mm');}; b(); for(let i=0;i<4;i++) step(1/30); G.paused=true; }
  if(v==='cafe2'){ at(-19,-77.5,0,-19,-84.8,.14); run(30); }
  if(v==='lobbyw'){ at(-4.5,15.5,0,-9.85,13.6,.05); run(30); }
  if(v==='labdoor'){ at(-20.5,10.8,0,-22,8,.22); run(30); }
  if(v==='tunnel2'){ at(-10.3,-25,B1,-8.8,-30,0); run(30); }
  if(v==='cafe'){ at(-2,-56,0,-19,-83,-.04); run(40); }
  if(v==='ctrl'){ at(13,-62.8,B1,26.5,-62,.02); run(30); }
  if(v==='panel'){ at(23.4,-61.2,B1,26.5,-62,.0); run(10); openReactor(); R_.alarms.lop=true; updatePanel(); }
  if(v==='hall'){ at(2,-67.6,B1,9,-89,-.42); run(30); }
  if(v==='hallfloor'){ at(23,-77,HALL,8,-93,.12); run(30); }
  if(v==='turb'){ at(-20,-68,HALL,-20,-100,.08); run(30); }
  if(v==='tunnel'){ at(-10.5,-14,B1,-10.5,-50,0); run(30); }
  if(v==='annex'){ at(-6,-38.5,0,6,-60,.12); run(40); }
  if(v==='blood'){ at(1.5,15.2,0,0,12.17,-.05); run(20); woundSpray(0.3,1.35,13.4,0,0,-1,NPC.nair,'5.56×45mm'); woundSpray(-.4,1.2,13.6,0,-.1,-1,NPC.nair,'9×19mm'); for(let i=0;i<6;i++) bulletHole(-1+i*.35,1.1+Math.sin(i)*.3,12.33,0,0,1,i%2); bloodPool(0.5,13.9,0); run(60); }
  if(v==='dg'){ at(-19,-101.2,0,-19,-110,-.12); run(30); }
  if(v==='flags'){ at(-26,49,0,-20,41.4,.3); run(30); }
  console.log('OK view '+v);
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
