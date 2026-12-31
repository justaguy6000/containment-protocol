'use strict';
// ======================================================================
//  Recorded sound: gunshots, glass, metal, crashes, punches, screams
//  (CC0 / CC-BY packs, assets/sfx) and spoken lines for people in the
//  street (Piper neural TTS, LibriTTS-R voices, assets/voice). Samples
//  load once audio is unlocked; every sound is placed by distance and
//  left/right angle from the camera. The old synthesized sounds remain
//  as a fallback until the samples arrive.
// ======================================================================
const SFX_FILES = ['shot_pistol', 'shot_rifle', 'shot_heavy', 'shot_shotgun', 'glass_break_0', 'glass_break_1', 'glass_break_2', 'glass_break_3', 'glass_hit_0', 'glass_hit_1',
  'metal_hit_0', 'metal_hit_1', 'metal_hit_2', 'metal_hit_3', 'metal_fall_0', 'metal_fall_1', 'metal_fall_2', 'wood_break_0', 'wood_break_1', 'wood_break_2',
  'punch_0', 'punch_1', 'punch_2', 'punch_3', 'punch_4', 'punch_5', 'punch_6', 'punch_7', 'crash_0', 'crash_1', 'crash_2',
  'scream_f0', 'scream_f1', 'scream_f2', 'scream_f3', 'scream_m0', 'scream_m1', 'scream_m2', 'scream_m3', 'scream_m4'];
const SND = { buf: {}, voices: null, vbuf: {}, loading: false, lastVoice: 0 };
function sndLoad() {
  if (SND.loading || !AU.ctx) return; SND.loading = true; const c = AU.ctx;
  const get = (url, cb) => fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(a => c.decodeAudioData(a)).then(cb).catch(() => {});
  /* one failed download used to leave the street silent for the whole session: try again until it's here */
  const list = n => fetch('assets/voice/voices.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => { SND.voices = j; for (const p of ['pack_greet', 'pack_gunfear', 'pack_nearmiss', 'pack_carhit', 'pack_crashed', 'pack_crashwitness', 'pack_chat']) voicePack(p).catch(() => {}); /* ready before they're needed */ }).catch(() => { if (n < 20) setTimeout(() => list(n + 1), Math.min(15000, 2000 + n * 1500)); }); list(0); /* first in line, ahead of the effects */
  for (const n of SFX_FILES) get('assets/sfx/' + n + '.ogg', b => { SND.buf[n] = b; });
}
/* where a sound sits relative to the listener: gain by distance, pan by angle */
function sndPlace(x, z, vol, range) {
  if (x == null || z == null) return { g: vol, pan: 0 }; const cx = camera.position.x, cz = camera.position.z, d = Math.hypot(x - cx, z - cz);
  const g = vol * clamp(1 - d / (range || 60), 0, 1) ** 1.6; const ang = Math.atan2(x - cx, z - cz), yaw = camera.rotation.y; const rel = angWrap(ang - (yaw + Math.PI));
  return { g, pan: clamp(-Math.sin(rel), -1, 1) * .85 };
}
function sndBuf(buf, x, z, vol, range, rate) {
  if (!AU.ctx || !buf) return false; const p = sndPlace(x, z, vol, range); if (!Number.isFinite(p.g) || !Number.isFinite(p.pan)) return false; /* a position or volume that isn't a number: stay silent */ if (p.g < .01) return true; const c = AU.ctx;
  const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate || 1; const g = c.createGain(); g.gain.value = p.g;
  const out = AU.spatial(x, null, z); let last = g; if (out === AU.master && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p.pan; g.connect(pn); last = pn; }
  s.connect(g); last.connect(out); s.start(); return true;
}
/* play one of a family of samples (glass_break → any glass_break_N) */
function sfx(name, x, z, vol = 1, range = 60, rate) {
  const keys = SND.buf[name] ? [name] : SFX_FILES.filter(n => n.startsWith(name) && /^_?\d+$/.test(n.slice(name.length)) && SND.buf[n]); if (!keys.length) return false;
  return sndBuf(SND.buf[pick(keys)], x, z, vol, range, rate || rand(.94, 1.06));
}
/* a person says something out loud: a voiced line from the category, matching their voice, with a subtitle */
/* one file per category (an artifact can only hold so many files): load it once, cut each line out of it */
function voicePack(name) { SND.vpack = SND.vpack || {}; return SND.vpack[name] || (SND.vpack[name] = fetch('assets/voice/' + name + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(ab => AU.ctx.decodeAudioData(ab)).catch(e => { delete SND.vpack[name]; /* not remembered as broken: the next line tries again */ throw e; })); }
function voiceSlice(pk, o, d) { const sr = pk.sampleRate, s0 = Math.max(0, Math.floor(o * sr)), n = Math.max(1, Math.min(pk.length - s0, Math.ceil((d + .05) * sr))); const b = AU.ctx.createBuffer(1, n, sr); b.copyToChannel(pk.getChannelData(0).subarray(s0, s0 + n), 0); return b; }
function voiceLine(a, cat, opts) {
  opts = opts || {}; if (!SND.voices || !SND.voices[cat] || !AU.ctx) return false; const now = performance.now();
  if (now - SND.lastVoice < (opts.force ? 150 : 600)) return false; /* people talk over each other a bit: more lines get through */ if (a && a.voiceT && now < a.voiceT && !opts.force) return false;
  if (VIDEO.speech === false) return false; const x = a ? a.x : null, z = a ? a.z : null; if (a && Math.hypot(x - camera.position.x, z - camera.position.z) > (opts.range || 30)) return false;
  /* people in the street have their own voices, placed where they stand. They used to wait in the same line as the radio, which is busy most of
     the time, and were dropped after 3 s. Now: a reaction (a hit, a gun, a near miss) is said at once, up to three people together; small talk
     only when no one else nearby is speaking; neither over a conversation you're having */
  const live = SND.street = (SND.street || []).filter(e => e.until > now); if (a && live.some(e => e.a === a)) return false; if (live.length >= (opts.force ? 3 : 1)) return false; if (!opts.force && G && G.ui === 'dlg') return false;
  const want = cat === 'police' ? null : a && a.m && a.m.fem ? 'f' : 'm';
  let list = SND.voices[cat].filter(v => (!want || v.g === want) && (!opts.filter || opts.filter(v.t))); if (!list.length) list = SND.voices[cat].filter(v => !opts.filter || opts.filter(v.t)); if (!list.length) return false;
  if (a && a.voiceIdx == null) a.voiceIdx = Math.floor(Math.random() * 97);
  const v = list.length > 1 && a ? list[(a.voiceIdx + Math.floor(Math.random() * list.length)) % list.length] : pick(list);
  live.push({ a, until: now + v.d * 1000 + 300 });
  const play = b => { if (performance.now() - now < 2500) sndBuf(b, a ? a.x : null, a ? a.z : null, opts.vol || 1.25, opts.range || 30); }; /* from where they are now; too late (a slow download): skip it */
  if (SND.vbuf[v.f]) play(SND.vbuf[v.f]); else voicePack(v.p).then(pk => { SND.vbuf[v.f] = voiceSlice(pk, v.o, v.d); play(SND.vbuf[v.f]); }).catch(() => {});
  SND.lastVoice = now; if (a) a.voiceT = now + (opts.cool || 4500);
  if (opts.sub !== false && typeof say === 'function') { if (typeof SPEECH !== 'undefined') SPEECH.skip = true; try { say(a ? (a.name && !/^Pedestrian$/.test(a.name) ? a.name : (a.m && a.m.fem ? 'Woman' : 'Man')) : 'Voice', v.t, false, 2.4); } finally { if (typeof SPEECH !== 'undefined') SPEECH.skip = false; } } /* the clip is already playing: subtitle only */
  return true;
}
/* a civilian screams (a real recorded scream, theirs to match) */
function scream(a, vol) { if (!a || (a.screamT || 0) > performance.now()) return; a.screamT = performance.now() + 6000; sfx(a.m && a.m.fem ? 'scream_f' : 'scream_m', a.x, a.z, vol || .9, 55); }

/* a car horn: two detuned square tones through a speaker-ish filter, placed in the world */
function carHorn(x, z, dur, pitch, vol) { pitch = pitch || 1;
  if (!AU.ctx) return; const c = AU.ctx, p = sndPlace(x, z, .55 * (vol || 1), 140); if (!(p.g > .01)) return; const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .7;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p.g, t + .02); g.gain.setValueAtTime(p.g, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .05);
  const out = AU.spatial(x, null, z); let last = g; if (out === AU.master && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p.pan; g.connect(pn); last = pn; }
  f.frequency.value = 900 * pitch; for (const fr of [(415 + Math.random() * 30) * pitch, (520 + Math.random() * 30) * pitch]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + dur + .1); }
  f.connect(g); last.connect(out);
}

/* a reversing truck somewhere down the block: beep… beep… beep… */
function reverseBeep(x, z, n) { if (!AU.ctx) return; const c = AU.ctx, p = sndPlace(x, z, .22, 120); if (!(p.g > .01)) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 1030; g.gain.value = 0;
  for (let i = 0; i < n; i++) { g.gain.setValueAtTime(p.g, t + i * 1.0); g.gain.setValueAtTime(0, t + i * 1.0 + .5); }
  const out = AU.spatial(x, null, z); let last = g; if (out === AU.master && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p.pan; g.connect(pn); last = pn; } o.connect(g); last.connect(out); o.start(t); o.stop(t + n + .1); }
