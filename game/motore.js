/* SCATTO MATTO - motore comune, derivato da Indy Sullivan 500: schermo a pixel veri scritti uno per uno, carattere 5x7,
   e comandi di piu' persone sullo stesso dispositivo (tastiera divisa, gamepad, tocco). */
window.Motore = (() => {
  'use strict';
  const W = 384, H = 216, $ = id => document.getElementById(id);
  const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, hx = h => rgb(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
  const mix = (a, b, t) => { const q = k => Math.round((a >>> k & 255) * (1 - t) + (b >>> k & 255) * t); return (255 << 24 | q(16) << 16 | q(8) << 8 | q(0)) >>> 0; };

  /* ------------------------------------------------ schermo */
  const small = document.createElement('canvas'); small.width = W; small.height = H;
  const sc = small.getContext('2d'), frame = sc.createImageData(W, H), fb = new Uint32Array(frame.data.buffer), out = $('scr'), oc = out.getContext('2d');
  function fit() { const n = Math.max(1, Math.min(8, Math.ceil(out.clientWidth * (devicePixelRatio || 1) / W))); if (out.width !== W * n) { out.width = W * n; out.height = H * n; } oc.imageSmoothingEnabled = false; }
  addEventListener('resize', fit);
  const mostra = () => { sc.putImageData(frame, 0, 0); oc.drawImage(small, 0, 0, out.width, out.height); };

  const dot = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) fb[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { x = Math.floor(x); y = Math.floor(y); const a = Math.max(0, x), b = Math.max(a, Math.min(W, x + w)); for (let j = Math.max(0, y), e = Math.min(H, y + h); j < e; j++) fb.fill(c, j * W + a, j * W + b); };
  const line = (x0, y0, x1, y1, c, sp = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); sp === 1 ? dot(x, y, c) : rect(x, y, sp, sp, c); } };
  const disc = (cx, cy, r, c) => { for (let j = -Math.ceil(r); j <= r; j++) { const w = Math.sqrt(Math.max(0, r * r - j * j)); if (Math.abs(j) <= r) rect(Math.round(cx - w), Math.round(cy + j), Math.max(1, Math.round(w * 2)), 1, c); } };
  const velo = (x, y, w, h, c, t) => { for (let j = Math.max(0, y | 0); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(W, x + w); i++) fb[j * W + i] = mix(fb[j * W + i], c, t); };

  /* carattere 5x7 a colonne, lo stesso di Indy Sullivan */
  const FONT = { A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543', 0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E', '!': '00005F0000', '.': '0060600000', ':': '0036360000', '%': '2313086462', '-': '0808080808', '/': '2010080402', '\'': '0005030000', '°': '0609090600', '+': '08083E0808', '?': '0201510906', '*': '14083E0814' };
  const glyph = {}; for (const k in FONT) glyph[k] = [0, 1, 2, 3, 4].map(i => parseInt(FONT[k].substr(i * 2, 2), 16));
  const MINI = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '.': '00002', '!': '22202', '-': '00700', ':': '02020', '+': '02720', '\'': '22000', '%': '51245', '/': '11244' };
  const netto = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const mini = (s, x, y, c) => { x |= 0; y |= 0; for (const ch of netto(s)) { const g = MINI[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (+g[j] >> (2 - i) & 1) dot(x + i, y + j, c); x += 4; } };
  const larg = (s, z = 1) => { let n = 0; for (const ch of netto(s)) n += ch === '.' ? 4 : 6; return n * z; };
  function text(s, x, y, c, bordo, z = 1) {
    s = netto(s); x = Math.round(x); y = Math.round(y);
    const pass = (o, q) => { let X = x; for (const ch of s) { const g = glyph[ch]; if (g) for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (g[i] >> j & 1) rect(X + i * z - o, y + j * z - o, z + 2 * o, z + 2 * o, typeof q === 'function' ? q(j) : q); X += (ch === '.' ? 4 : 6) * z; } };
    if (bordo != null) pass(1, bordo); pass(0, c);
  }
  const centro = (s, y, c, z = 2, x = W / 2) => text(s, x - larg(s, z) / 2, y, c, rgb(16, 16, 28), z);

  /* ------------------------------------------------ comandi: a ogni persona due tasti da martellare e uno per l'azione */
  const SET = [
    { s: ['ArrowLeft'], d: ['ArrowRight'], a: ['ArrowUp', 'Space', 'Enter'], txt: ['← →', '↑'] },
    { s: ['KeyA'], d: ['KeyD'], a: ['KeyW'], txt: ['A D', 'W'] },
    { s: ['KeyJ'], d: ['KeyL'], a: ['KeyI'], txt: ['J L', 'I'] },
    { s: ['Numpad4', 'KeyV'], d: ['Numpad6', 'KeyN'], a: ['Numpad8', 'KeyG'], txt: ['V N', 'G'] }
  ];
  const giu = {}, passi = [0, 0, 0, 0], ultimo = ['', '', '', ''], padGiu = [{}, {}, {}, {}], padAz = [0, 0, 0, 0], tocco = { passi: 0, azione: 0 };
  let bloccati = true, suPremuto = () => { };
  const falcata = (i, lato) => { passi[i] += lato === ultimo[i] ? .45 : 1; ultimo[i] = lato; };   // vale piena solo alternando i due tasti
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
    if (!bloccati && (c.startsWith('Arrow') || c === 'Space' || c === 'Enter')) e.preventDefault();
    if (e.repeat || giu[c]) return; giu[c] = 1; if (SET.some(k => k.s.includes(c) || k.d.includes(c))) document.body.classList.remove('touch');   // chi usa la tastiera non ha bisogno del pad
    SET.forEach((k, i) => { if (k.s.includes(c)) falcata(i, 's'); else if (k.d.includes(c)) falcata(i, 'd'); }); suPremuto(c, e);
  });
  addEventListener('keyup', e => { giu[e.code] = 0; }); addEventListener('blur', () => { for (const k in giu) giu[k] = 0; });
  let padMenu = 0;
  function gamepad() {
    let P = []; try { P = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); } catch (e) { }
    P.slice(0, 4).forEach((g, i) => {
      const B = n => !!(g.buttons[n] && g.buttons[n].pressed), S = B(2) || B(14) || B(4), D = B(1) || B(15) || B(5), q = padGiu[i]; if (S && !q.s) falcata(i, 's'); if (D && !q.d) falcata(i, 'd'); q.s = S; q.d = D;
      const a = B(0) || B(7) || B(6) || B(3); if (a && !padAz[i]) suPremuto('Pad', null); padAz[i] = a ? 1 : 0;
    }); return P.length;
  }
  /* da soli valgono tutti i tasti; in compagnia ognuno ha i suoi. Il tocco va a chi e' di turno */
  function leggi(i, soli, conTocco) {
    let run = 0, act = 0; for (let k = 0; k < 4; k++) if (soli || k === i) { run += passi[k]; passi[k] = 0; if (SET[k].a.some(c => giu[c]) || padAz[k]) act = 1; }
    if (conTocco) { run += tocco.passi; tocco.passi = 0; if (tocco.azione) act = 1; } return { run: Math.min(run, 2), act };
  }
  const svuota = () => { passi.fill(0); tocco.passi = 0; };

  /* ---- tocco: a sinistra il pad da sfregare, a destra due punti d'azione (in alto e in basso) */
  const zona = $('tocco'), pad = $('pad'), pomo = pad.firstElementChild, zone = [$('zAlto'), $('zBasso')]; let idPad = null; const idAz = {};
  const S = { sx: 0, sy: 0, fx: 0, fy: 0, r: 1 };
  /* una falcata = un'inversione di direzione, oppure un tratto lungo quasi quanto il pad (cosi' vale anche girare in tondo) */
  function sfrega(x, y) {
    const lungo = Math.max(70, S.r * .85), dF = Math.hypot(S.fx - S.sx, S.fy - S.sy), d = Math.hypot(x - S.sx, y - S.sy), rx = x - S.fx, ry = y - S.fy, r = Math.hypot(rx, ry);
    if (dF >= 9 && r >= 9 && rx * (S.fx - S.sx) + ry * (S.fy - S.sy) < -.3 * r * dF) { tocco.passi++; S.sx = S.fx; S.sy = S.fy; S.fx = x; S.fy = y; }
    else if (d >= lungo) { tocco.passi++; S.sx = S.fx = x; S.sy = S.fy = y; }
    else if (d > dF) { S.fx = x; S.fy = y; }
  }
  const muoviPomo = (x, y) => { const r = pad.getBoundingClientRect(), k = v => Math.max(-.42, Math.min(.42, v)); pomo.style.transform = `translate(${k((x - r.left) / r.width - .5) * r.width}px,${k((y - r.top) / r.height - .5) * r.height}px)`; };
  zona.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; e.preventDefault();
    if (e.clientX > innerWidth * .62) { const z = zone[e.clientY < innerHeight / 2 ? 0 : 1]; idAz[e.pointerId] = z; z.classList.add('on'); tocco.azione = 1; suPremuto('Tocco', e); }
    else if (idPad == null) { idPad = e.pointerId; S.r = pad.getBoundingClientRect().width; S.sx = S.fx = e.clientX; S.sy = S.fy = e.clientY; pad.classList.add('on'); muoviPomo(e.clientX, e.clientY); }
    try { zona.setPointerCapture(e.pointerId); } catch (_) { }
  });
  zona.addEventListener('pointermove', e => { if (e.pointerId !== idPad) return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of L.length ? L : [e]) sfrega(q.clientX, q.clientY); muoviPomo(e.clientX, e.clientY); });
  const alza = e => { if (e.pointerId === idPad) { idPad = null; pad.classList.remove('on'); pomo.style.transform = ''; } if (idAz[e.pointerId]) { const z = idAz[e.pointerId]; delete idAz[e.pointerId]; if (!Object.values(idAz).includes(z)) z.classList.remove('on'); tocco.azione = Object.keys(idAz).length ? 1 : 0; } };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zona.addEventListener(t, alza);
  const aDito = () => document.body.classList.contains('touch');
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);
  if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
  addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (e.target.closest && e.target.closest('#tocco')) e.preventDefault(); }, { passive: false });

  return { W, H, fb, rgb, hx, mix, fit, mostra, dot, rect, line, disc, velo, text, mini, larg, centro, netto, SET, leggi, svuota, gamepad, aDito, set suPremuto(f) { suPremuto = f; }, set bloccati(v) { bloccati = v; } };
})();
