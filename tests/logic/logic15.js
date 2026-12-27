<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c); addEventListener('unhandledrejection',e=>console.log('ERR rejection '+(e.reason&&e.reason.stack||e.reason)));
const L=(...a)=>console.log('T '+a.join(' '));
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; if(typeof COMPOSER!=='undefined') COMPOSER=null;
  $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; damagePlayer=()=>{};
  const f2=v=>(+v).toFixed(2); const run=(s)=>{ for(let i=0;i<s*30;i++){ if(G.ended||(G.pendingEnd&&G.pendingEnd.t<=0)) break; step(1/30);} };
  const w0=gearWeight(); openInv(); L('inv open', G.ui, 'weight', f2(w0));
  invSel='eside'; unequipSlot('side'); L('sidearm moved to slot', JSON.stringify(INV.slots[0]&&INV.slots[0].id), 'G.side', G.side, 'weight same', f2(gearWeight()));
  useItem(0, INV.slots[0]); L('re-equipped', G.side, 'slot0', INV.slots[0]);
  G.money=1000; buyOutfit('civ'); INV.add({t:'mask'}); L('wardrobe bought', INV.slots.filter(Boolean).map(itemName).join(' / '), 'money', G.money);
  closeUI();
  // crime, then change clothes out of sight
  P.x=5; P.z=17.4; crime(3,'test'); L('knownLook', WANTED.knownLook);
  P.x=-7.5; P.z=-12; run(1); const i=INV.slots.findIndex(it=>it&&it.t==='outfit'); useItem(i, INV.slots[i]); L('changed: outfit', P.outfit, 'disguised', isDisguised());
  P.x=-25; P.z=28.5; const g=spawnPolice(-15,28.5,1,false)[0]; g.x=-15; g.z=28.5; g.role='hunt'; L('cop 10 m away, disguised (should be false)', huntersSee(), 'raw sight', huntersSeeRaw());
  g.x=-23; L('cop 2 m away recognises you (should be true)', huntersSee()); const o=P.outfit; P.outfit='uniform'; g.x=-15; L('undisguised at 10 m (should be true)', huntersSee()); P.outfit=o;
  // pickups from a dead robber
  const r=spawnRobber(-20,0,'hold'); damageActor(r, 999, 'player'); L('pickups', PICKUPS.length, PICKUPS[0]&&itemName(PICKUPS[0].it));
  const nfree=INV.free(); takePickup(PICKUPS[PICKUPS.length-1]); L('picked up into slot', nfree, itemName(INV.slots[nfree]));
  // talk to a pedestrian
  { const px=P.x,pz=P.z; P.x=0; P.z=40; let n=0; while(districtTick()&&n<6) n++; P.x=px; P.z=pz; } const ped=ACTORS.find(a=>a.role==='ped'); Object.assign(WANTED,{stars:0,hot:false,cold:false}); G.rogue=false; genericTalk(ped); L('ped talk dialog', G.ui, $('dname').textContent, '|', $('dtext').textContent.slice(0,60)); closeUI();
  // radio sightings
  G.phase='shift'; P.x=-26; P.z=15; G.time=G.raidAt-171; run(2); L('radio', [...document.querySelectorAll('#subs .sub')].map(e=>e.textContent).filter(t=>t.includes('SUV')).join(' | ').slice(0,140));
  // save/load
  for(const a of ACTORS) if(a.team==='robber'&&!a.gone) removeActor(a); G.phase='shift'; L('save', saveGame()); const S=readSave(); INV.slots=[null,null,null,null,null,null]; applySave(S); L('inv after load', INV.slots.filter(Boolean).map(itemName).join(' / '), 'outfit', P.outfit);
  console.log('DONE');
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
