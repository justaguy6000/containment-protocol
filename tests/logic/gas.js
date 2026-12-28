<script>
// Gas stations (model, clerk, pumps, hot dogs), fuel use, and casual/formal talk.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  log('gas model parts '+(KITS.gas?KITS.gas.length:'MISSING')+' hotdog prop '+!!ASSETS.props.hotdog); if(!KITS.gas) log('ERR gas station model missing');
  P.x=495; P.z=-150+18; P.y=0; run(200);
  const st=GAS.stations.find(s=>Math.abs(s.x-495)<1); log('station '+(st&&st.name)+' prices '+(st&&st.prices.join('/'))+' clerk '+!!(st&&st.clerk)+' interacts '+INTERACTS.filter(i=>i.dyn&&/pump|clerk|hot dog|snack|fridge/i.test(i.dyn())).length);
  if(!st) log('ERR no gas station built');
  // talk to the clerk
  gasClerk(st); log('clerk dialogue open '+G.ui+' reg '+st.clerk.reg); closeUI();
  // fuel: drive, run dry, refuel
  const V=VEH.find(U=>U!==PCAR&&!U.gone&&U.g.parent)||PCAR; takeCar(V,false,true); P.inCar=PCAR; PCAR.fuel=.02; KEYS.KeyW=true; run(200); KEYS.KeyW=false; log('after driving on 2%: fuel '+PCAR.fuel.toFixed(3)+' v '+PCAR.v.toFixed(1)+' (empty = no power)'); if(!(PCAR.fuel<.02)) log('ERR fuel did not drain'); PCAR.fuel=0; log('empty tank gives power: '+fuelTick(PCAR,1/30,1)); if(fuelTick(PCAR,1/30,1)) log('ERR an empty tank still has power');
  PCAR.v=0; exitCar(); PCAR.x=P.x+2; PCAR.z=P.z; placeVehicle(PCAR); G.money=200; const m0=G.money; pumpMenu(st); log('pump menu '+G.ui); const b=[...document.querySelectorAll('#dlg button, #dlg .opt, #dlg li')]; closeUI();
  PCAR.fuel=0; const need=TANK_GAL; G.money=200; (function(){ const f=PCAR.fuel; })(); 
  // fill up via the same code path as the first option
  pumpMenu(st); dlgPick(0); log('after fill-up: fuel '+Math.round(PCAR.fuel*100)+'% money '+m0+' -> '+G.money.toFixed(2)); if(PCAR.fuel<.9) log('ERR refuel failed');
  closeUI(); hotdogMenu(st); closeUI(); const hp0=P.hp=50; eatNow('hot dog',14); log('hot dog: hp 50 -> '+P.hp);
  // talk registers
  const regs={casual:0,formal:0}; for(let i=1;i<=200;i++) regs[talkRegister({id:i})]++; log('registers over 200 people '+JSON.stringify(regs));
  const L=talkLines({id:3}); log('sample ('+L.reg+'): '+L.open+' | '+L.small()+' | '+L.news()+' | '+L.extra[1][1]());
  const L2=talkLines({id:4}); log('sample ('+L2.reg+'): '+L2.open+' | '+L2.news()+' | '+L2.time()+' | '+L2.bye());
  log('DONE');
 }catch(e){console.log('ERR '+String(e.stack).split('\n').slice(0,5).join(' | '))} };
setTimeout(__go,500);
</script>
