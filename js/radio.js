'use strict';
// ======================================================================
//  The Helix FM announcer: a deep voice between the songs. He names the
//  station when the music changes to follow what you're doing, says what's
//  next, and now and then reads the news, weather, traffic or an ad. The
//  music dips while he talks. He waits for people who are speaking to you,
//  and only news and station calls get through while you're being chased.
//  Lines: tools/voice/radio.json (Kokoro, .github/workflows/radio.yml) →
//  assets/voice/radio.ogg + radio.json.
// ======================================================================
const DJ = { idx: null, buf: null, loading: false, src: null, until: 0, next: 0, on: 0, duck: 1, mood: null, q: null, last: {}, n: 0, seg: 0, raid: false };
function djLoad() { if (DJ.loading || DJ.buf || !AU.ctx) return; DJ.loading = true; const again = () => setTimeout(() => { DJ.loading = false; }, 8000);
  fetch('assets/voice/radio.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => fetch('assets/voice/radio.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => AU.ctx.decodeAudioData(b)).then(b => { DJ.idx = j; DJ.buf = b; })).catch(again); }
/* is a radio playing that you can hear? In the car, or on foot with Music On Foot; not the quiet music inside buildings */
function djAudible() { return MUS.on && VIDEO.music > 0 && VIDEO.dj !== false && G && !G.ended && !G.paused && musicWanted() && MUS.station !== 2 && !musicIndoors() && (P.inCar || VIDEO.musicFoot) && ((MUS.el && !MUS.el.paused) || (MUS.frame && MUS.playing)); }
function djStop() { if (DJ.src) { try { DJ.src.stop(); } catch (e) {} DJ.src = null; } DJ.until = 0; }
/* a line from a category, not the one he said last time */
function djSay(cat) {
  const L = DJ.idx && DJ.idx[cat]; if (!L || !L.length || !AU.ctx || !DJ.buf) return false; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === DJ.last[cat]) i = (i + 1) % L.length; DJ.last[cat] = i; const l = L[i];
  djStop(); const c = AU.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = DJ.buf; g.gain.value = Math.min(1.5, VIDEO.music * 2.4) * (P.inCar ? 1 : .75); s.connect(g); g.connect(AU.master); s.start(c.currentTime + .35, l.o, l.d); /* after the music has dipped */
  DJ.src = s; const now = performance.now(); DJ.until = now + (l.d + .5) * 1000; DJ.next = now + rand(75, 140) * 1000; DJ.n++; DJ.said = [cat, l.t];
  if (typeof SPEECH !== 'undefined') { SPEECH.skip = true; try { say('Helix FM', l.t, false, l.d + .8); } finally { SPEECH.skip = false; } } /* subtitle only: the voice is already playing */
  return true;
}
/* what to talk about next, from what's going on */
function djTopic() {
  const h = SKY.h, st = WANTED.stars; if (typeof AFTER !== 'undefined' && AFTER.dead) return 'after'; if (st >= 2) return 'wanted'; if (G.raidDone && !DJ.raid) { DJ.raid = true; return 'raid'; }
  const day = h < 5 || h >= 21 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', sky = SKY.rain > .2 ? 'rain' : SKY.cloud > .6 ? 'cloud' : h > 6 && h < 19 ? 'clear' : 'traffic';
  return ['ident', 'news', sky, 'next', 'ads', 'traffic', day, 'next', 'news', 'ads'][DJ.seg++ % 10];
}
function djTick(dt) {
  if (!G) return; djLoad(); const now = performance.now(), aud = djAudible(); if (!aud && DJ.src && now < DJ.until) djStop(); if (DJ.src && now >= DJ.until) DJ.src = null;
  DJ.duck += ((DJ.src ? .26 : 1) - DJ.duck) * Math.min(1, dt * (DJ.src ? 7 : 2.2)); if (!aud) { DJ.on = 0; return; }
  if (!DJ.on) { DJ.on = now; if (!(DJ.next > now + 14000)) DJ.next = now + rand(12, 22) * 1000; if (DJ.mood == null) DJ.mood = MUS.mood; }
  /* the station followed what you're doing: name the new one (not every time it flips back and forth) */
  if (DJ.mood !== MUS.mood) { DJ.mood = MUS.mood; if (!(DJ.moodT > now)) DJ.q = { cat: MUS.mood, by: now + 9000, at: now + 1600 }; }
  if (DJ.src || !DJ.buf) return; const talk = (typeof speechBusy === 'function' && speechBusy()) || G.ui; if (talk) return;
  if (DJ.q) { if (now > DJ.q.by) DJ.q = null; else if (now > DJ.q.at) { const c = DJ.q.cat; DJ.q = null; if (djSay(c)) DJ.moodT = now + 45000; } return; }
  if (now > DJ.next && now - DJ.on > 6000) { if (MUS.mood === 'chase' && WANTED.stars < 2) { DJ.next = now + 15000; return; } djSay(djTopic()); }
}
/* the built-in songs: he can name the next one */
{ const _mn = musicNext; musicNext = function (auto) { const st = MUS.station; _mn(auto); if (!DJ.buf || !djAudible() && !auto) return; const now = performance.now(); if (st !== MUS.station && !MUS.station) DJ.q = { cat: 'ident', by: now + 8000, at: now + 900 }; else if (auto && !MUS.locKey && Math.random() < .7) DJ.q = { cat: 'track' + MUS.i, by: now + 9000, at: now + 400 }; };
  const _mt = musicTick; let t0 = 0; musicTick = function () { const n = performance.now(), dt = Math.min(.1, (n - (t0 || n)) / 1000); t0 = n; djTick(dt); _mt(); }; }
