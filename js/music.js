'use strict';
// ======================================================================
//  Music: the car radio. "Helix FM" plays the built-in royalty-free tracks
//  (assets/music, CC0); "Your playlist" plays a link you paste in Video
//  Settings — YouTube (playlist or video), Spotify or SoundCloud — through
//  that service's own embedded player. N = next track / station,
//  Shift+N = radio on/off. Plays in the car (and on foot if you turn
//  "Music On Foot" on); pauses with the game.
// ======================================================================
const MUSIC_TRACKS = [['assets/music/track0.ogg', 'Midnight Cruiser — Zane Little'], ['assets/music/track1.ogg', 'Lofi Loop — omfgdude'], ['assets/music/track2.ogg', 'Chill Lofi — omfgdude']];
const MUS = { on: true, failed: {}, station: 1, i: 0, el: null, frame: null, frameUrl: '', mood: 'cruise', moodT: 0 };
/* three stations that follow what you're doing: cruising around, committing crimes, running from the police */
const MOODS = [['cruise', 'Cruising'], ['crime', 'Crime'], ['chase', 'Chase'], ['indoor', 'Indoors (24% volume)']];
const MOOD_DEFAULT = { cruise: 'https://music.youtube.com/playlist?list=PLPw6o4Kt07uE', crime: 'https://music.youtube.com/playlist?list=PLbq0UAar-mnU', chase: 'https://music.youtube.com/playlist?list=PLU6BKp6LFocg' };
function moodUrl(m) { if (m === 'indoor') return VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT; const v = VIDEO['pl_' + m]; return v != null ? v : (m === 'cruise' && VIDEO.playlist) || MOOD_DEFAULT[m]; }
function moodNow() {
  const st = typeof WANTED !== 'undefined' ? WANTED.stars : 0, recent = t => t && G.time - t < 45;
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
function musicWanted() { return MUS.on && VIDEO.music > 0 && G && !G.ended && !G.paused && !CUT.on && !(typeof $ === 'function' && $('opts') && !$('opts').hidden) && (P.inCar || VIDEO.musicFoot || musicIndoors()); }
/* inside buildings: the indoor playlist, quietly (24%) */
const INDOOR_DEFAULT = 'https://music.youtube.com/playlist?list=PLA2XCIn1OV44'; /* Sunset Chill & Dance Remixes — plays at 24% indoors */
if (typeof VIDEO !== 'undefined' && VIDEO.pl_indoor && /345eEKyGNyluygzMsS1n1H/.test(VIDEO.pl_indoor)) VIDEO.pl_indoor = null; /* the old Spotify default, if it got saved */
function musicIndoors() { return typeof INTERIOR !== 'undefined' && INTERIOR.on && !!(VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT); }
function musicTick() {
  if (G && !G.paused) moodTick(1 / 60);
  const indoor = musicIndoors(), want = musicWanted(), u = indoor ? (VIDEO.pl_indoor != null ? VIDEO.pl_indoor : INDOOR_DEFAULT) : moodUrl(MUS.mood);
  const ext = (indoor || MUS.station === 1) && u && !MUS.failed[u] && musicEmbed(u), vol = clamp(VIDEO.music, 0, 1) * (indoor ? .24 : 1);
  /* built-in radio (also the fallback when an outside player can't start) */
  if (!MUS.el) { MUS.el = new Audio(); MUS.el.preload = 'none'; MUS.el.addEventListener('ended', () => musicNext(true)); }
  MUS.el.volume = clamp(indoor ? .24 : VIDEO.music * (P.inCar ? 1 : .7), 0, 1);
  if (want && !ext) { if (!MUS.el.src) MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (MUS.el.paused) MUS.el.play().catch(() => {}); } else if (!MUS.el.paused) MUS.el.pause();
  /* your playlist: the service's own player in a small off-screen frame; we listen for it actually playing */
  if (want && ext) { if (!MUS.frame || MUS.frameUrl !== ext) { musicFrameClose(); const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.src = ext; f.title = 'music';
      f.style.cssText = 'position:fixed;left:-420px;bottom:0;width:400px;height:240px;border:0;opacity:.01;pointer-events:none'; document.body.appendChild(f); MUS.frame = f; MUS.frameUrl = ext; MUS.frameUrlSrc = u; MUS.frameT = performance.now(); MUS.playing = false;
      MUS.api = false; MUS.errs = 0; if (/youtube/.test(ext)) f.addEventListener('load', () => ytHello(f)); }
    /* YouTube: set the volume (24% indoors); give up after 10 s of silence and fall back to Helix FM */
    if (/youtube/.test(MUS.frameUrl) && MUS.frame.contentWindow) { const pct = Math.round(indoor ? 24 : clamp(VIDEO.music, 0, 1) * 100); if (MUS.ytVol !== pct) { MUS.ytVol = pct; try { MUS.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [pct] }), '*'); } catch (e) {} } }
    if (!MUS.playing && /youtube/.test(MUS.frameUrl)) { const w = performance.now() - MUS.frameT;
      if (MUS.api && w > 6000 && !MUS.shown) ytShow(true); /* YouTube answers but won't start on its own (the browser blocks autoplay): show the player so one click starts it */
      else if (!MUS.api && w > 12000) { MUS.failed[MUS.frameUrlSrc] = true; musicFrameClose(); toast('♪ YouTube didn\'t load here (blocked or offline). Playing Helix FM instead.', 4); } } }
  else if (MUS.frame && (!want || !ext)) musicFrameClose();
}
addEventListener('message', e => { if (!MUS.frame || e.source !== MUS.frame.contentWindow) return; let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch (er) { return; }
  if (d && d.event) { if (!MUS.api) { MUS.api = true; ytSend('playVideo'); MUS.ytVol = null; } }
  if (d && (d.event === 'onStateChange' && d.info === 1 || d.event === 'infoDelivery' && d.info && d.info.playerState === 1)) { if (!MUS.playing && MUS.shown) { ytShow(false); try { lockPointer(); } catch (er) {} } MUS.playing = true; MUS.errs = 0; }
  if (d && d.event === 'onError' && ++MUS.errs <= 8) { ytSend('nextVideo'); return; } /* one song that can't play outside YouTube: skip it, not the whole playlist */
  if (d && d.event === 'onError') { MUS.failed[MUS.frameUrlSrc] = true; musicFrameClose(); toast('♪ YouTube won\'t play that playlist here (error ' + d.info + '). Playing Helix FM instead.', 4); } });
function musicFrameClose() { if (MUS.frame) { MUS.frame.remove(); MUS.frame = null; MUS.frameUrl = ''; } clearInterval(MUS.hello); ytShow(false); }
/* the YouTube player only reports its state after we say hello, and it may load slowly: keep saying it until it answers */
function ytSend(func, args) { try { MUS.frame && MUS.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) {} }
function ytHello(f) { clearInterval(MUS.hello); let n = 0; const hi = () => { if (MUS.frame !== f || MUS.api || ++n > 40) { clearInterval(MUS.hello); return; } try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {} }; hi(); MUS.hello = setInterval(hi, 400); }
function ytShow(on) { const f = MUS.frame; MUS.shown = on && !!f; let tip = document.getElementById('musTip');
  if (on && f) { f.style.cssText = 'position:fixed;left:12px;bottom:12px;width:256px;height:144px;border:2px solid #fff3;border-radius:8px;z-index:60;opacity:1;pointer-events:auto';
    if (!tip) { tip = document.createElement('div'); tip.id = 'musTip'; tip.style.cssText = 'position:fixed;left:12px;bottom:162px;z-index:60;font:600 12px system-ui;color:#fff;background:#000a;padding:4px 8px;border-radius:6px'; document.body.appendChild(tip); }
    tip.textContent = '♪ Click ▶ to start your playlist (your browser blocked autoplay)'; try { document.exitPointerLock(); } catch (e) {} }
  else { if (f) f.style.cssText = 'position:fixed;left:-420px;bottom:0;width:400px;height:240px;border:0;opacity:.01;pointer-events:none'; if (tip) tip.remove(); } }
/* any click or key in the game is a chance to start a stalled player */
addEventListener('pointerdown', () => { if (MUS.frame && MUS.api && !MUS.playing) ytSend('playVideo'); }, true);
function musicNext(auto) {
  if (!auto && musicEmbed(moodUrl(MUS.mood) || '')) { MUS.station = 1 - MUS.station; toast(MUS.station ? '♪ Your playlists — ' + MOODS.find(m => m[0] === MUS.mood)[1] : '♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5); return; }
  MUS.i = (MUS.i + 1) % MUSIC_TRACKS.length; if (MUS.el) { MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (musicWanted()) MUS.el.play().catch(() => {}); } if (!auto) toast('♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5);
}
addEventListener('keydown', e => { if (!G || G.ended || G.ui || G.paused || e.repeat || (e.target && e.target.tagName === 'INPUT')) return; if (e.code !== 'KeyN') return;
  if (e.shiftKey) { MUS.on = !MUS.on; toast(MUS.on ? '♪ Radio on' : 'Radio off', 1.5); } else { if (!MUS.on) { MUS.on = true; } musicNext(false); } });
/* three playlist boxes under the video settings: one per station */
{ const _do = drawOptions; drawOptions = function (tab) { _do(tab); if (tab !== 'video') return; const body = $('obody'); if (!body) return;
  const box = document.createElement('div'); box.style.cssText = 'grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;margin-top:10px';
  box.innerHTML = '<div style="grid-column:1/-1;opacity:.8">Your stations (YouTube / Spotify / SoundCloud links). The radio switches between them by what you\'re doing; N swaps to Helix FM.</div>' +
    MOODS.map(([m, n]) => `<span>${n}</span><input data-mood="${m}" style="min-width:0;padding:7px;background:#11161b;color:#e8eef2;border:1px solid #3a4652;border-radius:6px" placeholder="https://www.youtube.com/playlist?list=…">`).join('') + '<span></span><button id="plsave">Save stations</button>';
  body.appendChild(box); box.querySelectorAll('input[data-mood]').forEach(el => { el.value = moodUrl(el.dataset.mood) || ''; });
  $('plsave').onclick = () => { let bad = null; box.querySelectorAll('input[data-mood]').forEach(el => { const v = el.value.trim(); if (v && !musicEmbed(v)) bad = el.dataset.mood; });
    if (bad) { $('otip').textContent = `The ${bad} link isn't a YouTube, Spotify or SoundCloud playlist or track link.`; return; }
    box.querySelectorAll('input[data-mood]').forEach(el => { VIDEO['pl_' + el.dataset.mood] = el.value.trim(); }); if (typeof saveVideo === 'function') saveVideo(); MUS.station = 1; MUS.frameUrl = '';
    $('otip').textContent = 'Saved. Cruising at 0 stars, Crime when you rob or have 1–2 stars, Chase at 3+ or with police on your tail.'; }; }; }
