/* SCATTO MATTO - personaggi: non ci sono fogli di sprite, ogni figura e' uno scheletro posato e ridotto a pixel a ogni fotogramma.
   Angoli in radianti: 0 = verso il basso, positivo = in avanti (a destra). */
window.Atleti = (() => {
  'use strict';
  const { fb, W, H, hx, mix } = Motore, NERO = hx('#141420'), sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const T = c => [hx(c), mix(hx(c), hx('#1a1030'), .34)];
  const PELLI = ['#f4bc90', '#c88454', '#8c5430', '#ffd0a8', '#a86c40'].map(T);
  /* cast originale. I primi quattro sono i colori delle persone, gli altri del computer */
  const CAST = [
    { nome: 'Rosso', maglia: T('#e83028'), calz: T('#f4f0e4'), pelle: PELLI[0], cap: hx('#5c2c14'), stile: 'corto', c: '#e83028' },
    { nome: 'Giallo', maglia: T('#f8c818'), calz: T('#2858c0'), pelle: PELLI[2], cap: hx('#1c1418'), stile: 'coda', c: '#f8c818' },
    { nome: 'Blu', maglia: T('#4078f0'), calz: T('#f8f8f8'), pelle: PELLI[3], cap: hx('#f0b030'), stile: 'cresta', c: '#5c8cff' },
    { nome: 'Verde', maglia: T('#28b448'), calz: T('#202838'), pelle: PELLI[1], cap: hx('#201820'), stile: 'afro', c: '#28b448' }
  ];
  const RIVALI = [
    { nome: 'Nina Saetta', maglia: T('#a040d8'), calz: T('#f0e0ff'), pelle: PELLI[0], cap: hx('#d84818'), stile: 'coda', c: '#b45cec' },
    { nome: 'Olmo Pertica', maglia: T('#f07c20'), calz: T('#583018'), pelle: PELLI[3], cap: hx('#a87840'), stile: 'fascia', c: '#f07c20' },
    { nome: 'Tea Turbine', maglia: T('#18b0b0'), calz: T('#103c50'), pelle: PELLI[4], cap: hx('#181420'), stile: 'afro', c: '#18b0b0' },
    { nome: 'Gino Macigno', maglia: T('#d8d8e0'), calz: T('#b02838'), pelle: PELLI[1], cap: hx('#302018'), stile: 'pelato', c: '#d8d8e0' },
    { nome: 'Pia Garretto', maglia: T('#f060a0'), calz: T('#402050'), pelle: PELLI[2], cap: hx('#281818'), stile: 'corto', c: '#f060a0' }
  ];
  const GIUDICE = { maglia: T('#f4f4f0'), calz: T('#384058'), pelle: PELLI[0], cap: hx('#f4f4f0'), stile: 'cappello', lungo: true };

  /* ------------------------------------------------ pose. gA/gB gambe davanti/dietro [coscia, ginocchio], bA/bB braccia [spalla, gomito] */
  const P = {
    fermo: t => ({ l: .03, gA: [.1, .06], gB: [-.12, .04], bA: [.12 + .05 * sin(t * 2), .3], bB: [-.1, .3] }),
    scalda: t => ({ l: .05, gA: [.2 + .35 * Math.max(0, sin(t * 7)), .5 * Math.max(0, sin(t * 7)) + .1], gB: [-.1 + .35 * Math.max(0, -sin(t * 7)), .5 * Math.max(0, -sin(t * 7)) + .1], bA: [.5 * sin(t * 7 + PI), 1.5], bB: [.5 * sin(t * 7), 1.5] }),
    corre: (p, k = 1) => { const g = q => [.2 + .74 * k * sin(q), .18 + 1.45 * k * Math.max(0, cos(q + .2))], b = q => [-.95 * k * sin(q) - .1, 1.35 + .3 * sin(q)]; return { l: .1 + .16 * k, gA: g(p), gB: g(p + PI), bA: b(p), bB: b(p + PI), su: 1.6 * k * Math.abs(cos(p)) }; },
    posti: () => ({ l: 1.36, gA: [1.75, 2.3], gB: [.75, 2.2], bA: [.02, .05], bB: [.12, .05], testa: -.3 }),
    pronti: () => ({ l: 1.52, gA: [1.35, 1.45], gB: [.35, .95], bA: [-.08, .05], bB: [.05, .05], testa: -.5 }),
    ostacolo: u => ({ l: .55, gA: [1.65 - .5 * u, .15 + .5 * Math.abs(u - .5)], gB: [-.7 + 1.5 * u, 1.75], bA: [-.7, 1], bB: [1.35 - .6 * u, .5] }),
    inciampo: t => ({ l: .7 + .2 * sin(t * 20), gA: [.9, .9], gB: [-.5, .7], bA: [1.9, .3], bB: [2.4, .4] }),
    tuffo: () => ({ l: 1.05, gA: [.5, .4], gB: [-.75, .5], bA: [-1.6, .3], bB: [-1.2, .3] }),
    stacco: () => ({ l: -.08, gA: [1.5, 1.6], gB: [-.35, .1], bA: [-.7, 1.3], bB: [1.6, 1.2] }),
    sospeso: u => u < .5 ? { l: -.25 + .3 * u, gA: [.5 - .8 * u, .9], gB: [-.4, .9], bA: [2.7, .2], bB: [3.1, .2] } : { l: .1 + 1.1 * (u - .5), gA: [.1 + 2.6 * (u - .5), .5 - .8 * (u - .5)], gB: [-.1 + 2.8 * (u - .5), .6 - .9 * (u - .5)], bA: [2.7 - 2.2 * (u - .5), .1], bB: [3 - 2.4 * (u - .5), .1] },
    raccolto: () => ({ l: .75, gA: [1.55, .12], gB: [1.45, .15], bA: [1.35, .1], bB: [1.2, .1] }),
    seduto: () => ({ l: .25, gA: [1.5, .7], gB: [1.4, .8], bA: [-.6, .1], bB: [-.8, .1] }),
    dorso: (u, arco) => { const r = -(.25 + 1.75 * Math.min(1, u * 1.5)), k = arco ? 1 : .55; return { l: 0, rot: r, gA: [-.5 * k + 1.5 * Math.max(0, u - .62) * 2.6, 1.1 * k], gB: [-.6 * k + 1.5 * Math.max(0, u - .62) * 2.6, 1.2 * k], bA: [-.3, .1], bB: [-.2, .1], pancia: .25 * k }; },
    sdraiato: () => ({ l: 0, rot: -1.5, gA: [.35, .3], gB: [.1, .1], bA: [-1.2, .2], bB: [1.4, .2] }),
    asta: s => ({ l: -.1 - .3 * s, rot: -2.5 * Math.pow(s, 1.7), gA: [.9 + .4 * s, 1.3 * (1 - s)], gB: [-.3 + 1 * s, .5 * (1 - s)], bA: [2.9 - .3 * s, .1], bB: [2.5 - .3 * s, .25] }),
    valico: u => ({ l: .5, rot: -2.5 + 4.2 * Math.min(1, u * 1.15), gA: [.3 + .6 * u, .2], gB: [.15 + .6 * u, .2], bA: [2.4 - 2 * u, .2], bB: [2.7 - 1.6 * u, .2] }),
    portaAsta: p => { const q = P.corre(p); q.l = .1; q.bA = [.5, 1.1]; q.bB = [-.7, 1.2]; return q; },
    portaGiav: p => { const q = P.corre(p); q.bA = [2.5, 1.1]; return q; },
    caricaGiav: k => ({ l: -.12 - .25 * k, gA: [.75, .1], gB: [-.35, .55], bA: [-1.75 - .2 * k, .1], bB: [1.7, .1] }),
    lanciato: u => ({ l: -.1 + .75 * Math.min(1, u * 5), gA: [.55, .35], gB: [-.6 - .3 * Math.min(1, u * 4), .3 + .5 * Math.min(1, u * 4)], bA: [2.4 - 1.7 * Math.min(1, u * 5), .2], bB: [-.6, .5] }),
    pesoGiu: p => ({ l: .55 + .12 * sin(p), gA: [.95 + .1 * sin(p), 1.3 + .1 * sin(p)], gB: [-.35, .5], bA: [.9, 2.5], bB: [1.2, .5] }),
    pesoSu: k => ({ l: .1 - .3 * k, gA: [.5, .3], gB: [-.35, .6], bA: [1.1, 2.4], bB: [1.7 + .4 * k, .2] }),
    arco: k => ({ l: 0, gA: [.28, .02], gB: [-.28, .02], bA: [1.55, .02], bB: [1.5 - 1.1 * k, .1 + 2.1 * k] }),
    esulta: t => ({ l: .04 * sin(t * 9), gA: [.22, .1], gB: [-.24, .1], bA: [2.7 + .3 * sin(t * 12), .2], bB: [-2.7 - .3 * sin(t * 12), -.2], su: Math.abs(sin(t * 6)) * 5 }),
    deluso: () => ({ l: .45, gA: [.12, .1], gB: [-.12, .05], bA: [.35, .1], bB: [.25, .1], testa: .5 }),
    bandiera: su => ({ l: 0, gA: [.12, .02], gB: [-.12, .02], bA: su ? [2.9, .05] : [.4, .1], bB: [-.1, .1] })
  };
  P.gira = (f, k) => ({ l: -.16 * k * cos(f), gA: [.22 + .15 * sin(f), .45], gB: [-.24 + .15 * sin(f), .4], bA: [1.5 * (cos(f) >= 0 ? 1 : -1), 0], bB: [1.4 * (cos(f) >= 0 ? 1 : -1), 0], cortoB: .25 + .75 * Math.abs(cos(f)), schiena: sin(f) > .2 });

  /* ------------------------------------------------ da scheletro a pixel */
  const N = 96, buf = new Uint32Array(N * N), O = 48;
  function capsula(x0, y0, x1, y1, r0, r1, c, d) {
    const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6, R = Math.max(r0, r1) + 1, X0 = Math.max(1, Math.floor(Math.min(x0, x1) - R)), X1 = Math.min(N - 2, Math.ceil(Math.max(x0, x1) + R)), Y0 = Math.max(1, Math.floor(Math.min(y0, y1) - R)), Y1 = Math.min(N - 2, Math.ceil(Math.max(y0, y1) + R));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { let t = ((x - x0) * dx + (y - y0) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - x0 - dx * t, ey = y - y0 - dy * t, r = r0 + (r1 - r0) * t; if (ex * ex + ey * ey <= r * r) buf[y * N + x] = ex * -.6 + ey * .8 > r * .28 ? d : c; }
  }
  const metti = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x > 0 && x < N - 1 && y > 0 && y < N - 1) buf[y * N + x] = c; };
  /* disegna la figura con i piedi in (X, Y); con volo=true (X, Y) e' il punto sotto il bacino, piu' in basso di 21 pixel */
  function disegna(pose, X, Y, L, o = {}) {
    buf.fill(0); const rot = pose.rot || 0, cr = cos(rot), sr = sin(rot), R = (x, y) => [O + x * cr - y * sr, O + x * sr + y * cr], ang = (p, a, l) => [p[0] + sin(a) * l, p[1] + cos(a) * l];
    const l = pose.l || 0, anca = [0, 0], pz = pose.pancia || 0, busto = [sin(l) * 6.5 + pz * 6, -cos(l) * 6.5], collo = [sin(l) * 12.5, -cos(l) * 12.5], th = l * .55 + (pose.testa || 0), capo = [collo[0] + sin(th) * 5, collo[1] - cos(th) * 5], bl = pose.cortoB == null ? 1 : pose.cortoB;
    const gamba = g => { const k = ang(anca, g[0], 9.6), c = ang(k, g[0] - g[1], 9.2), pie = g[0] - g[1] + 1.35; return [k, c, ang(c, pie, 3.4)]; }, braccio = b => { const s = [collo[0] - sin(l) * 1.4, collo[1] + cos(l) * 1.4], g = ang(s, b[0], 6.6 * bl), m = ang(g, b[0] + b[1], 6.4 * bl); return [s, g, m]; };
    const GA = gamba(pose.gA), GB = gamba(pose.gB), BA = braccio(pose.bA), BB = braccio(pose.bB), pe = L.pelle, sc = [hx('#f8f8f8'), hx('#a8a8b8')], ombra = c => [c[1], mix(c[1], NERO, .3)];
    const cap = (a, b, r0, r1, c) => { const p = R(...a), q = R(...b); capsula(p[0], p[1], q[0], q[1], r0, r1, c[0], c[1]); };
    const G = (g, f) => { const s = f ? c => c : ombra; cap(anca, g[0], 2.7, 2.2, s(pe)); cap(g[0], g[1], 2, 1.4, s(L.lungo ? L.calz : pe)); cap(g[1], g[2], 1.5, 1.3, s(sc)); const m = [anca[0] + (g[0][0] - anca[0]) * (L.lungo ? 1 : .55), anca[1] + (g[0][1] - anca[1]) * (L.lungo ? 1 : .55)]; cap(anca, m, 3, 2.6, s(L.calz)); };
    const B = (b, f) => { const s = f ? c => c : ombra; cap(b[0], b[1], 1.8, 1.5, s(pe)); cap(b[1], b[2], 1.5, 1.3, s(pe)); cap(b[0], [b[0][0] + (b[1][0] - b[0][0]) * .35, b[0][1] + (b[1][1] - b[0][1]) * .35], 2, 1.8, s(L.maglia)); };
    B(BB, false); G(GB, false); cap(anca, [anca[0], anca[1] - .5], 3, 3, L.calz); cap([busto[0] * .25, busto[1] * .25], busto, 2.9, 3.3, L.maglia); cap(busto, collo, 3.3, 2.5, L.maglia); cap(collo, capo, 1.5, 1.5, ombra(pe)); G(GA, true);
    { // testa: viso, orecchio, capelli secondo il personaggio
      const c = R(...capo), a = rot + th, f = (u, v) => [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)], s = L.stile, tint = (u0, u1, v0, v1, k) => { for (let v = v0; v <= v1; v += .7) for (let u = u0; u <= u1; u += .7) { const q = f(u, v); metti(q[0], q[1], k); } };
      capsula(c[0], c[1], c[0], c[1], 3.9, 3.9, pe[0], pe[1]); const cd = mix(L.cap, NERO, .3);
      const arco = (r, k, fino) => { for (let v = -r; v <= 2.6; v += .6) for (let u = -r; u <= r; u += .6) { const d = Math.hypot(u, v); if (d <= r && (v < -1.4 || u < fino) && !(u > .2 && v > -1.4)) { const q = f(u, v); metti(q[0], q[1], u + v < -r ? k : v > 0 ? cd : k); } } };
      if (pose.schiena) arco(4.3, L.cap, 9);
      if (s === 'corto') arco(4.4, L.cap, -1.2); if (s === 'afro') { const q = f(-.8, -1.6); capsula(q[0], q[1], q[0], q[1], 5.2, 5.2, L.cap, cd); for (let v = -1; v <= 3; v++) for (let u = 0; u <= 3; u++) if (Math.hypot(u, v) < 3.8) { const w = f(u, v); metti(w[0], w[1], pe[0]); } }
      if (s === 'cresta') { tint(-3.5, 1.5, -6.2, -3.4, L.cap); tint(-4.6, -3.4, -4, 1, L.cap); } if (s === 'pelato') tint(-3.8, -2.6, -1, 1.6, L.cap);
      if (s === 'coda') { arco(4.4, L.cap, -1.4); const m = o.vento == null ? .5 : o.vento, q = f(-3.8, -1.6); capsula(q[0], q[1], q[0] - 4 - m * 3, q[1] + 4 - m * 3.4, 1.7, .9, L.cap, cd); }
      if (s === 'fascia') { arco(4.4, L.cap, -1.4); tint(-4, 3.8, -2.4, -1.4, L.maglia[0]); } if (s === 'cappello') { tint(-4, 3.5, -4.4, -2, L.cap); tint(3, 6, -2.4, -1.8, L.calz[0]); }
      if (!pose.schiena) { const e = f(2.2, -.4); metti(e[0], e[1], NERO); const e2 = f(2.2, .4); metti(e2[0], e2[1], NERO); }
    }
    B(BA, true);
    let base = 0; if (!o.volo) { for (let y = N - 2; y > 0 && !base; y--) for (let x = 1; x < N - 1; x++) if (buf[y * N + x]) { base = y; break; } } else base = O + 21;
    const ox = Math.round(X) - O, oy = Math.round(Y - (pose.su || 0)) - base, alfa = o.alfa || 0;
    for (let y = 0; y < N; y++) { const yy = oy + y; if (yy < 0 || yy >= H) continue; for (let x = 0; x < N; x++) { const xx = ox + x; if (xx < 0 || xx >= W) continue; let c = buf[y * N + x]; if (!c && x && y && x < N - 1 && y < N - 1 && (buf[y * N + x - 1] || buf[y * N + x + 1] || buf[(y - 1) * N + x] || buf[(y + 1) * N + x])) c = NERO; if (c && !(alfa && (xx + yy & 1))) fb[yy * W + xx] = c; } }
    const w = p => { const q = R(...p); return [q[0] + ox, q[1] + oy]; }; return { mano: w(BA[2]), mano2: w(BB[2]), testa: w(capo), anca: w(anca), spalla: w(BA[0]) };
  }
  return { CAST, RIVALI, GIUDICE, P, disegna };
})();
