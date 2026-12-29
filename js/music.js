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
const MUS = { on: true, station: 0, i: 0, el: null, frame: null, frameUrl: '' };
function musicEmbed(url) {
  try { const u = new URL(url.trim()); const h = u.hostname.replace(/^www\./, '');
    if (/youtube\.com$|youtu\.be$/.test(h)) { const list = u.searchParams.get('list'), v = u.searchParams.get('v') || (h === 'youtu.be' ? u.pathname.slice(1) : null);
      if (list) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1&loop=1`; if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}?autoplay=1&loop=1&playlist=${encodeURIComponent(v)}`; }
    if (h === 'open.spotify.com') { const m = u.pathname.match(/\/(playlist|album|track|artist)\/([A-Za-z0-9]+)/); if (m) return `https://open.spotify.com/embed/${m[1]}/${m[2]}?autoplay=1`; }
    if (/soundcloud\.com$/.test(h)) return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.trim())}&auto_play=true`;
  } catch (e) {} return null;
}
function musicWanted() { return MUS.on && VIDEO.music > 0 && G && !G.ended && !G.paused && !CUT.on && !(typeof $ === 'function' && $('opts') && !$('opts').hidden) && (P.inCar || VIDEO.musicFoot); }
function musicTick() {
  const want = musicWanted(), ext = MUS.station === 1 && VIDEO.playlist && musicEmbed(VIDEO.playlist);
  /* built-in radio */
  if (!MUS.el) { MUS.el = new Audio(); MUS.el.preload = 'none'; MUS.el.addEventListener('ended', () => musicNext(true)); }
  MUS.el.volume = clamp(VIDEO.music, 0, 1) * (P.inCar ? 1 : .7);
  if (want && !ext) { if (!MUS.el.src) MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (MUS.el.paused) MUS.el.play().catch(() => {}); } else if (!MUS.el.paused) MUS.el.pause();
  /* your playlist: the service's own player in a small off-screen frame */
  if (want && ext) { if (!MUS.frame || MUS.frameUrl !== ext) { musicFrameClose(); const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.src = ext; f.title = 'music';
      f.style.cssText = 'position:fixed;left:-420px;bottom:0;width:400px;height:240px;border:0;opacity:.01;pointer-events:none'; document.body.appendChild(f); MUS.frame = f; MUS.frameUrl = ext; } }
  else if (MUS.frame && (!want || !ext)) musicFrameClose();
}
function musicFrameClose() { if (MUS.frame) { MUS.frame.remove(); MUS.frame = null; MUS.frameUrl = ''; } }
function musicNext(auto) {
  if (!auto && VIDEO.playlist && musicEmbed(VIDEO.playlist)) { MUS.station = 1 - MUS.station; toast(MUS.station ? '♪ Your playlist' : '♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5); return; }
  MUS.i = (MUS.i + 1) % MUSIC_TRACKS.length; if (MUS.el) { MUS.el.src = MUSIC_TRACKS[MUS.i][0]; if (musicWanted()) MUS.el.play().catch(() => {}); } if (!auto) toast('♪ Helix FM — ' + MUSIC_TRACKS[MUS.i][1], 2.5);
}
addEventListener('keydown', e => { if (!G || G.ended || G.ui || G.paused || e.repeat || (e.target && e.target.tagName === 'INPUT')) return; if (e.code !== 'KeyN') return;
  if (e.shiftKey) { MUS.on = !MUS.on; toast(MUS.on ? '♪ Radio on' : 'Radio off', 1.5); } else { if (!MUS.on) { MUS.on = true; } musicNext(false); } });
/* the playlist box under the video settings */
{ const _do = drawOptions; drawOptions = function (tab) { _do(tab); if (tab !== 'video') return; const body = $('obody'); if (!body) return;
  const row = document.createElement('div'); row.style.cssText = 'grid-column:1/-1;display:flex;gap:8px;align-items:center;margin-top:8px';
  row.innerHTML = '<span style="white-space:nowrap">Your playlist (YouTube / Spotify / SoundCloud link):</span><input id="plurl" style="flex:1;min-width:0;padding:8px;background:#11161b;color:#e8eef2;border:1px solid #3a4652;border-radius:6px" placeholder="https://www.youtube.com/playlist?list=…"><button id="plsave">Use it</button>';
  body.appendChild(row); $('plurl').value = VIDEO.playlist || '';
  $('plsave').onclick = () => { const v = $('plurl').value.trim(); if (v && !musicEmbed(v)) { $('otip').textContent = 'That link isn\'t a YouTube, Spotify or SoundCloud playlist/track link.'; return; } VIDEO.playlist = v; if (typeof saveVideo === 'function') saveVideo(); MUS.station = v ? 1 : 0; $('otip').textContent = v ? 'Saved. In the car, N switches between your playlist and Helix FM.' : 'Cleared — back to Helix FM.'; }; }; }
