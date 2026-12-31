'use strict';
// ======================================================================
//  Everything people say is spoken: radio calls (Dispatch, your manager), what NPCs answer when you talk
//  to them, your own lines in conversations, shouts in the street. Every fixed line in the game was voiced
//  ahead of time (Kokoro neural TTS, tools/voice) into packs indexed by the text itself; a line with
//  parts that change (a name, an amount) falls back to the browser's own voice. Radio gets a radio sound.
//  Voices are queued: one line at a time, with a short pause between them, so an answer never talks over
//  the question. Stale lines are dropped, not piled up. People in the street don't wait in this queue: their
//  lines are placed in the world and may overlap the radio (voiceLine, sound.js).
// ======================================================================
const SPEECH = { idx: null, cur: null, recent: new Map(), fallback: null };
function speechLoad() { if (SPEECH.idx || SPEECH.loading) return; SPEECH.loading = true; fetch('assets/voice/dialogue.json').then(r => r.json()).then(j => { SPEECH.idx = j; }).catch(() => { SPEECH.loading = false; }); }
const speechKey = t => String(t).toLowerCase().replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
const FEMALE_WHO = /\b(dispatch|nair|chen|pike|nurse|woman|receptionist|mary|sarah|anna|lisa|maria|emma|olivia|sofia|grace|chloe|ava|mia|ella|amy|kate|rose|priya|ming)\b/i;
const SQ = { q: [], busy: false };
function speechBusy() { return SQ.busy || SQ.q.length > 0; }
function speechEnqueue(it) { it.t = performance.now(); SQ.q.push(it);
  while (SQ.q.length > 6) { const i = SQ.q.findIndex(x => x.low); const [d] = SQ.q.splice(i >= 0 ? i : 0, 1); if (d && d.show) d.show(); } /* too far behind: drop the least important (its subtitle still shows) */
  speechNext(); }
function speechNext() {
  if (SQ.busy) return; const now = performance.now();
  while (SQ.q.length && now - SQ.q[0].t > (SQ.q[0].stale || 12000)) { const d = SQ.q.shift(); if (d.show) d.show(); }
  const it = SQ.q.shift(); if (!it) return; SQ.busy = true; let done = false;
  const fin = () => { if (done) return; done = true; clearTimeout(guard); setTimeout(() => { SQ.busy = false; speechNext(); }, it.gap != null ? it.gap : 450); };
  const guard = setTimeout(fin, it.max || 15000);
  try { if (it.show) it.show(); it.start(fin); } catch (e) { fin(); }
}
function speechClear() { SQ.q.length = 0; if (SPEECH.cur) { try { SPEECH.cur.stop(); } catch (er) {} SPEECH.cur = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
function speak(text, who, opts) {
  opts = opts || {}; if (!AU.ctx || VIDEO.speech === false || !text) { if (opts.show) opts.show(); return; } speechLoad();
  const k = speechKey(text), now = performance.now(); if ((SPEECH.recent.get(k) || 0) > now - 1500) { if (opts.show) opts.show(); return; } SPEECH.recent.set(k, now); if (SPEECH.recent.size > 200) SPEECH.recent.clear();
  const fem = opts.fem != null ? opts.fem : (who && FEMALE_WHO.test(who)) || (opts.actor && opts.actor.m && opts.actor.m.fem);
  speechEnqueue({ show: opts.show, stale: opts.radio ? 20000 : 12000, start: fin => {
    const e = SPEECH.idx && SPEECH.idx[k], v = e && (opts.player ? e.p || e.x || e.m : e.x || (fem ? e.f || e.m : e.m || e.f) || e.p);
    if (v) voicePack(v[0]).then(pk => speechPlay(voiceSlice(pk, v[1], v[2]), opts, fin)).catch(fin);
    else speechFallback(text, fem, opts, fin); } });
}
function speechPlay(buf, opts, fin) {
  if (fin) setTimeout(fin, buf.duration * 1000 + 60);
  const c = AU.ctx, s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = (opts.vol || 1) * (opts.radio ? .9 : 1);
  let last = s; if (opts.radio) { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; const sh = c.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.2); } sh.curve = cv; s.connect(hp); hp.connect(lp); lp.connect(sh); last = sh; }
  if (opts.actor && !opts.radio) { const p = sndPlace(opts.actor.x, opts.actor.z, 1, 40); g.gain.value *= Math.max(.25, p.g); if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p.pan * .6; last.connect(g); g.connect(pn); pn.connect(AU.master); s.start(); SPEECH.cur = s; return; } }
  last.connect(g); g.connect(AU.master); s.start(); SPEECH.cur = s;
}
/* lines with names or numbers in them: the browser's voice, picked once (prefer natural/online English voices) */
function speechFallback(text, fem, opts, fin) {
  fin = fin || (() => {}); if (!window.speechSynthesis) return fin(); const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang)); if (!vs.length) return fin();
  const nat = vs.filter(v => /natural|online|neural|google/i.test(v.name)), pool = nat.length ? nat : vs, fv = pool.filter(v => /female|zira|aria|jenny|samantha|susan|hazel|libby|sonia|emma|ava/i.test(v.name));
  const u = new SpeechSynthesisUtterance(String(text).replace(/[“”"]/g, '')); u.voice = fem && fv.length ? fv[0] : (pool.find(v => !fv.includes(v)) || pool[0]); u.rate = 1.05; u.volume = Math.min(1, (opts.vol || 1) * (VIDEO.master != null ? VIDEO.master : 1)); u.onend = u.onerror = fin; speechSynthesis.speak(u);
}
/* hook the game's text: subtitles (say), conversation windows (dlg) and the option you pick */
/* a subtitle waits for its voice when someone is still talking, so words and text stay together */
{ const _say = say; say = function (who, text, radio, dur) { if (!(G && !G.ended && !SPEECH.skip)) return _say(who, text, radio, dur);
  if (AU.ctx && VIDEO.speech !== false && speechBusy()) speak(text, who, { radio: !!radio, show: () => _say(who, text, radio, dur) });
  else { _say(who, text, radio, dur); speak(text, who, { radio: !!radio }); } }; }
{ const _dlg = dlg; dlg = function (name, text, opts) { _dlg(name, text, opts); speak(text, name, { actor: G && G.talkTo }); }; }
{ const _pick = dlgPick; dlgPick = function (i) { const o = dlg.opts && dlg.opts[i]; if (o && (/^["“]/.test(o[0]) || (SPEECH.idx && SPEECH.idx[speechKey(o[0])]))) speak(o[0], 'PLAYER', { player: true }); _pick(i); }; }

/* everything stops (a death, a cutscene cut, the menu): drop what's still waiting */
{ const _sa = AU.stopAll; AU.stopAll = function () { speechClear(); return _sa.apply(this, arguments); }; }
