/* SCATTO MATTO - suoni e musica sintetizzati con WebAudio: nessun file, nessun campionamento. Melodie scritte per questo gioco.
   tone() e hiss() vengono dal motore audio di Indy Sullivan 500. */
window.Snd = (() => {
  'use strict'; let ac, out, noise, coro, coroG, mute = false, brano = null, passo = 0, quando = 0, mus;
  try { mute = localStorage.getItem('scatto-muto') === '1'; } catch (e) { }
  const t = () => ac.currentTime;
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = mute ? 0 : .5; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .55; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    coro = ac.createBufferSource(); coro.buffer = noise; coro.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .7; coroG = ac.createGain(); coroG.gain.value = 0; coro.connect(f); f.connect(coroG); coroG.connect(out); coro.start();
    ac.resume().catch(() => { });
  }
  function tone(f, len, vol = .2, type = 'square', to = f, at = 0, dove = out) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = t() + at; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + len); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.001, s + len); o.connect(g); g.connect(dove); o.start(s); o.stop(s + len + .02); }
  function hiss(len, vol, f0, f1 = f0, q = 1, type = 'bandpass', at = 0, dove = out) { if (!ac) return; const b = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), s = t() + at; b.buffer = noise; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, s + len); g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + len); b.connect(f); f.connect(g); g.connect(dove); b.start(s, Math.random()); b.stop(s + len); }
  const seq = (L, d, vol, type = 'square') => L.forEach((f, i) => f && tone(f, d * 1.5, vol, type, f, i * d));
  const applauso = (n = 40, v = .1) => { for (let i = 0; i < n; i++) hiss(.03, v * (1 - i / n * .7), 1400 + Math.random() * 1400, 1200, 1.4, 'bandpass', i * .035 + Math.random() * .03); };
  const fx = {
    click: () => tone(620, .05, .1), no: () => tone(150, .18, .16), soldi: () => { tone(1200, .06, .13); tone(1700, .12, .13, 'square', 1700, .06); },
    posti: () => tone(330, .16, .16, 'triangle'), pronti: () => tone(494, .16, .2, 'triangle'), via: () => { hiss(.35, .9, 2400, 200, .5, 'lowpass'); tone(120, .15, .3, 'triangle', 40); }, falsa: () => { tone(220, .14, .2, 'sawtooth'); tone(185, .3, .2, 'sawtooth', 185, .16); }, scatto: () => tone(500, .16, .16, 'square', 1200),
    passo: () => hiss(.035, .13, 900, 300, .8, 'lowpass'), stacco: () => { tone(260, .16, .15, 'square', 620); hiss(.07, .2, 700, 300, .8); }, carica: () => tone(300, .28, .07, 'triangle', 900), bravo: () => { tone(988, .06, .12); tone(1480, .12, .12, 'square', 1480, .06); }, presto: () => tone(240, .16, .15, 'sawtooth', 110),
    ostacolo: () => { hiss(.12, .4, 1600, 400, 1); tone(170, .12, .2, 'square', 80); }, pulito: () => tone(740, .05, .07), testimone: () => { [900, 700, 820].forEach((f, i) => tone(f, .05, .15, 'triangle', f, i * .09)); }, cambio: () => { tone(660, .07, .14); tone(880, .1, .14, 'square', 880, .06); }, tuffo: () => hiss(.2, .2, 600, 2200, 1),
    arrivo: () => { tone(784, .08, .13); tone(1047, .2, .13, 'square', 1047, .08); }, sabbia: () => hiss(.35, .42, 2600, 500, .5), tappeto: () => { hiss(.2, .35, 400, 90, .6, 'lowpass'); tone(90, .16, .2, 'triangle', 45); }, tonfo: () => { hiss(.16, .4, 500, 100, .6, 'lowpass'); tone(80, .2, .25, 'triangle', 36); }, asticella: () => [1250, 980, 1120].forEach((f, i) => tone(f, .06, .13, 'triangle', f, i * .1 + .04)),
    asta: () => tone(140, .8, .14, 'triangle', 420), lancio: () => hiss(.34, .3, 500, 3000, 1.6), terra: () => { hiss(.12, .35, 700, 150, .7, 'lowpass'); tone(110, .1, .2, 'triangle', 50); }, rete: () => { for (let i = 0; i < 5; i++) hiss(.09, .2, 3000 - i * 300, 1200, 5, 'bandpass', i * .06); }, giro: () => hiss(.12, .12, 500, 1100, 2),
    arco: () => { tone(420, .1, .18, 'triangle', 140); hiss(.25, .14, 3200, 1200, 2); }, bersaglio: () => { hiss(.06, .4, 500, 200, .8, 'lowpass'); tone(200, .07, .2, 'triangle', 90); }, vuoto: () => tone(190, .12, .1, 'triangle', 120), piatto: () => { tone(700, .05, .1, 'square', 300); hiss(.12, .12, 1400, 2600, 2); }, colpito: () => { hiss(.18, .6, 2200, 260, .5, 'lowpass'); [2400, 3100, 2700].forEach((f, i) => tone(f, .05, .06, 'triangle', f * .8, .04 + i * .03)); }, sparo: () => hiss(.2, .6, 1800, 200, .5, 'lowpass'),
    misura: () => { seq([659, 784, 988], .09, .13); applauso(26, .08); }, record: () => { seq([523, 659, 784, 1047, 0, 784, 1047, 1319], .1, .16); applauso(60, .11); }, nullo: () => seq([330, 262, 208], .14, .14, 'sawtooth'), tocca: () => seq([587, 880], .09, .11),
    vittoria: () => { seq([392, 523, 659, 784, 659, 784, 1047], .13, .17); seq([196, 262, 330, 392, 330, 392, 523], .13, .12, 'triangle'); applauso(80, .1); }, fuori: () => seq([392, 370, 349, 330, 0, 247], .18, .15, 'triangle')
  };
  /* ---- musica: tre voci e batteria, un passo = un sedicesimo. Note in semitoni da La2 (110 Hz), '.' = pausa */
  const N = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ', hz = c => 110 * Math.pow(2, N.indexOf(c) / 12);
  const BRANI = {
    titolo: { bpm: 142, me: 'p.p.s.p.u.w.u.s.p...n.p.s.......n.n.r.n.u.r.n.k.i...k.n.p.......p.p.s.p.u.w.u.B.z...w.u.w.......u.w.u.s.p.n.p.s.u.s.p.n.p.......', ba: 'd...k.d.p...k.d.d...k.d.p...k.d.b...i.b.n...i.b.g...n.g.i...i.k.d...k.d.p...k.d.k...r.k.i...p.i.g...n.g.i...p.i.d.d.k.k.d...d...', ac: 'p', dr: 'x.h.s.h.x.xhs.h.' },
    calma: { bpm: 96, me: 'i...m...p.......r...p...m.......k...n...r.......p...n...k.......i...m...p.......u...r...p.......n...m...k...f...i...............', ba: 'i.......p.......f.......m.......k.......r.......d.......k.......i.......p.......f.......m.......k.......d.......i.......p.......', dr: '..h...h...h...h.' },
    sfida: { bpm: 156, me: '................p...p.r.s...r...................s...s.u.w...u...................w...w.x.w.u.s.r.................p.r.s.u.w.x.z.B.', ba: 'd.d.d.d.d.d.d.d.d.d.d.d.d.d.d.d.g.g.g.g.g.g.g.g.g.g.g.g.g.g.g.g.b.b.b.b.b.b.b.b.b.b.b.b.b.b.b.b.i.i.i.i.i.i.i.i.i.i.i.i.i.i.i.i.', dr: 'x..hs..hx.xhs..h' }
  };
  function musica(n) { if (brano === n) return; brano = n; passo = 0; quando = ac ? t() + .08 : 0; }
  setInterval(() => {
    if (!ac || !brano || ac.state !== 'running' || document.hidden) { quando = 0; return; } const B = BRANI[brano], d = 60 / B.bpm / 4; if (quando < t()) quando = t() + .05;
    while (quando < t() + .22) { const at = quando - t(), k = passo % B.me.length, m = B.me[k], b = B.ba[k % B.ba.length], r = B.dr[k % B.dr.length]; if (m !== '.') { tone(hz(m) * 2, d * 2.2, .085, 'square', hz(m) * 2, at, mus); tone(hz(m) * 2.01, d * 3.5, .035, 'sawtooth', hz(m) * 2.01, at + d, mus); } if (b !== '.') tone(hz(b) / 2, d * 1.8, .22, 'triangle', hz(b) / 2, at, mus); if (r === 'x') tone(130, .11, .3, 'triangle', 40, at, mus); if (r === 's') hiss(.09, .16, 1800, 900, .8, 'bandpass', at, mus); if (r === 'h') hiss(.025, .07, 7000, 7000, 1, 'highpass', at, mus); passo++; quando += d; }
  }, 60);
  return { init, musica, tifo(v) { if (ac) coroG.gain.setTargetAtTime(v * .16, t(), .25); }, play: (n, v) => ac && !mute && fx[n] && fx[n](v), get muto() { return mute; }, toggle() { mute = !mute; try { localStorage.setItem('scatto-muto', mute ? '1' : '0'); } catch (e) { } if (out) out.gain.value = mute ? 0 : .5; return !mute; } };
})();
