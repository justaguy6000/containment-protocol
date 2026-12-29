'use strict';
// ======================================================================
//  The opening: while the game downloads its models and builds the city, a slow slideshow of
//  in-game renders (downtown, the institute, interiors, cars) drifts across the screen — each one
//  panning and zooming gently, crossfading into the next, with the location's name in the corner
//  and the loading progress at the bottom. When everything is ready it waits for a key or a click,
//  then the slideshow carries on dimmed behind the main menu (difficulty, graphics, settings).
//  Pure HTML/CSS: the panning runs on the compositor, so it stays smooth while the city is built.
// ======================================================================
const INTRO = {
  slides: [
    ['01', 'Downtown', 'Grand Helix Hotel · Meridian Tower'],
    ['02', 'Helix Biocontainment Institute', 'Laboratory Rd'],
    ['03', 'Market District', 'Kessler Ave'],
    ['04', 'Downtown', 'rush hour'],
    ['05', 'The Institute', 'main lobby'],
    ['06', 'Eastside Expressway', 'exit 4 · airport'],
    ['07', 'Civic District', 'First City Bank'],
    ['08', 'Downtown', 'after dark'],
    ['09', 'Helix Regional Airfield', 'apron'],
    ['10', 'City streets', 'in the rain'],
    ['11', 'Notaburger', 'open late'],
    ['12', 'The Institute', 'containment wing'],
  ],
  i: -1, el: null, ready: false, gone: false, t: null,
};
function introBuild() {
  const css = document.createElement('style');
  css.textContent = `
#intro{position:fixed;inset:0;z-index:60;background:#000;overflow:hidden;cursor:default;transition:opacity 1.2s ease}
#intro.behind{z-index:auto;opacity:.6;pointer-events:none}
#intro.out{opacity:0;pointer-events:none}
#intro .sl{position:absolute;inset:-6%;background-size:cover;background-position:center;opacity:0;transition:opacity 1.8s ease;will-change:transform,opacity}
#intro .sl.on{opacity:1}
#intro .sl.kb0{animation:kb0 11s linear forwards}#intro .sl.kb1{animation:kb1 11s linear forwards}
#intro .sl.kb2{animation:kb2 11s linear forwards}#intro .sl.kb3{animation:kb3 11s linear forwards}
@keyframes kb0{from{transform:scale(1.02) translate(-2%,1%)}to{transform:scale(1.14) translate(2%,-1%)}}
@keyframes kb1{from{transform:scale(1.14) translate(2%,0)}to{transform:scale(1.03) translate(-2%,1%)}}
@keyframes kb2{from{transform:scale(1.05) translate(0,-2%)}to{transform:scale(1.15) translate(-1%,2%)}}
@keyframes kb3{from{transform:scale(1.12) translate(-1%,2%)}to{transform:scale(1.02) translate(1%,-2%)}}
#intro .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.62) 100%),linear-gradient(to top,rgba(0,0,0,.75),rgba(0,0,0,0) 32%)}
#intro .bars:before,#intro .bars:after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000;z-index:2}
#intro .bars:before{top:0}#intro .bars:after{bottom:0}
#intro .ttl{position:absolute;right:5vw;top:12vh;z-index:3;text-align:right;font:800 clamp(40px,7vw,96px)/.9 "Barlow Condensed",sans-serif;text-transform:uppercase;color:#fff;letter-spacing:.01em;text-shadow:0 4px 30px rgba(0,0,0,.6)}
#intro .ttl span{display:block;color:var(--amber,#f2c230)}
#intro .cap{position:absolute;left:5vw;bottom:13vh;z-index:3;color:#fff;font:700 clamp(18px,2.2vw,30px) "Barlow Condensed",sans-serif;text-transform:uppercase;letter-spacing:.06em;text-shadow:0 2px 12px #000;transition:opacity .8s}
#intro .cap small{display:block;font:500 clamp(12px,1.2vw,16px) Barlow,sans-serif;letter-spacing:.12em;color:#d8d8d8;opacity:.85}
#intro .ld{position:absolute;right:5vw;bottom:9.5vh;z-index:3;display:flex;align-items:center;gap:12px;color:#eee;font:600 14px Barlow,sans-serif;text-shadow:0 1px 6px #000;max-width:60vw}
#intro .spin{width:18px;height:18px;border:3px solid rgba(255,255,255,.25);border-top-color:var(--amber,#f2c230);border-radius:50%;animation:spn 1s linear infinite;flex:none}
@keyframes spn{to{transform:rotate(360deg)}}
#intro .bar{position:absolute;left:0;bottom:7vh;height:3px;z-index:3;background:var(--amber,#f2c230);width:0;transition:width .6s ease}
#intro .go{animation:pulse 1.6s ease-in-out infinite;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
@keyframes pulse{50%{opacity:.35}}
#intro.behind .ttl,#intro.behind .cap,#intro.behind .ld,#intro.behind .bar,#intro.behind .bars{display:none}`;
  document.head.appendChild(css);
  const el = INTRO.el = document.createElement('div'); el.id = 'intro';
  el.innerHTML = `<div class="sl"></div><div class="sl"></div><div class="vig"></div><div class="bars"></div>
    <div class="ttl">Containment<span>Protocol</span></div><div class="cap"></div>
    <div class="bar"></div><div class="ld"><div class="spin"></div><div class="msg">Starting up…</div></div>`;
  document.body.appendChild(el);
  for (const [f] of INTRO.slides) { const im = new Image(); im.src = 'assets/intro/' + f + '.jpg'; } /* warm the cache */
  introNext(); INTRO.t = setInterval(introNext, 7000);
  INTRO.poll = setInterval(introPoll, 250);
  const go = e => { if (!INTRO.ready || INTRO.gone) return; if (e && e.type === 'keydown' && /^(F\d+|Tab)$/.test(e.key)) return; introToMenu(); };
  addEventListener('keydown', go); el.addEventListener('click', go);
}
function introNext() {
  if (!INTRO.el) return; const S = INTRO.slides; INTRO.i = (INTRO.i + 1) % S.length;
  const [f, place, sub] = S[INTRO.i], L = INTRO.el.querySelectorAll('.sl'), cur = L[INTRO.i % 2], old = L[(INTRO.i + 1) % 2];
  cur.style.backgroundImage = `url(assets/intro/${f}.jpg)`; cur.className = 'sl'; void cur.offsetWidth; cur.className = 'sl on kb' + (INTRO.i % 4);
  old.classList.remove('on');
  const cap = INTRO.el.querySelector('.cap'); cap.style.opacity = 0; setTimeout(() => { cap.innerHTML = `${place}<small>${sub}</small>`; cap.style.opacity = 1; }, 700);
}
function introPoll() {
  if (typeof G !== 'undefined' && G) { introEnd(); return; } /* the game has started (or a test started it directly) */
  const L = document.getElementById('loading'), B = document.getElementById('startbtn'), msg = INTRO.el.querySelector('.msg'), bar = INTRO.el.querySelector('.bar');
  if (B && !B.disabled) {
    if (!INTRO.ready) { INTRO.ready = true; bar.style.width = '100%'; INTRO.el.querySelector('.spin').style.display = 'none'; msg.className = 'msg go'; msg.textContent = 'Press any key to continue'; INTRO.el.style.cursor = 'pointer'; }
    return;
  }
  if (L && L.textContent) { msg.textContent = L.textContent; const m = L.textContent.match(/([\d.]+) of ([\d.]+) MB/); bar.style.width = m ? (Math.min(1, m[1] / m[2]) * 85).toFixed(1) + '%' : /Building/.test(L.textContent) ? '92%' : bar.style.width; }
}
function introToMenu() { INTRO.gone = true; const el = INTRO.el; el.classList.add('out'); setTimeout(() => { const m = document.getElementById('menu'); if (m && m.parentNode) m.parentNode.insertBefore(el, m); /* between the canvas and the menu */ el.classList.remove('out'); el.classList.add('behind'); }, 1200); }
function introEnd() { clearInterval(INTRO.t); clearInterval(INTRO.poll); if (INTRO.el) INTRO.el.remove(); INTRO.el = null; INTRO.gone = true; }
if (!/[?&](nointro|test)=1/.test(location.search) && !/\/out\//.test(location.pathname)) introBuild(); /* tests render from out/: no intro */
