<script>
/* every first-person hand pose, on one picture (only the hands are drawn, so it is quick even in software). Posts the canvas to 127.0.0.1:8931 */
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 const ONLY=/*ONLY*/null, N_=ONLY?ONLY.length:22, C=ONLY?3:4, R=Math.ceil(N_/C), W=1800, H=Math.round(W/C*9/16)*R; let tn=0; const sheet=document.createElement('canvas'); sheet.width=W; sheet.height=H; const sx=sheet.getContext('2d'); const real=renderer.render.bind(renderer); renderer.render=()=>{};
 try{ COMPOSER=null; $('pname').value='T'; VIDEO.crowd=0; startGame(); loop=()=>{}; endGame=()=>{}; G.paused=false; renderer.setPixelRatio(1); renderer.setSize(W,H,false); renderer.setScissorTest(true); renderer.setRenderTarget(null);
  const run=(s)=>{ for(let i=0;i<Math.round(s*60);i++) step(1/60); }, snap=(n)=>{ if(ONLY&&!ONLY.includes(n)) return; if(P.inCar) driveTick(.016); const w=W/C,h=H/R,x=tn%C*w,y=H-h-Math.floor(tn/C)*h; tn++; vmCam.aspect=w/h; vmCam.updateProjectionMatrix(); const v=new THREE.Vector4(x,y,w,h); renderer.setViewport(v); renderer.setScissor(v); renderer.setClearColor(0x6d757c,1); renderer.autoClear=true; real(vmScene,vmCam); sx.drawImage(renderer.domElement,x,H-h-y,w,h,x,H-h-y,w,h); console.log('T '+tn+' '+n); };
  const part=(n,f)=>{ try{ f(); }catch(e){ console.log('ERR '+n+' '+e.stack.replace(/\n/g,' | ').slice(0,500)); tn++; } };
  const reset=()=>{ for(const a of ACTORS) if(a.T_) a.gone=true; G.arrest=null; G.surrendered=false; P.x=2000;P.z=2000;P.y=0;P.yaw=0;P.pitch=0;P.hp=100;P.stunT=P.tasedT=0;P.card=null;P.eat=null;P.inCar=null;P.handsT=0;KEYS.KeyW=KEYS.ShiftLeft=false;MELEE.on=false;JACK.on=false;SL.climb=null;G.cur='none';P.ads=0;P.reloadT=0;P.carry=null;INPUT.down=false;setViewWeapon(null);armsHide(); if(CUFFS)CUFFS.visible=false; if(CARDH)CARDH.visible=false; if(FOODVM)FOODVM.visible=false; if(EXTVM)EXTVM.visible=false; if(DRIVE.g) DRIVE.g.visible=false; vmCam.fov=60; };
  part('rest',()=>{ reset(); run(.8); snap('rest'); }); part('run',()=>{ reset(); KEYS.KeyW=KEYS.ShiftLeft=true; run(1); snap('run'); });
  part('jab',()=>{ reset(); run(.4); INPUT.clicked=true; run(.16); snap('jab'); run(.02); });
  part('cross',()=>{ reset(); run(.4); meleeGo(1); run(.2); snap('cross'); });
  part('up',()=>{ reset(); P.handsT=3; run(.7); snap('hands up'); });
  part('vault',()=>{ reset(); P.x=1000;P.z=1000; solid(999,0,999,1001,1.1,999.2,{}); tryClimb(); run(.3); snap('vault'); });
  part('jack',()=>{ reset(); JACK.on=true; Object.assign(JACK,{t:.3,lead:.4,opt:{},V:null,a:{}}); for(let i=0;i<40;i++) armsJack(.016); snap('handle'); JACK.t=.4+.5; for(let i=0;i<40;i++) armsJack(.016); snap('collar'); JACK.on=false; });
  part('car',()=>{ reset(); const V=VEH.find(v=>!v.gone&&VSPEC[v.type]&&VSPEC[v.type].cab&&v.model&&!v.model.noSteer)||VEH.find(v=>VSPEC[v.type]&&VSPEC[v.type].cab); P.x=V.x;P.z=V.z; takeCar(V); camMode=1; run(.3); snap('wheel'); V.steer=.35; for(let i=0;i<30;i++) driveTick(.016); snap('turning'); V.steer=0; DRIVE.press=null; radioPick=()=>{}; radioPress(1); for(let i=0;i<17;i++) driveTick(.016); snap('radio'); DRIVE.press=null; exitCar(); run(.2); });
  part('card',()=>{ reset(); if(!CARDH) makeCardHand(); CARDH.visible=true; CARDH.position.set(-.045,-.05,-.33); CARDH.rotation.set(1.25,.1,-.1); snap('card'); });
  part('pick',()=>{ reset(); if(!LPICK) buildPickVM(); LPICK.visible=true; LPICK.position.set(.005,-.03,-.25); LPICK.rotation.set(.42,0,0); snap('pick'); LPICK.visible=false; });
  part('search',()=>{ reset(); if(!SRCHVM) buildSearchVM(); SRCHVM.visible=true; SRCHVM.position.set(0,-.07,-.3); SRCHVM.rotation.set(.5,0,0); snap('search'); SRCHVM.visible=false; });
  part('cuffs',()=>{ reset(); CUFFS.visible=true; CUFFS.position.set(0,.07,0); snap('cuffs'); });
  part('food',()=>{ reset(); showFood('can'); FOODVM.position.set(.0,-.1,-.28); FOODVM.rotation.set(.9,0,0); snap('can'); });
  part('guns',()=>{ for(const [id,q] of [['m4','hip'],['m4','aim'],['g17','reload'],['g17','hip']]){ reset(); const w=WMAP[id]; if(w.slot==='side'){G.side=id;G.cur='side';}else{G.prim=id;G.cur='prim';} refill(id); const t0=performance.now(); setViewWeapon(id); console.log('T equip '+id+' '+(performance.now()-t0).toFixed(0)+' ms'); if(q==='aim') INPUT.rdown=true; run(.5); if(q==='reload'){ G.ammo[id].mag=2; startReload(); run(w.reload*.45); } snap(id+' '+q); if(q==='reload'){ run(w.reload*.16); snap('g17 mag in'); run(w.reload*.16); snap('g17 rack'); } INPUT.rdown=false; } });
  part('suit',()=>{ reset(); P.outfit='suit'; run(.8); snap('suit'); P.outfit='uniform'; });
 }catch(e){ console.log('ERR '+e.stack.replace(/\n/g,' | ')); }
 fetch('http://127.0.0.1:8931/',{method:'POST',body:sheet.toDataURL()}); };
setTimeout(__go,500);
</script>
