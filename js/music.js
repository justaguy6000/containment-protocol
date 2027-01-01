'use strict';
// ======================================================================
//  Music: the car radio. "Helix FM" plays the built-in royalty-free tracks
//  (assets/music, CC0); "Your playlist" plays a link you paste in Video
//  Settings — YouTube (playlist or video), Spotify or SoundCloud — through
//  (or your own music files, added per station and kept in this browser; those play first and also work on claude.ai)
//  that service's own embedded player. N = next track / station,
//  Shift+N = radio on/off. Plays in the car (and on foot if you turn
//  "Music On Foot" on); pauses with the game.
// ======================================================================
const MUSIC_TRACKS = [['assets/music/track0.ogg', 'Midnight Cruiser — Zane Little'], ['assets/music/track1.ogg', 'Lofi Loop — omfgdude'], ['assets/music/track2.ogg', 'Chill Lofi — omfgdude'], ['assets/music/track3.ogg', 'Night Shift — Helix FM']];
const MUS = { on: true, failed: {}, station: 1, i: 0, el: null, frame: null, frameUrl: '', mood: 'cruise', moodT: 0, local: {} };
/* on claude.ai the game runs in a frame that may not show other sites' players: there, your own music files are the way */
try { MUS.noEmbed = window.top !== window.self && !/github\.io$|^localhost$|^127\./.test(location.hostname); } catch (e) { MUS.noEmbed = true; }
/* your own music files, per station, kept in this browser (IndexedDB) — they never leave your computer */
const MUSDB = { db: null };
function musDb() { return MUSDB.db || (MUSDB.db = new Promise((res, rej) => { try { const r = indexedDB.open('cp_music', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } })); }
function musLoadLocal() { musDb().then(db => { const q = db.transaction('files').objectStore('files').getAll(); q.onsuccess = () => { for (const k in MUS.local) for (const f of MUS.local[k]) URL.revokeObjectURL(f.url); MUS.local = {}; for (const r of q.result) (MUS.local[r.mood] = MUS.local[r.mood] || []).push({ id: r.id, name: r.name.replace(/\.[a-z0-9]+$/i, ''), url: URL.createObjectURL(r.blob) }); MUS.locKey = null; if (typeof musLocalDraw === 'function') musLocalDraw(); }; }).catch(() => {}); }
function musAddFiles(mood, files) { const list = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|ogg|wav|flac|aac|opus|webm)$/i.test(f.name)); if (!list.length) return;
  for (const f of list) (MUS.local[mood] = MUS.local[mood] || []).push({ name: f.name.replace(/\.[a-z0-9]+$/i, ''), url: URL.createObjectURL(f) }); MUS.locKey = null; MUS.station = 1;
  musDb().then(db => { const st = db.transaction('files', 'readwrite').objectStore('files'); for (const f of list) st.add({ mood, name: f.name, blob: f }); }).catch(() => toast('♪ Added for this session (your browser won\'t keep them).', 3)); }
function musClear(mood) { for (const f of MUS.local[mood] || []) URL.revokeObjectURL(f.url); MUS.local[mood] = []; MUS.locKey = null;
  musDb().then(db => { const st = db.transaction('files', 'readwrite').objectStore('files'), q = st.getAll(); q.onsuccess = () => { for (const r of q.result) if (r.mood === mood) st.delete(r.id); }; }).catch(() => {}); }
musLoadLocal();
/* three stations that follow what you're doing: cruising around, committing crimes, running from the police */
const MOODS = [['cruise', 'Cruising'], ['crime', 'Crime'], ['chase', 'Chase'], ['indoor', 'Indoors (24% volume)'], ['lawn', 'One More Lawn (radio button 3)']];
/* which list plays: button 3 on the car radio has its own; button 2 follows what you're doing */
const musMood = () => MUS.station === 2 ? 'lawn' : MUS.mood;
const MOOD_DEFAULT = { cruise: 'https://music.youtube.com/playlist?list=PLPw6o4Kt07uE', crime: 'https://music.youtube.com/playlist?list=PLbq0UAar-mnU', chase: 'https://music.youtube.com/playlist?list=PLU6BKp6LFocg', lawn: 'https://www.youtube.com/playlist?list=PLJ19oo9w4X5A' };
function moodUrl(m) { if (m === 'indoor') return VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT; const v = VIDEO['pl_' + m]; return v != null ? v : (m === 'cruise' && VIDEO.playlist) || MOOD_DEFAULT[m]; }
/* a gunfight with the robbers (the raid, the chase, the safehouse, a hold-up at your register): the Chase station, on foot too */
function musicFight() { if (!G) return false; const now = performance.now(); if (now - (MUS.fightT || 0) < 400) return MUS.fight; MUS.fightT = now; return MUS.fight = musicFight2(); }
function musicFight2() { if (['assault', 'suv', 'escape', 'raid'].includes(G.phase)) return true; if (typeof JOB !== 'undefined' && JOB.cur && JOB.cur.rob) return true;
  return typeof ACTORS !== 'undefined' && ACTORS.some(a => a.team === 'robber' && a.alive && !a.gone && !a.downed && Math.hypot(a.x - P.x, a.z - P.z) < 60); }
function moodNow() {
  const st = typeof WANTED !== 'undefined' ? WANTED.stars : 0, recent = t => t && G.time - t < 45;
  if (musicFight()) return 'chase';
  if (st >= 3 || (typeof VEH !== 'undefined' && VEH.some(V => V.pursuer && !V.gone))) return 'chase';
  if (st >= 1 || recent(G.robT) || (typeof BANK !== 'undefined' && BANK.heist && !BANK.opened && BANK.drill)) return 'crime';
  return 'cruise';
}
function moodTick(dt) { const want = moodNow(); if (want === MUS.mood) { MUS.moodT = 0; return; } MUS.moodT += dt; /* a few seconds before switching, so one flicker of a star doesn't change the song */
  if (MUS.moodT > (want === 'chase' ? 1.5 : MUS.mood === 'chase' ? 10 : 4)) { MUS.mood = want; MUS.moodT = 0; if (MUS.station === 1 && musicWanted() && musicEmbed(moodUrl(want) || '')) toast('♪ ' + MOODS.find(m => m[0] === want)[1] + ' station', 2.2); } }
function musicEmbed(url) {
  try { const u = new URL(url.trim()); const h = u.hostname.replace(/^www\./, '');
    if (/youtube\.com$|youtu\.be$/.test(h)) { const list = u.searchParams.get('list'), v = u.searchParams.get('v') || (h === 'youtu.be' ? u.pathname.slice(1) : null);
      if (list && list.length < 12) return null; /* a cut-off playlist id (real ones are 13–34 chars) */
      if (list) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1&loop=1&enablejsapi=1`; if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}?autoplay=1&loop=1&playlist=${encodeURIComponent(v)}&enablejsapi=1`; }
    if (h === 'open.spotify.com') { const m = u.pathname.match(/\/(playlist|album|track|artist)\/([A-Za-z0-9]+)/); if (m) return `https://open.spotify.com/embed/${m[1]}/${m[2]}?autoplay=1`; }
    if (/soundcloud\.com$/.test(h)) return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.trim())}&auto_play=true`;
  } catch (e) {} return null;
}
function musicWanted() { return MUS.on && VIDEO.music > 0 && G && !G.ended && !G.paused && !CUT.on && !(typeof $ === 'function' && $('opts') && !$('opts').hidden) && (P.inCar || VIDEO.musicFoot || musicIndoors() || (musicFight() && musicWalls())); }
/* on foot, music belongs to the building you are in (the fight music too): step outside and it stops */
function musicWalls() { return (typeof INTERIOR !== 'undefined' && INTERIOR.on) || (typeof inBuilding === 'function' && !P.inCar && inBuilding(P.x, P.z, P.y || 0)); }
/* inside buildings: the indoor playlist, quietly (24%) */
const INDOOR_DEFAULT = 'https://music.youtube.com/playlist?list=PLA2XCIn1OV44'; /* Sunset Chill & Dance Remixes — plays at 24% indoors */
if (typeof VIDEO !== 'undefined' && VIDEO.pl_indoor && /345eEKyGNyluygzMsS1n1H/.test(VIDEO.pl_indoor)) VIDEO.pl_indoor = null; /* the old Spotify default, if it got saved */
/* indoors: any building you've walked into, and the institute (the lab) itself — but not while the raid is on */
function musicInside() { if (typeof INTERIOR !== 'undefined' && INTERIOR.on) return true; return typeof inBuilding === 'function' && typeof P !== 'undefined' && !P.inCar && inBuilding(P.x, P.z, P.y || 0) && !(G && ['assault', 'suv', 'escape', 'raid'].includes(G.phase)); }
function musicIndoors() { return musicInside() && !!(VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT || (MUS.local.indoor && MUS.local.indoor.length)); }
function musicTick() {
  /* only ever one player: anything left over is shut off */
  for (const f of document.querySelectorAll('iframe[title="music"]')) if (f !== MUS.frame) f.remove();
  if (G && !G.paused) moodTick(1 / 60);
  const indoor = musicIndoors() && !musicFight(), want = musicWanted(), u = indoor ? (VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT) : moodUrl(musMood());
  const mk = indoor ? 'indoor' : musMood(), loc = MUS.station > 0 || indoor ? (MUS.local[mk] && MUS.local[mk].length ? MUS.local[mk] : null) : null;
  if (loc) { if (MUS.frame) musicFrameClose(); if (!MUS.el) { MUS.el = new Audio(); MUS.el.addEventListener('ended', () => musicNext(true)); }
    MUS.el.volume = clamp(VIDEO.music * (indoor ? .24 : P.inCar ? 1 : .7) * DJ.duck, 0, 1);
    if (want) { if (MUS.locKey !== mk || !MUS.el.src) { MUS.locKey = mk; MUS.locI = Math.floor(Math.random() * loc.length); MUS.el.src = loc[MUS.locI].url; toast('♪ ' + loc[MUS.locI].name, 2.2); } if (MUS.el.paused) MUS.el.play().catch(() => {}); } else if (!MUS.el.paused) MUS.el.pause();
    return; }
  if (MUS.locKey) { MUS.locKey = null; if (MUS.el) MUS.el.src = MUSIC_TRACKS[MUS.i][0]; }
  if (MUS.noEmbed && want && u && musicEmbed(u) && !MUS.toldEmbed) { MUS.toldEmbed = true; toast('♪ Playlists from YouTube/Spotify can\'t play inside claude.ai. Add your own music files in Options → Video → Your stations. Playing Helix FM.', 6); }
  const ext = !MUS.noEmbed && (indoor || MUS.station > 0) && u && !MUS.failed[u] && musicEmbed(u), vol = clamp(VIDEO.music, 0, 1) * (indoor ? .24 : 1);
  /* built-in radio (also the fallback when an outside player can't start) */
  if (!MUS.el) { MUS.el = new Audio(); MUS.el.preload = 'none'; MUS.el.addEventListener('ended', () => musicNext(true)); }
  MUS.el.volume = clamp((indoor ? .24 : VIDEO.music * (P.inCar ? 1 : .7)) * DJ.duck, 0, 1); /* the announcer is talking (radio.js) */
  if (want && !ext) { if (!MUS.el.src) MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (MUS.el.paused) MUS.el.play().catch(() => {}); } else if (!MUS.el.paused) MUS.el.pause();
  /* your playlist: the service's own player in a small off-screen frame; we listen for it actually playing */
  if (want && ext) { if (!MUS.frame || MUS.frameUrl !== ext) { musicFrameClose(); const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.src = ext; f.title = 'music'; f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-420px;bottom:0;width:400px;height:240px;border:0;opacity:.01;pointer-events:none'; document.body.appendChild(f); MUS.frame = f; MUS.frameUrl = ext; MUS.frameUrlSrc = u; MUS.frameT = performance.now(); MUS.playing = false;
      MUS.api = false; MUS.errs = 0; if (/youtube/.test(ext)) f.addEventListener('load', () => ytHello(f)); }
    /* YouTube: set the volume (24% indoors); give up after 10 s of silence and fall back to Helix FM */
    if (/youtube/.test(MUS.frameUrl) && MUS.frame.contentWindow) { const pct = Math.round((indoor ? 24 : clamp(VIDEO.music, 0, 1) * 100) * DJ.duck / 4) * 4; if (MUS.ytVol !== pct) { MUS.ytVol = pct; try { MUS.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [pct] }), '*'); } catch (e) {} } }
    if (!MUS.playing && /youtube/.test(MUS.frameUrl)) { const w = performance.now() - MUS.frameT;
      /* YouTube answers but won't start (slow, or the browser blocks autoplay). This used to show the player and let go of the mouse so you could
         click it, which paused the game: a crash or a hit starts the chase music, so it looked like Esc pressed itself. Keep asking, then play the radio */
      if (MUS.api && w > 3000 && !(MUS.askT > performance.now())) { MUS.askT = performance.now() + 2500; ytSend('playVideo'); }
      if (MUS.api && w > 14000) { MUS.failed[MUS.frameUrlSrc] = true; const u_ = MUS.frameUrlSrc; setTimeout(() => { delete MUS.failed[u_]; }, 180000); musicFrameClose(); toast('♪ Your playlist didn\'t start. Playing Helix FM; it will be tried again in a few minutes.', 4); }
      else if (MUS.frame && !MUS.api && w > 12000) { MUS.failed[MUS.frameUrlSrc] = true; musicFrameClose(); toast('♪ YouTube didn\'t load here (blocked or offline). Playing Helix FM instead.', 4); } } }
  else if (MUS.frame && (!want || !ext)) musicFrameClose();
}
addEventListener('message', e => { if (!MUS.frame || e.source !== MUS.frame.contentWindow) return; let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch (er) { return; }
  if (d && d.event) { if (!MUS.api) { MUS.api = true; ytSend('playVideo'); MUS.ytVol = null; } }
  if (d && (d.event === 'onStateChange' && d.info === 1 || d.event === 'infoDelivery' && d.info && d.info.playerState === 1)) { if (!MUS.playing && MUS.shown) { ytShow(false); try { lockPointer(); } catch (er) {} } MUS.playing = true; MUS.errs = 0; }
  if (d && d.event === 'onError' && ++MUS.errs <= 8) { ytSend('nextVideo'); return; } /* one song that can't play outside YouTube: skip it, not the whole playlist */
  if (d && d.event === 'onError') { MUS.failed[MUS.frameUrlSrc] = true; musicFrameClose(); toast('♪ YouTube won\'t play that playlist here (error ' + d.info + '). Playing Helix FM instead.', 4); } });
function musicFrameClose() { if (MUS.frame) { ytSend('stopVideo'); MUS.frame.remove(); MUS.frame = null; MUS.frameUrl = ''; } clearInterval(MUS.hello); ytShow(false); }
/* the YouTube player only reports its state after we say hello, and it may load slowly: keep saying it until it answers */
function ytSend(func, args) { try { MUS.frame && MUS.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) {} }
function ytHello(f) { clearInterval(MUS.hello); let n = 0; const hi = () => { if (MUS.frame !== f || MUS.api || ++n > 40) { clearInterval(MUS.hello); return; } try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {} }; hi(); MUS.hello = setInterval(hi, 400); }
function ytShow(on) { const f = MUS.frame; MUS.shown = on && !!f; let tip = document.getElementById('musTip');
  if (on && f) { f.style.cssText = 'position:fixed;left:12px;bottom:12px;width:256px;height:144px;border:2px solid #fff3;border-radius:8px;z-index:60;opacity:1;pointer-events:auto';
    if (!tip) { tip = document.createElement('div'); tip.id = 'musTip'; tip.style.cssText = 'position:fixed;left:12px;bottom:162px;z-index:60;font:600 12px system-ui;color:#fff;background:#000a;padding:4px 8px;border-radius:6px'; document.body.appendChild(tip); }
    tip.textContent = '♪ Click ▶ to start your playlist (your browser blocked autoplay)'; }
  else { if (f) f.style.cssText = 'position:fixed;left:-420px;bottom:0;width:400px;height:240px;border:0;opacity:.01;pointer-events:none'; if (tip) tip.remove(); } }
/* any click or key in the game is a chance to start a stalled player */
addEventListener('pointerdown', () => { if (MUS.frame && MUS.api && !MUS.playing) ytSend('playVideo'); }, true);
function musicNext(auto) {
  if (MUS.locKey && MUS.local[MUS.locKey] && MUS.local[MUS.locKey].length && (auto || MUS.station > 0)) { const L = MUS.local[MUS.locKey]; MUS.locI = (MUS.locI + 1) % L.length; MUS.el.src = L[MUS.locI].url; if (musicWanted()) MUS.el.play().catch(() => {}); toast('♪ ' + L[MUS.locI].name, 2.2); return; }
  if (!auto && musicEmbed(moodUrl(MUS.mood) || '')) { MUS.station = MUS.station ? 0 : 1; toast(MUS.station ? '♪ Your playlists — ' + MOODS.find(m => m[0] === MUS.mood)[1] : '♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5); return; }
  MUS.i = (MUS.i + 1) % MUSIC_TRACKS.length; if (MUS.el) { MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (musicWanted()) MUS.el.play().catch(() => {}); } if (!auto) toast('♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5);
}
addEventListener('keydown', e => { if (!G || G.ended || G.ui || G.paused || e.repeat || (e.target && e.target.tagName === 'INPUT')) return; if (e.code !== 'KeyN') return;
  if (e.shiftKey) { MUS.on = !MUS.on; toast(MUS.on ? '♪ Radio on' : 'Radio off', 1.5); } else { if (!MUS.on) { MUS.on = true; } musicNext(false); } });
/* three playlist boxes under the video settings: one per station */
{ const _do = drawOptions; drawOptions = function (tab) { _do(tab); if (tab !== 'video') return; const body = $('obody'); if (!body) return;
  const box = document.createElement('div'); box.style.cssText = 'grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;margin-top:10px';
  box.innerHTML = '<div style="grid-column:1/-1;opacity:.8">Your stations (YouTube / Spotify / SoundCloud links). The radio switches between them by what you\'re doing; N swaps to Helix FM.</div>' +
    MOODS.map(([m, n]) => `<span>${n}</span><input data-mood="${m}" style="min-width:0;padding:7px;background:#11161b;color:#e8eef2;border:1px solid #3a4652;border-radius:6px" placeholder="https://www.youtube.com/playlist?list=…">`).join('') + '<span></span><button id="plsave">Save stations</button>';
  const fb = document.createElement('div'); fb.style.cssText = 'grid-column:1/-1;display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;margin-top:10px';
  fb.innerHTML = '<div style="grid-column:1/-1;opacity:.8">Your own music files (MP3, M4A, OGG, WAV…). These play first, and work everywhere — including inside claude.ai, where YouTube and Spotify players are blocked. They stay on this computer.</div>' +
    MOODS.map(([m, n]) => `<span>${n}</span><span id="mcount_${m}" style="opacity:.75"></span><span><label style="cursor:pointer;padding:6px 10px;border:1px solid #3a4652;border-radius:6px;display:inline-block">Add files<input type="file" accept="audio/*" multiple data-fmood="${m}" hidden></label> <button data-cmood="${m}">Clear</button></span>`).join('');
  body.appendChild(fb); window.musLocalDraw = () => { for (const [m] of MOODS) { const e = $('mcount_' + m); if (e) { const L = MUS.local[m] || []; e.textContent = L.length ? `${L.length} song${L.length > 1 ? 's' : ''}: ` + L.slice(0, 3).map(f => f.name).join(', ') + (L.length > 3 ? '…' : '') : 'none'; } } }; musLocalDraw();
  fb.querySelectorAll('input[data-fmood]').forEach(el => { el.onchange = () => { musAddFiles(el.dataset.fmood, el.files); el.value = ''; musLocalDraw(); }; });
  fb.querySelectorAll('button[data-cmood]').forEach(el => { el.onclick = () => { musClear(el.dataset.cmood); musLocalDraw(); }; });
  body.appendChild(box); box.querySelectorAll('input[data-mood]').forEach(el => { el.value = moodUrl(el.dataset.mood) || ''; });
  $('plsave').onclick = () => { let bad = null; box.querySelectorAll('input[data-mood]').forEach(el => { const v = el.value.trim(); if (v && !musicEmbed(v)) bad = el.dataset.mood; });
    if (bad) { $('otip').textContent = `The ${bad} link isn't a YouTube, Spotify or SoundCloud playlist or track link.`; return; }
    box.querySelectorAll('input[data-mood]').forEach(el => { VIDEO['pl_' + el.dataset.mood] = el.value.trim(); }); if (typeof saveVideo === 'function') saveVideo(); MUS.station = 1; MUS.frameUrl = '';
    $('otip').textContent = 'Saved. Cruising at 0 stars, Crime when you rob or have 1–2 stars, Chase at 3+ or with police on your tail.'; }; }; }
