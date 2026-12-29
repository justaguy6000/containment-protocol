'use strict';
// ======================================================================
//  Everything people say is spoken: radio calls (Dispatch, your manager), what NPCs answer when you talk
//  to them, your own lines in conversations, shouts in the street. Every fixed line in the game was voiced
//  ahead of time (Kokoro neural TTS, tools/voice) into packs indexed by the text itself; a line with
//  parts that change (a name, an amount) falls back to the browser's own voice. Radio gets a radio sound.
//  One conversation voice at a time: a new line cuts off the previous one.
// ======================================================================
const SPEECH = { idx: null, cur: null, recent: new Map(), fallback: null };
function speechLoad() { if (SPEECH.idx || SPEECH.loading) return; SPEECH.loading = true; fetch('assets/voice/dialogue.json').then(r => r.json()).then(j => { SPEECH.idx = j; }).catch(() => { SPEECH.loading = false; }); }
const speechKey = t => String(t).toLowerCase().replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
const FEMALE_WHO = /\b(dispatch|nair|chen|pike|nurse|woman|receptionist|mary|sarah|anna|lisa|maria|emma|olivia|sofia|grace|chloe|ava|mia|ella|amy|kate|rose|priya|ming)\b/i;
function speak(text, who, opts) {
  opts = opts || {}; if (!AU.ctx || VIDEO.speech === false || !text) return; speechLoad();
  const k = speechKey(text), now = performance.now(); if ((SPEECH.recent.get(k) || 0) > now - 1500) return; SPEECH.recent.set(k, now); if (SPEECH.recent.size > 200) SPEECH.recent.clear();
  const e = SPEECH.idx && SPEECH.idx[k];
  const fem = opts.fem != null ? opts.fem : (who && FEMALE_WHO.test(who)) || (opts.actor && opts.actor.m && opts.actor.m.fem);
  const v = e && (opts.player ? e.p || e.x || e.m : e.x || (fem ? e.f || e.m : e.m || e.f) || e.p);
  if (SPEECH.cur) { try { SPEECH.cur.stop(); } catch (er) {} SPEECH.cur = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (v) { voicePack(v[0]).then(pk => { const b = voiceSlice(pk, v[1], v[2]); speechPlay(b, opts); }).catch(() => {}); return; }
  speechFallback(text, fem, opts);
}
function speechPlay(buf, opts) {
  const c = AU.ctx, s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = (opts.vol || 1) * (opts.radio ? .9 : 1);
  let last = s; if (opts.radio) { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; const sh = c.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.2); } sh.curve = cv; s.connect(hp); hp.connect(lp); lp.connect(sh); last = sh; }
  if (opts.actor && !opts.radio) { const p = sndPlace(opts.actor.x, opts.actor.z, 1, 40); g.gain.value *= Math.max(.25, p.g); if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p.pan * .6; last.connect(g); g.connect(pn); pn.connect(AU.master); s.start(); SPEECH.cur = s; return; } }
  last.connect(g); g.connect(AU.master); s.start(); SPEECH.cur = s;
}
/* lines with names or numbers in them: the browser's voice, picked once (prefer natural/online English voices) */
function speechFallback(text, fem, opts) {
  if (!window.speechSynthesis) return; const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang)); if (!vs.length) return;
  const nat = vs.filter(v => /natural|online|neural|google/i.test(v.name)), pool = nat.length ? nat : vs, fv = pool.filter(v => /female|zira|aria|jenny|samantha|susan|hazel|libby|sonia|emma|ava/i.test(v.name));
  const u = new SpeechSynthesisUtterance(String(text).replace(/[“”"]/g, '')); u.voice = fem && fv.length ? fv[0] : (pool.find(v => !fv.includes(v)) || pool[0]); u.rate = 1.05; u.volume = Math.min(1, (opts.vol || 1) * (VIDEO.master != null ? VIDEO.master : 1)); speechSynthesis.speak(u);
}
/* hook the game's text: subtitles (say), conversation windows (dlg) and the option you pick */
{ const _say = say; say = function (who, text, radio, dur) { _say(who, text, radio, dur); if (G && !G.ended && !SPEECH.skip) speak(text, who, { radio: !!radio }); }; }
{ const _dlg = dlg; dlg = function (name, text, opts) { _dlg(name, text, opts); speak(text, name, { actor: G && G.talkTo }); }; }
{ const _pick = dlgPick; dlgPick = function (i) { const o = dlg.opts && dlg.opts[i]; if (o && (/^["“]/.test(o[0]) || (SPEECH.idx && SPEECH.idx[speechKey(o[0])]))) speak(o[0], 'PLAYER', { player: true }); _pick(i); }; }
