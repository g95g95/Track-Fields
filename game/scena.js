/* SCATTO MATTO - i tre stadi, dipinti pixel per pixel all'avvio: cielo, sfondo lontano, pubblico, cartelloni, campo. */
window.Scena = (() => {
  'use strict';
  const { fb, W, H, hx, mix, rgb, rect, text, mini, larg } = Motore, L = 640, OR = 108;      // OR = riga dove finiscono i cartelloni e comincia il campo
  const C = {
    aia: { cielo: ['#3c9cf0', '#6cbcfc', '#a8dcfc', '#d8f0fc'], prato: ['#58b43c', '#4ca434'], bordo: '#388028', pista: ['#d86c3c', '#cc6034'], linea: '#fcf4e4', sabbia: ['#f0d490', '#dcb870'], cart: ['#f4ecd0', '#a83020', '#f4ecd0', '#207048', '#f8d040', '#383050'] },
    porto: { cielo: ['#5c3c8c', '#b85490', '#f07c70', '#fcc070'], prato: ['#6c9c40', '#5c8c3c'], bordo: '#446c30', pista: ['#b84c50', '#ac4448'], linea: '#fce8d0', sabbia: ['#f0c088', '#d8a070'], cart: ['#103c60', '#fcd878', '#f4e4d0', '#c04848', '#208088', '#fcf0e0'] },
    lampioni: { cielo: ['#0c0c24', '#14183c', '#202858', '#343c78'], prato: ['#2c8450', '#247444'], bordo: '#185434', pista: ['#3c60a8', '#34569c'], linea: '#e8f4fc', sabbia: ['#d8c898', '#b8a878'], cart: ['#f8e040', '#181830', '#e83870', '#fcfcfc', '#28c8d8', '#101828'] }
  };
  const SPONSOR = { aia: ['MULINO GELSO', 'FIENO BUONO', 'TRATTORIA AIA', 'MIELE PIA'], porto: ['CANTIERI BORA', 'GELATI ONDA', 'RETI E NODI', 'BAR FARO'], lampioni: ['RADIO ZONZO', 'TRAM 12', 'PIZZA LUNA', 'SCARPE LAMPO'] };
  const tela = (w, h) => { const d = new Uint32Array(w * h); return { w, h, d, r(x, y, a, b, c) { x |= 0; y |= 0; for (let j = Math.max(0, y); j < Math.min(h, y + b); j++) for (let i = x; i < x + a; i++) d[j * w + ((i % w) + w) % w] = c; }, p(x, y, c) { x = ((x | 0) % w + w) % w; y |= 0; if (y >= 0 && y < h) d[y * w + x] = c; } }; };
  const h = hx, palla = (t, cx, cy, r, c, d, rnd) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = Math.hypot(i, j) + (rnd() - .5) * 1.6; if (q <= r) t.p(cx + i, cy + j, i + j * 1.3 > r * .35 ? d : c); } };
  const VESTITI = ['#e84038', '#f8d030', '#4080f0', '#f8f8f8', '#38b860', '#f080b0', '#9050d0', '#f08830', '#40c8d0', '#303858'].map(h), PELLE = ['#f4bc90', '#c88454', '#8c5430', '#ffd0a8'].map(h), CAPELLI = ['#30201c', '#805028', '#d8a840', '#181418', '#b0b0b8'].map(h);

  /* fondale lontano: FL righe sopra la linea dei cartelloni */
  const FL = 74;
  function lontano(id, rnd) {
    const t = tela(L, FL), r = t.r, sinp = (x, a, k, f) => Math.sin(x / L * Math.PI * 2 * k + f) * a;
    if (id === 'aia') {
      for (let x = 0; x < L; x++) { const y = 34 + sinp(x, 7, 2, 0) + sinp(x, 3, 5, 1); for (let j = y | 0; j < FL; j++) t.p(x, j, h(j - y < 2 ? '#a4d0a8' : '#8cc09c')); }
      for (let x = 0; x < L; x++) { const y = 46 + sinp(x, 6, 3, 2) + sinp(x, 2, 7, 0); for (let j = y | 0; j < FL; j++) t.p(x, j, h(((x + j * 2) >> 3) % 3 && j - y > 3 ? '#7cb450' : '#90c45c')); }
      for (let k = 0; k < 9; k++) { const x = 30 + k * 71 + rnd() * 24, a = 20 + rnd() * 9, b = 56 + sinp(x, 6, 3, 2) - 6; for (let j = 0; j < a; j++) { const w = 1 + Math.sin(Math.min(1, j / a * 1.25) * Math.PI * .8) * 3.4; for (let i = -w; i <= w; i++) t.p(x + i, b - a + j, h(i > .5 ? '#1c5434' : '#2c7044')); } t.r(x, b, 1, 3, h('#5c4030')); }
      for (const x of [120, 430]) { r(x, 36, 34, 18, h('#f0d8b0')); r(x + 24, 36, 10, 18, h('#d0b088')); for (let j = 0; j < 7; j++) r(x - 2 + j, 35 - j, 38 - j * 2, 1, h(j % 2 ? '#c05c3c' : '#a84c30')); for (const q of [5, 14, 27]) r(x + q, 41, 4, 5, h('#507080')); r(x + 14, 47, 5, 7, h('#704830')); }
    } else if (id === 'porto') {
      for (let j = 34; j < FL; j++) for (let x = 0; x < L; x++) { const q = (j - 34) / 40; t.p(x, j, mix(h('#f0a078'), h('#48507c'), Math.min(1, q * 1.5))); if (rnd() < .1 - q * .05) t.p(x, j, h('#fcd8a0')); }
      for (let x = 0; x < L; x++) { const y = 34 - Math.max(0, sinp(x, 9, 2, .6)) - Math.max(0, sinp(x, 3, 6, 0)); for (let j = y | 0; j < 34; j++) t.p(x, j, h('#8c5088')); }
      { const x = 190; for (let j = 0; j < 38; j++) { const w = 3 + j * .07; for (let i = -w; i <= w; i++) t.p(x + i, 8 + j, h((j / 7 | 0) % 2 ? (i > 1 ? '#a83040' : '#d84848') : (i > 1 ? '#d0b0a8' : '#fcecd8'))); } r(x - 5, 4, 11, 4, h('#403048')); r(x - 3, 0, 7, 4, h('#fcf080')); r(x - 14, 44, 30, 6, h('#583c50')); }
      for (const [x, s, c] of [[60, 1, '#fcf4e8'], [330, 1.4, '#fce0b0'], [420, .9, '#f4f0f0'], [540, 1.2, '#e85850']]) { const a = 17 * s | 0; for (let j = 0; j < a; j++) { r(x + 1, 48 - a + j, j * .62, 1, h(c)); r(x - j * .4, 48 - a + j + 2, j * .4, 1, mix(h(c), h('#8c5088'), .35)); } r(x - 7 * s, 50, 16 * s, 3, h('#583050')); }
    } else {
      for (let x = 0; x < L;) { const w = 14 + rnd() * 26 | 0, a = 20 + rnd() * 44 | 0, c = h(['#181c40', '#20244c', '#141838', '#282c58'][rnd() * 4 | 0]); r(x, FL - a, w, a, c); r(x + w - 2, FL - a, 2, a, mix(c, h('#000010'), .35)); if (rnd() < .3) { r(x + w / 2, FL - a - 7, 1, 7, c); t.p(x + w / 2, FL - a - 8, h('#fc4040')); } for (let j = FL - a + 3; j < FL - 2; j += 4) for (let i = x + 2; i < x + w - 3; i += 4) if (rnd() < .42) r(i, j, 2, 2, h(['#fce080', '#f8c050', '#a8d8fc'][rnd() * 3 | 0])); x += w; }
    }
    return t;
  }
  /* pubblico e cartelloni: due disegni (braccia giu', braccia su) che si alternano a colonne */
  const VH = 62;
  function spalti(id, su, seme) {
    const t = tela(L, VH), r = t.r, rnd = Sim.rng(seme), k = C[id], cy = VH - 13;
    const omino = (x, y) => { const v = VESTITI[rnd() * 10 | 0], p = PELLE[rnd() * 4 | 0], c = CAPELLI[rnd() * 5 | 0], s = rnd() < .8 && su ? 1 : 0; r(x, y - s, 5, 5, v); r(x + 4, y - s, 1, 5, mix(v, h('#101020'), .3)); r(x + 1, y - 4 - s, 3, 4, p); r(x + 1, y - 5 - s, 3, 2, c); if (s) { r(x - 1, y - 6, 1, 5, p); r(x + 5, y - 6, 1, 5, p); } };
    if (id === 'aia') {
      for (let q = 0; q < 6; q++) { const x = 50 + q * 108 + rnd() * 20; r(x - 2, cy - 26, 5, 28, h('#6c4428')); r(x + 1, cy - 26, 2, 28, h('#54341c')); for (const [a, b, s] of [[-9, -30, 10], [8, -31, 10], [0, -38, 10]]) palla(t, x + a | 0, cy + b, s, h('#48a040'), h('#308034'), Sim.rng(q * 9 + s + a + 20)); for (let i = 0; i < 5; i++) t.r(x - 12 + rnd() * 24, cy - 40 + rnd() * 16, 2, 2, h('#e84038')); }
      for (let q = 0; q < 3; q++) { const x = 95 + q * 215; for (const [a, b] of [[0, 0], [17, 0], [34, 0], [8, -10], [25, -10], [17, -20]]) { r(x + a, cy - 10 + b, 16, 10, h('#e8c050')); r(x + a, cy - 1 + b, 16, 1, h('#b88c30')); r(x + a + 15, cy - 10 + b, 1, 10, h('#b88c30')); r(x + a + 4, cy - 10 + b, 1, 10, h('#c84838')); r(x + a + 11, cy - 10 + b, 1, 10, h('#c84838')); } omino(x + 13, cy - 15); omino(x + 30, cy - 15); omino(x + 22, cy - 25); }
      { const x = 545; r(x, cy - 16, 28, 9, h('#d83828')); r(x + 18, cy - 28, 14, 14, h('#d83828')); r(x + 20, cy - 26, 10, 8, h('#a8dcfc')); r(x + 4, cy - 23, 2, 8, h('#383840')); for (const [a, b, q, c] of [[25, 7, 8, '#303038'], [25, 7, 3, '#f8d040'], [4, 4, 5, '#303038']]) palla(t, x + a, cy - b, q, h(c), h(c), () => .5); }
      for (let x = 2; x < L; x += 7) if (rnd() < .72 && (x % 215 < 88 || x % 215 > 150) && (x < 536 || x > 582)) omino(x + rnd() * 2, cy - 5 - (rnd() * 3 | 0));
      for (let x = 0; x < L; x += 16) r(x, cy - 5, 3, 8, h('#a87848')); r(0, cy - 3, L, 2, h('#c89860')); r(0, cy + 0, L, 1, h('#906030'));
    } else {
      const file = id === 'porto' ? 3 : 4, passo = 9, top = cy - file * passo - 1; r(0, top - 1, L, file * passo + 6, h(id === 'porto' ? '#b88878' : '#283058'));
      for (let f = 0; f < file; f++) { const y = top + f * passo + 6; r(0, y + 3, L, 2, h(id === 'porto' ? '#d8a890' : '#38427c')); r(0, y + 5, L, 1, h(id === 'porto' ? '#906058' : '#1c2348')); for (let x = (f % 2) * 3; x < L; x += 7) { if ((x + 10) % 160 < 9) continue; if (rnd() < .9) omino(x, y); } }
      for (let x = 0; x < L; x += 160) { r(x - 9, top, 8, file * passo + 4, h(id === 'porto' ? '#c89880' : '#303a6c')); for (let j = 0; j < file * passo; j += 3) r(x - 9, top + j, 8, 1, h(id === 'porto' ? '#986858' : '#202850')); }
      if (id === 'porto') for (const x of [40, 360]) { for (let i = 0; i < 90; i++) r(x + i, top - 8 + Math.abs(i - 45) * .06, 1, 6 + (i >> 2 & 1), h((i / 9 | 0) % 2 ? '#fcf0e0' : '#e05048')); r(x + 2, top - 3, 2, 14, h('#604048')); r(x + 86, top - 3, 2, 14, h('#604048')); }
      else r(0, top - 3, L, 2, h('#fcf4b0'));
    }
    r(0, cy, L, 13, h('#202030')); const S = SPONSOR[id]; for (let i = 0; i < 8; i++) { const c = i % 3 * 2, x = i * 80; r(x + 1, cy + 1, 78, 11, h(k.cart[c])); r(x + 1, cy + 11, 78, 1, mix(h(k.cart[c]), h('#101020'), .35)); scrivi(t, S[i % 4], x + 40 - S[i % 4].length * 3 + .5, cy + 3, h(k.cart[c + 1])); }
    return t;
  }
  function scrivi(t, s, x, y, c) { for (const ch of s) { const g = Motore_glifo(ch); if (g) g.forEach((b, i) => { for (let j = 0; j < 7; j++) if (b >> j & 1) t.p(x + i, y + j, c); }); x += 6; } }
  /* il carattere si legge disegnandolo sullo schermo: evita una seconda copia dei glifi */
  const gl = {}; function Motore_glifo(ch) { if (ch === ' ') return null; if (gl[ch]) return gl[ch]; const sv = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { sv.push(fb[j * W + i]); fb[j * W + i] = 0; } text(ch, 0, 0, 0xffffffff); const o = [0, 0, 0, 0, 0]; for (let j = 0, n = 0; j < 7; j++) for (let i = 0; i < 5; i++, n++) { if (fb[j * W + i]) o[i] |= 1 << j; fb[j * W + i] = sv[n]; } return gl[ch] = o; }

  const pronte = {};
  function stadio(id) {
    if (pronte[id]) return pronte[id]; const k = C[id], c = {}; for (const q in k) c[q] = Array.isArray(k[q]) ? k[q].map(h) : h(k[q]);
    const grad = new Uint32Array(400); for (let y = 0; y < 400; y++) { const u = Math.min(2.999, y / 108 * 3), i = u | 0, f = u - i; grad[y] = mix(c.cielo[i], c.cielo[i + 1], Math.round(f * 5) / 5); }
    return pronte[id] = { id, c, grad, su_: { aia: 0, porto: 22, lampioni: 32 }[id], far: lontano(id, Sim.rng(5)), giu: spalti(id, 0, 77), su: spalti(id, 1, 77), alto: h({ aia: '#2880dc', porto: '#40307c', lampioni: '#08081c' }[id]) };
  }
  /* cielo + fondale + spalti. camX in pixel, camY = di quanto sale la telecamera, tifo 0..1 */
  function sfondo(S, camX, camY, tifo, t) {
    const or = OR + camY; for (let y = 0; y < H; y++) { const w = y - camY * .5; fb.fill(w < 0 ? S.alto : S.grad[Math.min(399, w | 0)], y * W, y * W + W); }
    if (S.id === 'lampioni') for (let i = 0; i < 46; i++) { const x = (i * 97 + 31) % W, y = (i * 53) % 90 + camY * .5 | 0; if (y >= 0 && y < H && (i + (t * 2 | 0)) % 9) fb[y * W + x] = i % 4 ? 0xff9c8c78 : 0xfffcf0e8; for (let q = 1; q < 3; q++) { const y2 = y - q * 90; if (y2 >= 0) fb[y2 * W + x] = 0xffb0a090; } }
    if (S.id === 'porto') { const x = 292 - camX * .03 % 40, y = 52 + camY * .4; for (let j = -15; j < 15; j++) { const w = Math.sqrt(225 - j * j); if (j < 4 || (j & 1)) rect(x - w, y + j, w * 2, 1, j < -5 ? 0xffa8f4fc : 0xff80d8fc); } }
    if (S.id === 'aia') { for (const [a, b, s] of [[60, 30, 1], [210, 44, .7], [340, 26, 1.2], [470, 52, .6]]) { const x = ((a - camX * .05 - t * 1.5) % 520 + 520) % 520 - 60, y = b + camY * .4; for (const [u, v, r] of [[0, 0, 8], [10, -4, 10], [22, 0, 8], [11, 3, 7]]) Motore.disc(x + u * s, y + v * s, r * s, 0xfffcfcfc); rect(x - 7 * s, y + 6 * s, 36 * s, 2, 0xffece0d0); } }
    copia(S.far, camX * .14, or - 13 - FL + 6 - S.su_ + camY * -.12); const y0 = or - VH;
    for (let x = 0; x < W; x++) { const u = ((x + camX * .8 | 0) % L + L) % L, col = u / 13 | 0, su = Math.sin(col * 12.9 + Math.floor(t * 7 + col * .37) * 4.1) * .5 + .5 < tifo, F = su ? S.su : S.giu; for (let j = 0; j < VH; j++) { const y = y0 + j | 0; if (y < 0 || y >= H) continue; const v = F.d[j * L + u]; if (v) fb[y * W + x] = v; } }
    if (S.id === 'lampioni') for (let i = -1; i < 4; i++) { const x = i * 190 + 60 - (camX * .5 % 190), y = or - 101; rect(x - 1, y + 10, 3, 40, 0xff483828); rect(x - 13, y, 27, 11, 0xff584838); for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) rect(x - 11 + a * 5, y + 2 + b * 4, 3, 3, 0xfff0fcfc); }
  }
  function copia(t, sx, y0) { y0 |= 0; sx |= 0; for (let j = 0; j < t.h; j++) { const y = y0 + j; if (y < 0 || y >= H) continue; for (let x = 0; x < W; x++) { const v = t.d[j * t.w + (((x + sx) % t.w) + t.w) % t.w]; if (v) fb[y * W + x] = v; } } }

  /* campo: righe inclinate per dare profondita'. X(m, y) = colonna sullo schermo del metro m alla riga y */
  const INC = .42, vista = (camX, camY, S = 16) => { const V = { camX, camY, S, x: (m, y) => m * S - camX + (150 - y) * INC, y: q => q + camY }; return V; };
  function prato(S, V, y0, y1) { const c = S.c; for (let y = Math.max(0, y0 + V.camY | 0); y < Math.min(H, y1 + V.camY); y++) { const q = y - V.camY, off = V.camX - (150 - q) * INC; for (let x = 0; x < W; x++) fb[y * W + x] = c.prato[Math.floor((x + off) / (V.S * 5)) & 1]; } if (y0 <= OR) rect(0, OR + V.camY, W, 2, c.bordo); }
  function fascia(S, V, y0, y1, m0, m1, col) { for (let y = Math.max(0, y0 + V.camY | 0); y < Math.min(H, y1 + V.camY); y++) { const q = y - V.camY, a = Math.max(0, Math.round(V.x(m0, q))), b = Math.min(W, Math.round(V.x(m1, q))); if (b > a) fb.fill(col, y * W + a, y * W + b); } }
  function grana(S, V, y0, y1, m0, m1, col, seme = 7) { const n = (m1 - m0) * (y1 - y0) / 3 | 0, r = Sim.rng(seme); for (let i = 0; i < n; i++) { const m = m0 + r() * (m1 - m0), y = y0 + r() * (y1 - y0) | 0; Motore.dot(V.x(m, y), y + V.camY, col); } }
  const trasversale = (S, V, m, y0, y1, col, sp = 1) => { for (let y = y0; y < y1; y++) rect(Math.round(V.x(m, y)), y + V.camY, sp, 1, col); };
  return { stadio, sfondo, vista, prato, fascia, grana, trasversale, OR, INC, SPONSOR };
})();
