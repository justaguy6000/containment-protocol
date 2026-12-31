<script>
window.onerror=(m,s,l,c,e)=>console.log('ERR '+m+' '+s+' '+l+':'+c); addEventListener('unhandledrejection',e=>console.log('ERR rejection '+(e.reason&&e.reason.stack||e.reason)));
const L=(...a)=>console.log('T '+a.join(' '));
const W=(ms,f)=>setTimeout(()=>{try{f()}catch(e){console.log('ERR '+e.stack)}},ms);
const __go=()=>{ if(typeof NPC==='undefined'||!NPC.ramirez||$('startbtn').disabled){setTimeout(__go,300);return;}
 try{ renderer.render=()=>{}; renderer.clear=()=>{}; renderer.clearDepth=()=>{}; COMPOSER=null; $('pname').value='Tester'; startGame(); COMPOSER=null; G.paused=false; INPUT.locked=true; $('pause').hidden=true;
  const st=()=>`cur ${DIST.cur} pending ${DIST.pending} loadscr ${$('loadscr')?!$('loadscr').hidden:'-'} built ${Object.keys(DIST.built)} P ${P.x.toFixed(0)},${P.z.toFixed(0)} frames ${FR}`;
  let FR=0; window.requestAnimationFrame=f=>setTimeout(()=>{FR++;f(performance.now())},50); loop();
  W(1500,()=>{ G.paused=false; L('start', st());
   // the static cars in the lab's front lot
   const s=STATIC_CARS.find(c=>Math.hypot(c.x+32.4,c.z-33.2)<1); L('static cars', STATIC_CARS.length, 'front-lot car found', !!s);
   P.x=-32.4; P.z=31; P.y=0; const v=carNear(); L('carNear static', v&&v.isStatic, 'label', carLabel(v));
   carMenu(v); L('menu', G.ui, [...document.querySelectorAll('#dopts button, .opt, #dlg button')].map(b=>b.textContent).join(' | ').slice(0,120));
   /* now and then this space gets a police car: you just get in, and no menu opens */ if(!P.inCar) dlg.opts.find(o=>/Smash/.test(o[0]))[1](); L('stole static: inCar', !!P.inCar, 'type', PCAR.type, 'hidden ranges', s.ranges.length, 'col off', s.cols.every(b=>b.off));
   exitCar(); const own=PCAR; P.inCar=null; const old0=VEH.find(V=>V.owned&&V!==PCAR); L('old patrol car owned', !!old0, old0&&carLabel(old0));
   // police car from the station lot
   cheatCmd('tp:'+TP_SPOTS.findIndex(t=>t[0]==='Police station'));
  });
  W(5000,()=>{ G.paused=false; L('after tp police', st());
   const pc=STATIC_CARS.find(c=>c.type==='police'&&c.dist==='commerce'); if(pc){ P.x=pc.x; P.z=pc.z-2.6; const v=carNear(); L('police car near', v&&carLabel(v)); carMenu(v); L('in police car', !!P.inCar, PCAR.type, 'stars', WANTED.stars); exitCar(); } else L('no static police car in commerce');
   Object.assign(WANTED,{stars:0,hot:false,cold:false});
   cheatCmd('tp:'+TP_SPOTS.findIndex(t=>/Grand Helix/.test(t[0])));
  });
  W(9000,()=>{ G.paused=false; L('after tp downtown', st(), 'interacts Enter', INTERACTS.filter(i=>/^Enter /.test(i.label||'')).length);
   P.x=495; P.z=380; });
  W(13000,()=>{ G.paused=false; L('walked into stores', st()); P.z=400; });
  W(17000,()=>{ G.paused=false; L('back to downtown', st());
   const t=VEH.find(V=>V.traffic&&!V.gone&&!V.amb&&V.g.visible); /* a district traffic car: ambient ones keep moving with their lane */ if(t){ t.cur=0; P.x=t.x+1.5; P.z=t.z; const v=carNear(); L('traffic near', v===t, v&&carLabel(v)); if(v){ carMenu(v); dlg.opts[0][1](); setTimeout(()=>{ L('carjacked', !!P.inCar, 'stars', WANTED.stars, 'driver out', !!ACTORS.find(q=>q.name==='Driver'&&!q.gone)); console.log('DONE'); },2500); } } else L('no district traffic car here');
   if(!t) console.log('DONE'); });
 }catch(e){console.log('ERR '+e.stack)} };
setTimeout(__go,500);
</script>
