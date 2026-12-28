<script>
// Real door models, shop fittings (fridges you open, shelves you buy from, payphone), tools, construction sites, lib-building colliders.
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; COMPOSER=null;
  $('pname').value='Tester'; VIDEO.render=4; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const log=m=>console.log('T '+m), frame=()=>{ worldTick(1/30); step(1/30); }, run=n=>{for(let i=0;i<n;i++)frame();};
  for(const k of ['ext','glass','int']){ const K=KITS.doors[k]; log('door kit '+k+': '+(K?('leaf parts '+K.leaf.length+' frame '+K.frame.length+' aspect '+K.leafAspect.toFixed(2)+' frameTop '+K.frameTop.toFixed(2)+' double '+K.double):'MISSING')); if(!K) log('ERR door kit '+k+' missing'); }
  log('fridge '+(KITS.fridge?('body '+KITS.fridge.body.length+' door '+KITS.fridge.door.length+' size '+[KITS.fridge.w,KITS.fridge.h,KITS.fridge.d].map(v=>v.toFixed(2)).join('x')):'MISSING'));
  for(const k of ['snackshelf','payphone','crane','scaffold','excavator','mixer','bricks']){ const p=ASSETS.props[k]; log('prop '+k+': '+(p?p.size.toArray().map(v=>v.toFixed(2)).join('x'):'MISSING')); if(!p) log('ERR prop '+k+' missing'); }
  // the market: shops and entrances
  P.x=560; P.z=-100; P.y=0; run(200);
  const ents=INTERACTS.filter(i=>i.dyn&&/Open the door|Walk in/.test(i.dyn())); log('entrances near market '+ents.length);
  const withKit=Object.values(DIST.built).length; let kitE=0, allE=0; for(const it of INTERACTS){ const s=it.dyn&&it.dyn(); if(s&&/Open the door/.test(s)) allE++; } 
  const shops=SHOPLIST.filter(s=>s.type==='convenience'||s.type==='liquor'||s.type==='pharmacy'); log('grocery-type shops loaded '+shops.length+' fridges '+(KITS.fridges||[]).length+' shelf interacts '+INTERACTS.filter(i=>i.dyn&&/Browse/.test(i.dyn())).length+' payphones '+INTERACTS.filter(i=>i.dyn&&/payphone/.test(i.dyn())).length);
  const fr=(KITS.fridges||[])[0]; if(fr){ const it=INTERACTS.find(i=>i.dyn&&/fridge/.test(i.dyn())); it.act(); run(30); log('fridge after E: open '+fr.open.toFixed(2)+' ui '+G.ui); closeUI(); }
  else log('ERR no fridges in loaded shops');
  // buying and tools
  G.money=500; const n0=INV.slots.filter(Boolean).length; takeGoods(null,'Crowbar',28,{t:'tool',id:'crowbar'}); log('crowbar in inventory '+hasTool('crowbar')+' name '+itemName({t:'tool',id:'crowbar'})+' wt '+itemWt({t:'tool',id:'crowbar'}));
  // lib building colliders hug the street-level walls
  const lib=BLIB.all.slice(0,6).map(e=>e.name+' bbox '+e.w.toFixed(1)+'x'+e.d.toFixed(1)+' walls '+(e.fp[1]-e.fp[0]).toFixed(1)+'x'+(e.fp[3]-e.fp[2]).toFixed(1)); log('lib footprints: '+lib.join(' | '));
  // downtown edge: construction sites
  P.x=905; P.z=700; run(260); let cranes=0; for(const [id,list] of (WORLD.propReg.crane||new Map())) cranes+=list.length; log('cranes placed near the downtown edge '+cranes+' excavators '+[...(WORLD.propReg.excavator||new Map()).values()].reduce((a,l)=>a+l.length,0));
  if(!cranes) log('ERR no construction sites at the downtown edge');
  log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
