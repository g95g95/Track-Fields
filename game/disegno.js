/* SCATTO MATTO - disegno delle gare: legge la simulazione e la mette sullo schermo. Non decide mai niente. */
window.Disegno = (() => {
  'use strict';
  const M = Motore, { W, H, rect, dot, line, disc, velo, text, mini, larg, centro, hx, mix } = M, A = Atleti, P = A.P, clamp = Sim.clamp, lerp = Sim.lerp, PI = Math.PI;
  const BLK = hx('#141420'), WHT = hx('#ffffff'), YEL = hx('#ffe030'), GRY = hx('#a0a4b4'), RED = hx('#f04030'), GRN = hx('#50e060'), ORA = hx('#ff9020'), CYA = hx('#60d8ff'), LEGNO = hx('#a87040');
  const oro = j => [YEL, YEL, hx('#ffd020'), hx('#ffb818'), ORA, hx('#f07818'), hx('#e05818')][j], argento = j => j < 3 ? WHT : hx('#c8d4e8'), rosso = j => j < 3 ? hx('#ff8868') : RED;
  const cam = { x: 0, y: 0, chi: null }, CORSIE = [2, 3, 1, 4, 0, 5], YC = k => 124 + k * 12; let marg = 0, parti = [], scritte = [], tifo = .15, look = [], S = null, tRef = 0, colpo = 0, fasi = [];

  function prepara(stadio, atleti) { S = Scena.stadio(stadio); look = atleti; cam.chi = null; parti = []; scritte = []; tifo = .15; fasi = []; }
  const part = (x, y, vx, vy, vita, c, g = 160, s = 1) => { if (parti.length < 500) parti.push({ x, y, vx, vy, vita, c, g, s }); };
  const R = Math.random, spruzza = (x, y, n, c, f = 1) => { for (let i = 0; i < n; i++) part(x + R() * 8 - 4, y, (R() * 90 - 30) * f, -(30 + R() * 90) * f, .5 + R() * .4, c[R() * c.length | 0], 240, 1 + (R() < .4)); };
  const coriandoli = n => { for (let i = 0; i < n; i++) part(cam.x + R() * W, -cam.y - R() * 30, R() * 30 - 15, 20 + R() * 30, 3 + R() * 2, [YEL, RED, CYA, GRN, WHT][R() * 5 | 0], 12, 2); };
  const lato = () => marg ? 112 : 130, scritta = (s, c = oro, z = 3, d = 1.4, y = 66, x = W / 2) => { scritte = scritte.filter(q => Math.abs(q.y - y) > 12); scritte.push({ s, c, z, d, t: 0, y, x }); };

  /* ------------------------------------------------ attrezzi */
  function ombra(x, y, w = 9) { for (let i = -w; i <= w; i++) for (const j of [0, 1]) if (Math.abs(i) < w - j * 2) { const X = Math.round(x + i), Y = Math.round(y + j - 1); if (X >= 0 && X < W && Y >= 0 && Y < H) M.fb[Y * W + X] = mix(M.fb[Y * W + X], BLK, .32); } }
  function ostacolo(V, m, k, giu) {
    const y0 = YC(k) - 8, y1 = YC(k) + 3, a = Math.round(V.x(m, y0)), b = Math.round(V.x(m, y1)), h = 16;
    if (giu) { for (let i = 0; i <= 11; i++) rect(lerp(a, b, i / 11) + 7 + h - 5, y0 + i, 4, 1, i % 6 < 3 ? RED : WHT); line(a + 4, y0, a + h, y0, GRY); line(b + 4, y1, b + h, y1, GRY); return; }
    line(a, y0, a, y0 - h, GRY); line(a - 4, y0, a, y0, GRY); for (let i = 0; i <= 11; i++) { const x = Math.round(lerp(a, b, i / 11)); rect(x, y0 + i - h, 1, 4, i % 6 < 3 ? WHT : RED); rect(x, y0 + i - h - 1, 1, 1, BLK); } line(b, y1, b, y1 - h + 3, WHT); line(b - 5, y1, b, y1, WHT);
  }
  function goniometro(x, y, ang, max = 90) {                              // ago dell'angolo accanto all'atleta
    const r = 25; for (let g = 0; g <= 90; g += 2) { const a = g * PI / 180, c = g < 20 || g > 68 ? RED : g < 32 || g > 54 ? YEL : GRN; for (const q of [r, r + 1, r + 2]) dot(x + Math.cos(a) * q, y - Math.sin(a) * q, c); }
    line(x, y, x + Math.cos(ang) * (r - 2), y - Math.sin(ang) * (r - 2), BLK, 3); line(x, y, x + Math.cos(ang) * (r - 2), y - Math.sin(ang) * (r - 2), WHT); const s = Math.round(ang * 180 / PI) + '°'; text(s, x + r + 6, y - 14, WHT, BLK);
  }
  const nomeCorto = a => M.netto(a.human ? a.name : a.name.split(' ').pop()).slice(0, 10), col = a => hx(look[a.i].c);
  function freccetta(a, x, y, t, conNome) { const b = (t * 4 | 0) % 2, c = col(a); for (let j = 0; j < 4; j++) rect(x - 3 + j, y - 6 + j + b, 7 - j * 2, 1, c); const s = nomeCorto(a); if (conNome) { const w = s.length * 4; velo(x - w / 2 - 1, y - 14 + b, w + 1, 7, BLK, .6); mini(s, x - w / 2, y - 13 + b, WHT); } }
  function bandierina(V, m, c, s, y = 170, giu = 0) { const x = Math.round(V.x(m, y)), Y = y + V.camY; if (x < -30 || x > W + 30) return; line(x, Y, x, Y - 16, WHT); rect(x + 1, Y - 16, 9, 6, c); if (s) { const q = giu < 0 ? -26 : 2 + giu; velo(x - s.length * 2 - 1, Y + q, s.length * 4 + 1, 7, BLK, .6); mini(s, x - s.length * 2, Y + q + 1, giu < 0 ? YEL : c); } }

  /* ------------------------------------------------ cornice: tabellone in alto, pannello in basso */
  function tabellone(sx, cx, dx, dx2) { rect(0, 0, W, 17, BLK); rect(0, 17, W, 1, hx('#e8b020')); text(sx, 5 + marg, 5, WHT); if (cx) { const w = larg(cx) + 12; rect(W / 2 - w / 2, 2, w, 13, hx('#2c2c10')); text(cx, W / 2 - larg(cx) / 2, 5, YEL); } if (dx) mini(dx, W - 5 - marg - dx.length * 4, 3, GRY); if (dx2) mini(dx2, W - 5 - marg - dx2.length * 4, 10, YEL); }
  function barraVel(x, y, w, v, h = 5) { rect(x - 1, y - 1, w + 2, h + 2, BLK); const n = Math.round(w * clamp(v / 12.6, 0, 1)); for (let i = 0; i < n; i++) { const u = i / w; rect(x + i, y, 1, h, i % 4 === 3 ? BLK : u < .55 ? GRN : u < .8 ? YEL : RED); } }
  function pannelli(g, persone, demo) {
    const n = persone.length; if (!n || demo) return; const w = n === 1 ? 128 : Math.min(94, (W - 8) / n | 0), x0 = (W - w * n) / 2;
    persone.forEach((a, k) => { const x = Math.round(x0 + k * w) + 1, y = 192, c = col(a); rect(x, y, w - 2, 22, mix(c, BLK, .62)); rect(x, y, w - 2, 1, c); rect(x, y, 3, 22, c); mini(nomeCorto(a), x + 7, y + 4, WHT); const s = a.tempo != null ? a.pos + '°' : Math.round(a.v * 3.6) + 'KMH'; if (a.tempo != null) text(s, x + w - 5 - larg(s), y + 3, YEL); else mini(s, x + w - 5 - s.length * 4, y + 4, GRY); barraVel(x + 7, y + 13, w - 16, a.v); });
  }
  function riquadro(g, a, demo) {                                         // concorsi: chi e' in pedana, tentativi, misura da battere
    if (demo) return; const c = col(a), w = 172, x = (W - w) / 2, y = 190, E = g.ev_; rect(x, y, w, 24, mix(c, BLK, .62)); rect(x, y, w, 1, c); rect(x, y, 3, 24, c); mini(nomeCorto(a), x + 7, y + 4, WHT);
    const p = E.asta ? 'ERRORI ' + a.errori + '/3' : E.tentativi > 1 ? 'PROVA ' + Math.min(E.tentativi, g.tentativo) + '/' + E.tentativi : 'PUNTI ' + (a.punti || 0); mini(p, x + w - 5 - p.length * 4, y + 4, YEL);
    if (E.punti) { const B = g.atleti.filter(q => q !== a && q.mark != null).sort((p, q) => q.mark - p.mark)[0], s = B ? 'DA BATTERE ' + B.mark + ' ' + nomeCorto(B) : ''; mini(s, x + 7, y + 14, GRY); } else barraVel(x + 7, y + 13, w - 16, a.v, 6);
  }
  function graduatoria(g) {
    const L = g.classifica(), x = W - 122 - (marg ? 36 : 0), y = 24; velo(x, y, 118, L.length * 9 + 5, BLK, .72); L.forEach((a, k) => { const Y = y + 4 + k * 9; rect(x + 3, Y, 3, 5, col(a)); mini((k + 1) + '', x + 9, Y, GRY); mini(nomeCorto(a), x + 17, Y, a.human ? YEL : WHT); const s = a.mark == null ? '-' : g.ev_.punti ? '' + a.mark : a.mark.toFixed(2); mini(s, x + 114 - s.length * 4, Y, a.human ? YEL : WHT); });
  }
  const segui = (tx, ty, f, dt) => { const k = 1 - Math.exp(-f * dt); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; };

  /* ================================================ corse */
  function posaCorsa(a, g, t) {
    const f = a.strada / 4.5 * PI * 2; if (a.fase === 'posti') return P.posti(); if (a.fase === 'pronti') return P.pronti(); if (g.count > 0) return P.posti();
    if (a.tuffo > .3 && a.tempo == null || a.tuffo > .55) return P.tuffo(); if (a.salto > 0) return P.ostacolo(1 - a.salto / Sim.SALTO_OST); if (a.inciampo > 0) return P.inciampo(t);
    if (a.v < .9) return a.tempo != null ? (a.pos === 1 ? P.esulta(t) : a.pos > 4 ? P.deluso() : P.fermo(t)) : a.blocco > 0 ? P.pronti() : P.fermo(t); return P.corre(f, clamp(.35 + a.v / 13, 0, 1));
  }
  const variante = (a, k) => { const L = look[a.i]; if (!k) return L; const q = [...A.CAST, ...A.RIVALI][(a.i * 2 + k * 3 + 1) % 9]; return Object.assign({}, L, { pelle: q.pelle, cap: q.cap, stile: q.stile }); };
  function corsa(g, t, dt, o) {
    const pres = g.atleti.filter(a => !a.assente), U = pres.filter(a => a.human && !a.replay), T = U.length ? U : [pres.slice().sort((a, b) => b.x - a.x)[0]], xs = T.map(a => a.x), c = Math.max(...xs) * .5 + Math.min(...xs) * .5, tx = Math.min(c * 16 - (g.count > 0 ? 110 : 165), g.dist * 16 - 190);
    if (cam.chi !== g) { cam.chi = g; cam.x = tx; cam.y = 0; } segui(tx, 0, 7, dt); const V = Scena.vista(Math.round(cam.x), 0);
    Scena.sfondo(S, V.camX, 0, tifo, t); Scena.prato(S, V, Scena.OR, H); Scena.fascia(S, V, 117, 190, -14, g.dist + 40, S.c.pista[0]);
    for (let m = -10; m < g.dist + 40; m += 10) Scena.fascia(S, V, 117, 190, m, m + 5, S.c.pista[1]);
    if (g.id === 'staffetta') for (let k = 1; k < 4; k++) { const m = k * 50; Scena.fascia(S, V, 117, 190, m - 10, m + 6, mix(S.c.pista[0], GRN, .35)); Scena.fascia(S, V, 117, 190, m - 3, m + 3, mix(S.c.pista[0], GRN, .7)); Scena.trasversale(S, V, m, 117, 190, WHT, 2); }
    for (let k = 0; k <= 6; k++) { const y = 117 + k * 12; for (let q = Math.max(0, V.x(-14, y)) | 0; q < Math.min(W, V.x(g.dist + 40, y)); q++) M.fb[y * W + q] = S.c.linea; }
    Scena.trasversale(S, V, 0, 117, 190, S.c.linea, 2); for (let y = 117; y < 189; y++) for (let i = 0; i < 6; i++) dot(V.x(g.dist, y) + i, y, (y >> 1) + (i >> 1) & 1 ? WHT : BLK);
    for (let m = 10; m <= g.dist; m += 10) { const x = V.x(m, 114) | 0; mini('' + m, x - 4, 110, S.c.linea); rect(x, 116, 1, 2, S.c.linea); }
    { const x = V.x(g.dist, 112) | 0; if (x > -40 && x < W + 60) { rect(x + 2, 74, 3, 40, GRY); rect(x - 28, 66, 62, 11, BLK); rect(x - 27, 67, 60, 9, RED); mini('TRAGUARDO', x - 15, 69, WHT); } }
    const L = pres.slice().sort((a, b) => CORSIE[a.i] - CORSIE[b.i]);
    for (const a of L) {
      const k = CORSIE[a.i], y = YC(k); if (g.id === 'ostacoli') Sim.OST.forEach((m, j) => { const x = V.x(m, y); if (x > -30 && x < W + 30) ostacolo(V, m, k, a.caduti.includes(j)); });
      if (g.id === 'staffetta') for (let j = 1; j < 4; j++) { const d = a.x - j * 50, pre = a.frazione < j, xx = V.x(j * 50 + (pre ? .4 : -1.5), y); if (xx > -20 && xx < W + 20) { if (pre) A.disegna(d > -10 ? Object.assign(P.corre(0, .5), { bA: [-1.3, .1] }) : P.scalda(t + k), xx, y, variante(a, j)); else A.disegna(P.fermo(t), xx - 6, y, variante(a, j - 1), { alfa: 1 }); } }
      const x = V.x(a.x, y); if (x < -40 || x > W + 40) { if (a.human) { const s = x < 0 ? 3 : W - 9; rect(s, y - 14, 6, 6, col(a)); mini(Math.round(Math.abs(x < 0 ? x : x - W) / 16) + 'M', x < 0 ? 12 : W - 24, y - 13, WHT); } continue; }
      ombra(x, y); const w = A.disegna(posaCorsa(a, g, t), x, y - a.y * 21, variante(a, a.frazione), { volo: a.salto > 0, vento: clamp(a.v / 10, 0, 1) }); if (g.id === 'staffetta' && a.tempo == null) line(w.mano[0], w.mano[1], w.mano[0] + 6, w.mano[1] - 2, YEL, 2);
      if (a.human && !o.demo && (U.length > 1 || g.count > 0 || a.replay)) freccetta(a, w.testa[0], w.testa[1] - 7, t, g.count > 0);
      if (a.v > 7 && a.salto <= 0 && a.tempo == null && R() < .25) part(x + cam.x - 8, y - 1, -20, -12, .3, S.c.pista[1], 40);
    }
    finale(g, t, dt); const p = T[0];
    tabellone(g.ev_.nome, g.count > 0 ? 'PRONTI' : (p.tempo != null && T.length === 1 ? p.tempo : g.t).toFixed(2), o.demo ? 'DIMOSTRAZIONE' : 'RECORD ' + o.rec, o.demo ? '' : o.recN); pannelli(g, U, o.demo);
    if (g.count > 0 && !o.demo) centro(g.count > g.pronti ? 'Ai vostri posti' : 'Pronti...', 44, g.count > g.pronti ? argento : oro, 2);
    if (g.id === 'staffetta' && !o.demo) for (const a of U) if (a.tempo == null && a.frazione < 3) { const d = (a.frazione + 1) * 50 - a.x; if (d < 16 && d > -6 && U.length === 1) centro(d < 3 ? 'Ora!' : 'Passa il testimone', 40, d < 3 ? oro : argento, d < 3 ? 3 : 1); }
  }

  /* ================================================ concorsi in pedana */
  const giudice = (V, m, y, su, t) => { const w = A.disegna(P.bandiera(su != null), V.x(m, y), y + V.camY, A.GIUDICE); if (su != null) { line(w.mano[0], w.mano[1], w.mano[0], w.mano[1] - 10, LEGNO); rect(w.mano[0] + 1, w.mano[1] - 10, 9, 6, su ? WHT : RED); } };
  function pedana(g, t, dt, o) {
    const a = g.att, id = g.id, E = g.ev_, L = look[a.i], og = a.ogg, lancio = !!E.ideale || id === 'martello', VY = lancio ? 16 : 23, nuovo = cam.chi !== a || fasi[0] !== g.tentativo + '/' + g.giro; let tx, ty = 0;
    if (og) { tx = og.x * 16 - (a.fase === 'misurato' ? 200 : 170); ty = Math.max(0, og.y * 16 - 100); } else tx = a.x * 16 - (lancio && id !== 'giavellotto' ? 150 : 140);
    if (id === 'lungo' || id === 'triplo') tx = Math.min(tx, E.linea * 16 - 90 + (id === 'triplo' ? Math.max(0, (a.x - E.linea) * 11) : 0)); if (id === 'alto' || id === 'asta') { tx = Math.min(tx, E.linea * 16 - 205); if (id === 'asta') ty = clamp(a.y * VY - 62, 0, 70); }
    if (nuovo) { cam.chi = a; fasi[0] = g.tentativo + '/' + g.giro; cam.x = tx; cam.y = 0; } segui(tx, ty, og ? 12 : 9, dt); const V = Scena.vista(Math.round(cam.x), Math.round(cam.y)), cy = V.camY;
    Scena.sfondo(S, V.camX, cy, tifo, t); Scena.prato(S, V, Scena.OR, H); const Y = 154, y = Y + cy, c = S.c, bianco = c.linea;
    const migliori = g.atleti.filter(q => q.mark != null && q !== a).sort((p, q) => q.mark - p.mark)[0], esito = g.chiuso ? a.ultimo != null : null;
    if (id === 'lungo' || id === 'triplo' || id === 'alto' || id === 'asta' || id === 'giavellotto') { Scena.fascia(S, V, 143, 163, -8, id === 'alto' ? E.linea + 2 : E.linea + (id === 'giavellotto' ? .3 : 1.2), c.pista[0]); for (let m = -5; m < E.linea; m += 10) Scena.fascia(S, V, 143, 163, m, Math.min(E.linea, m + 5), c.pista[1]); for (const q of [143, 162]) Scena.fascia(S, V, q, q + 1, -8, E.linea + .3, bianco); for (let m = 10; m < E.linea; m += 10) mini('' + (E.linea - m), V.x(m, 166) - 4, 166 + cy, bianco); }
    if (id === 'lungo' || id === 'triplo') {
      const s0 = E.linea + (id === 'lungo' ? 1.5 : 8), s1 = E.linea + (id === 'lungo' ? 11.5 : 20.5); if (id === 'triplo') { Scena.fascia(S, V, 143, 163, E.linea, s0, c.pista[0]); } Scena.fascia(S, V, 137, 169, s0 - .2, s1 + .2, bianco); Scena.fascia(S, V, 138, 168, s0, s1, c.sabbia[0]); Scena.grana(S, V, 139, 168, s0, s1, c.sabbia[1]); Scena.fascia(S, V, 143, 163, E.linea - .35, E.linea, bianco); Scena.fascia(S, V, 143, 163, E.linea, E.linea + .14, RED);
      for (let m = Math.ceil(s0 - E.linea); m <= s1 - E.linea; m++) { const x = V.x(E.linea + m, 137) | 0; rect(x, 134 + cy, 1, 3, bianco); mini('' + m, x - (m > 9 ? 3 : 1), 128 + cy, bianco); }
      if (!o.demo) bandierina(V, E.linea + o.recV, YEL, 'REC', 174, -1); if (migliori) bandierina(V, E.linea + migliori.mark, col(migliori), migliori.mark.toFixed(2), 174); if (a.mark != null) bandierina(V, E.linea + a.mark, col(a), a.mark.toFixed(2), 174, 8); giudice(V, E.linea - 1.2, 138, esito, t);
    }
    if (lancio) {
      const l = E.linea; for (let m = 10; m <= 120; m += id === 'peso' ? 2 : 10) { if (id === 'peso' && m > 30) break; const x0 = V.x(l + m, 130); if (x0 < -40 || x0 > W + 60) continue; for (let q = 118; q < 190; q++) { const u = (q - 154) / 36; dot(V.x(l + m, q) - u * u * 14, q + cy, bianco); } text('' + m, V.x(l + m, 122) - 4, 111 + cy, bianco); }
      if (id !== 'giavellotto') { for (let j = -9; j <= 9; j++) { const w = Math.sqrt(81 - j * j) * 2.1; rect(V.x(1.05, 154) - w - (j * .3), y + j, w * 2, 1, j > 6 ? hx('#888890') : hx('#c0bcb8')); } if (id === 'peso') for (let q = 146; q < 164; q++) rect(V.x(l, q), q + cy - 2, 4, 3, WHT); for (const s of [-1, 1]) for (let m = 0; m < 95; m += .12) { const q = 154 + s * (7 + m * 3.2); if (q > 118 && q < 190) dot(V.x(l + m, q), q + cy, bianco); } }
      if (!o.demo) bandierina(V, l + o.recV, YEL, 'REC', 164, -1); if (migliori) bandierina(V, l + migliori.mark, col(migliori), migliori.mark.toFixed(2), 164); if (a.mark != null) bandierina(V, l + a.mark, col(a), a.mark.toFixed(2), 164, 8);
      if (id === 'martello') { const x = V.x(1.05, 154); for (const [q, w] of [[-52, 130], [-30, 124], [-4, 122], [24, 124]]) line(x + q, w + cy, x + q, w + cy - 62, GRY, 2); for (let i = -52; i < 24; i += 3) for (let j = 0; j < 60; j += 3) dot(x + i + (j % 2), 126 + cy - j, mix(GRY, BLK, .3)); if (a.rete && t % .2 < .1) rect(x - 20, 80 + cy, 4, 4, WHT); }
      giudice(V, id === 'giavellotto' ? l - 2 : -2.6, 140, esito, t);
    }
    let x = V.x(a.x, Y), pose, op = { vento: clamp(a.v / 10, 0, 1) }, yy = y - a.y * VY, attrezzo = null; const f = a.strada / 4.5 * PI * 2, k = clamp(.35 + a.v / 13, 0, 1), corre = a.v > .6;
    const festa = () => a.ultimo != null && (E.asta || a.migliora) ? P.esulta(t) : a.ultimo == null ? P.deluso() : P.fermo(t);

    if (id === 'lungo' || id === 'triplo') {
      if (a.fase === 'pronto') pose = P.scalda(t); else if (a.fase === 'rincorsa' || a.fase === 'carica') pose = P.corre(f, k); else if (a.fase === 'contatto') pose = P.stacco();
      else if (a.fase === 'volo') { op.volo = true; const u = clamp(.5 - a.vy / 9, 0, 1); pose = id === 'triplo' && a.balzo < 3 ? (u < .5 ? P.stacco() : P.corre(a.balzo === 1 ? 5 : 1.7, 1)) : a.chiusura === 2 || u > .82 ? P.raccolto() : P.sospeso(u); }
      else if (a.fase === 'atterra') pose = g.pausa > (E.attesa || 2.2) - .7 ? P.seduto() : festa(); else pose = corre ? P.corre(f, .5) : festa();
    } else if (id === 'alto' || id === 'asta') {
      const B = E.linea + (id === 'asta' ? .68 : 0), h = g.quota * VY, y0 = 136 + cy, y1 = 172 + cy, bx0 = V.x(B, 136), bx1 = V.x(B, 172), giuB = a.passata && !a.ok || a.fase === 'fermo' && id === 'alto', d = giuB ? clamp((fasi[2] = (fasi[2] || 0) + dt) * 3, 0, 1) : (fasi[2] = 0), bar = (q0, q1) => { for (let i = q0; i <= q1; i++) { const u = i / 36, X = lerp(bx0, bx1, u) + d * 14, Yb = 136 + i + cy - h * (1 - d * d) - (d ? 12 * d : 0); rect(X, Yb, 2, 2, i % 9 < 4 ? RED : WHT); } };
      const mx = V.x(B + .35, 154), mw = id === 'asta' ? 74 : 60, mh = id === 'asta' ? 15 : 12; if (id === 'asta') { Scena.fascia(S, V, 150, 157, E.linea - .9, E.linea, BLK); }
      const sost = (bx, by) => { rect(bx - 1, by - h - 12, 3, h + 12, WHT); rect(bx + 1, by - h - 12, 1, h + 12, GRY); rect(bx - 6, by - 1, 13, 2, GRY); }; sost(bx0, y0);
      for (let q = 0; q < 34; q++) { const X = V.x(B + .35, 138 + q); rect(X, 138 + q + cy - mh, mw, 1, q < 2 ? WHT : mix(hx(L.c), hx('#3858c8'), .85)); } rect(mx - 7.5, 171 + cy - mh + 1, mw, mh, hx('#243c98')); rect(mx - 7.5, 171 + cy - mh + 5, mw, 2, hx('#e8e8f8'));
      bar(0, 18); fasi[3] = () => { bar(19, 36); sost(bx1, y1); };
      if (a.fase === 'pronto') pose = id === 'asta' ? P.portaAsta(PI / 2) : P.scalda(t); else if (a.fase === 'rincorsa') pose = id === 'asta' ? P.portaAsta(f) : P.corre(f, k);
      else if (a.fase === 'volo' && id === 'alto') { op.volo = true; const u = clamp((a.x - a.xs) / 3.1, 0, 1); pose = P.dorso(u, a.arco === 2); yy -= 7 * Math.sin(u * PI); }
      else if (a.fase === 'asta') { op.volo = true; pose = P.asta(clamp(a.piega, 0, 1)); } else if (a.fase === 'volo') { op.volo = true; const u = clamp((a.x - E.linea + .15) / 1.5, 0, 1); pose = P.valico(u); yy -= 5; } else if (a.fase === 'cade') { op.volo = true; pose = P.inciampo(t); }
      else if (a.fase === 'atterra') { pose = a.y > .3 ? (g.pausa > 1.4 ? P.sdraiato() : a.ok ? P.esulta(t) : P.deluso()) : P.deluso(); if (a.y > .3) yy = y - mh + 2; } else pose = corre ? P.corre(f, .4) : P.deluso();
      if (id === 'asta') attrezzo = w => { const px = V.x(E.linea - .1, 154), py = y; if (a.fase === 'pronto' || a.fase === 'rincorsa') { const q = clamp((E.linea - a.x) / 9, 0, 1), an = .12 + q * .55; line(w.mano2[0] - Math.cos(an) * 16, w.mano2[1] + Math.sin(an) * 16, w.mano2[0] + Math.cos(an) * 66, w.mano2[1] - Math.sin(an) * 66, YEL, 2); } else if (a.fase === 'asta') { const b = Math.sin(clamp(a.piega, 0, 1) * PI) * 26; let X = px, Yq = py; for (let i = 1; i <= 24; i++) { const u = i / 24, nx = lerp(px, w.mano[0], u) + Math.sin(u * PI) * b * .8, ny = lerp(py, w.mano[1], u) + Math.sin(u * PI) * b * .35; line(X, Yq, nx, ny, YEL, 2); X = nx; Yq = ny; } } else if (a.fase === 'volo' || a.fase === 'cade') { const q = clamp((a.t - (fasi[4] = fasi[4] || a.t)) * 1.4, 0, 1), an = PI / 2 + q * 1.3; line(px, py, px + Math.cos(an) * 84, py - Math.sin(an) * 84, YEL, 2); } if (a.fase === 'asta' || a.fase === 'pronto') fasi[4] = 0; };
      giudice(V, B - 4.6, 138, esito, t);
    } else {                                                              // lanci
      const u = a.tLancio != null && og ? a.t - a.tLancio : 0;
      if (id === 'giavellotto') { pose = a.fase === 'pronto' ? P.portaGiav(PI / 2) : a.fase === 'rincorsa' ? P.portaGiav(f) : a.fase === 'carica' ? P.caricaGiav(clamp(a.ang, 0, 1)) : og ? (a.fase === 'misurato' ? festa() : P.lanciato(u * 2)) : corre ? P.corre(f, .5) : P.deluso(); if (!og) attrezzo = w => { const an = a.fase === 'carica' ? a.ang : .12; line(w.mano[0] - Math.cos(an) * 20, w.mano[1] + Math.sin(an) * 20, w.mano[0] + Math.cos(an) * 20, w.mano[1] - Math.sin(an) * 20, WHT); }; }
      else if (id === 'peso') { pose = a.fase === 'pronto' ? P.pesoGiu(t * 2) : a.fase === 'rincorsa' ? P.pesoGiu(f * 1.6) : a.fase === 'carica' ? P.pesoSu(.6) : og ? (a.fase === 'misurato' ? festa() : P.lanciato(u * 2)) : P.deluso(); if (!og && a.fase !== 'fermo') attrezzo = w => { disc(w.testa[0] + 5, w.testa[1] + 5, 3.4, BLK); disc(w.testa[0] + 5, w.testa[1] + 5, 2.4, hx('#707888')); }; }
      else {
        pose = a.fase === 'pronto' ? P.gira(PI * .75, .3) : a.fase === 'gira' ? P.gira(a.giro, 1) : og ? (a.fase === 'misurato' ? festa() : P.lanciato(u * 2)) : P.deluso();
        if (a.fase === 'gira' || a.fase === 'pronto') { const q = a.fase === 'gira' ? a.giro : PI * .75, bx = x + Math.cos(q) * 34, by = y - 24 - Math.sin(q) * 11, da = () => { line(x + Math.cos(q) * 10, y - 26, bx, by, WHT); disc(bx, by, 3.6, BLK); disc(bx, by, 2.6, hx('#8890a0')); }; if (Math.sin(q) > 0) da(); else attrezzo = da; }
      }
    }
    ombra(x, y - (a.fase === 'atterra' && (id === 'alto' || id === 'asta') && a.y > .3 ? 12 : 0)); const w = A.disegna(pose, x, yy, L, op); attrezzo && attrezzo(w); if (id === 'alto' || id === 'asta') fasi[3]();
    if (og) {                                                             // oggetto in volo
      const X = V.x(og.x, 154), Yo = 154 + cy - og.y * 16; ombra(X, y, id === 'giavellotto' ? 8 : 4); if (id === 'giavellotto') { const an = a.fase === 'misurato' ? -.7 : Math.atan2(og.vy, og.vx), dx = Math.cos(an) * 19, dy = -Math.sin(an) * 19; const e = a.fase === 'misurato' ? 1 : 0; line(X - dx * (1 + e), Yo - dy * (1 + e), X + dx * (1 - e), Yo + dy * (1 - e), BLK, 3); line(X - dx * (1 + e), Yo - dy * (1 + e), X + dx * (1 - e), Yo + dy * (1 - e), WHT); }
      else { if (id === 'martello' && a.fase !== 'misurato') line(X - og.vx * .5, Yo + og.vy * .5, X, Yo, WHT); disc(X, Yo - 2, 4, BLK); disc(X, Yo - 2, 3, hx('#98a0b0')); } if (a.fase === 'lanciato') { const s = Math.max(0, og.x - E.linea).toFixed(1) + ' M'; text(s, X - larg(s) / 2, Math.max(22, Yo - 24), WHT, BLK); }
    }
    if (a.fase === 'carica') goniometro(clamp(w.testa[0] + 14, 10, W - 70), w.testa[1] + 2, a.ang);
    if (id === 'triplo' && a.fase === 'volo' && a.balzo < 3 && a.vy < 0) { const u = clamp(a.y / 1.1, 0, 1); for (let g2 = 0; g2 < 360; g2 += 8) { const an = g2 * PI / 180, r = 6 + u * 20; dot(x + Math.cos(an) * r * 1.3, y + Math.sin(an) * r * .4, u < .2 ? GRN : WHT); } }
    if (id === 'asta' && a.fase === 'rincorsa') { const d = E.linea - a.x; if (d < 6) centro(d < 2.2 ? 'Punta!' : 'Pronto...', 40, d < 2.2 ? oro : argento, 2); } if (id === 'asta' && a.fase === 'asta') { const X = 232, h = 60; rect(X - 1, 60, 8, h + 2, BLK); for (let i = 0; i < h; i++) { const u = i / h / .94; rect(X, 120 - i, 6, 1, Math.abs(u - .86) < .07 ? GRN : u < .45 ? RED : YEL); } rect(X - 4, 120 - clamp(a.piega * .94, 0, 1) * h, 14, 2, WHT); }
    if (id === 'martello' && (a.fase === 'gira' || a.fase === 'fermo')) { const X = W / 2 + 72, Yq = 92, r = 25; disc(X, Yq, r + 2, BLK); disc(X, Yq, r, hx('#28406c')); for (let q = -E.settore; q <= E.settore; q += .03) line(X, Yq, X + Math.cos(q) * r, Yq - Math.sin(q) * r, Math.abs(q) < .2 ? GRN : hx('#308848')); const q = a.fase === 'gira' ? a.giro : a.err; line(X, Yq, X + Math.cos(q) * r, Yq - Math.sin(q) * r, WHT, 2); disc(X + Math.cos(q) * r, Yq - Math.sin(q) * r, 3, YEL); }
    finale(g, t, dt);
    const c2 = E.asta ? 'QUOTA ' + g.quota.toFixed(2) : id === 'giavellotto' ? 'VENTO ' + (g.vento > 0 ? '+' : '') + g.vento.toFixed(1) : ''; tabellone(E.nome, c2, o.demo ? 'DIMOSTRAZIONE' : 'RECORD ' + o.rec, o.demo ? '' : o.recN); riquadro(g, a, o.demo); if (g.chiuso && !o.demo) graduatoria(g);
    if (!o.demo && a.fase === 'pronto' && t % 1 < .7) { if (o.piu) centro('Tocca a ' + nomeCorto(a), 30, () => col(a), 2); centro(id === 'peso' || id === 'martello' ? 'Martella per caricare' : 'Martella per partire', 52, argento, 1); }
    if (!o.demo && !g.chiuso && a.t > 28) centro('Ancora ' + Math.ceil(40 - a.t) + ' secondi', 40, rosso, 1);
  }

  /* ================================================ tiro con l'arco */
  const ANELLI = ['#f8f8f0', '#f8f8f0', '#303038', '#303038', '#3c90e8', '#3c90e8', '#e83c38', '#e83c38', '#f8d830', '#f8d830'].map(hx);
  function arco(g, t, dt, o) {
    const a = g.att, X = 192, Y = 92, r = 54; cam.x = 300; cam.y = 0; const V = Scena.vista(300, 0); Scena.sfondo(S, 300, 0, tifo, t); Scena.prato(S, V, Scena.OR, H); for (let j = 0; j < 80; j++) rect(X - 60 - j * .9, 136 + j, 120 + j * 1.8, 1, mix(S.c.prato[0], WHT, (j >> 3) & 1 ? .1 : .04));
    line(X - 30, 90, X - 44, 160, LEGNO, 4); line(X + 30, 90, X + 44, 160, LEGNO, 4); line(X, 100, X, 152, LEGNO, 4); disc(X, Y, r + 4, BLK); disc(X, Y, r + 3, hx('#d8b070')); ANELLI.forEach((c, i) => { disc(X, Y, r * (10 - i) / 10, i === 2 || i === 3 ? hx('#101018') : c); disc(X, Y, r * (10 - i) / 10 - .8, c); }); 
    a.frecce.forEach(([x, y, p], i) => { const ax = X + x * r, ay = Y - y * r; line(ax, ay, ax - 4, ay + 5, BLK, 2); line(ax - 3, ay + 4, ax - 5, ay + 6, hx(look[a.i].c), 2); });
    if (a.fase === 'mira' || a.fase === 'tende') { const x = X + clamp(a.sx, -1.5, 1.5) * r, y = Y - clamp(a.sy, -1.3, 1.3) * r; if (a.fase === 'mira') for (let j = Y - r - 8; j < Y + r + 8; j += 3) rect(x, j, 1, 2, WHT); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { line(x + dx * 4, y + dy * 4, x + dx * 11, y + dy * 11, BLK, 3); line(x + dx * 4, y + dy * 4, x + dx * 11, y + dy * 11, a.fase === 'tende' ? YEL : WHT); } dot(x, y, RED); }
    if (a.fase === 'vola') { const u = clamp(a.tv / .55, 0, 1), x = lerp(100, X + a.hx * r, u), y = lerp(168, Y - a.hy * r, u) - Math.sin(u * PI) * 16; line(x, y, x - 14 * (1 - u) - 3, y + 7 * (1 - u) + 3, WHT, u < .5 ? 2 : 1); }
    const k = a.fase === 'tende' ? clamp(a.tt * 2, 0, 1) : 0, w = A.disegna(a.fase === 'fermo' ? (a.punti > 48 ? P.esulta(t) : P.fermo(t)) : P.arco(k), 84, 190, look[a.i]); if (a.fase !== 'fermo') { const bx = w.mano[0], by = w.mano[1]; let px = bx - 6, py = by - 20; for (let i = 1; i <= 16; i++) { const u = i / 16 * PI, nx = bx - 6 + Math.sin(u) * 8, ny = by - 20 + i * 2.5; line(px, py, nx, ny, LEGNO, 2); px = nx; py = ny; } line(bx - 6, by - 20, w.mano2[0], w.mano2[1], WHT); line(w.mano2[0], w.mano2[1], bx - 6, by + 20, WHT); if (a.fase !== 'segna' && a.fase !== 'vola') line(w.mano2[0], w.mano2[1], bx + 6, by, YEL); }
    { const x = 268, y = 44, v = g.vento; velo(x - 4, y - 8, 74, 26, BLK, .6); mini('VENTO ' + (v > 0 ? '+' : '') + v.toFixed(1), x + 8, y - 4, WHT); const n = Math.round(Math.abs(v) * 14), s = Math.sign(v) || 1; rect(x + 33 - (s < 0 ? n : 0), y + 8, n, 3, CYA); for (let j = -3; j <= 3; j++) rect(x + 33 + s * n + (s > 0 ? 0 : -(4 - Math.abs(j))), y + 9 + j, 4 - Math.abs(j), 1, CYA); rect(x + 33, y + 5, 1, 9, WHT); }
    { velo(264, 68, 74, 12 + 6 * 9, BLK, .6); mini('FRECCE', 268, 72, GRY); for (let i = 0; i < 6; i++) { const q = a.frecce[i]; mini(i + 1 + '', 268, 82 + i * 8, GRY); mini(q ? '' + q[2] : '-', 280, 82 + i * 8, q ? (q[2] >= 9 ? YEL : WHT) : GRY); if (q) rect(292, 83 + i * 8, q[2] * 4, 3, q[2] >= 9 ? YEL : q[2] >= 7 ? RED : CYA); } }
    finale(g, t, dt); tabellone(g.ev_.nome, 'PUNTI ' + a.punti, o.demo ? 'DIMOSTRAZIONE' : 'RECORD ' + o.rec, o.demo ? '' : o.recN); riquadro(g, a, o.demo); if (!o.demo && o.piu && !a.frecce.length && a.fase === 'mira' && t % 1 < .7) centro('Tocca a ' + nomeCorto(a), 24, () => col(a), 1);
    if (!o.demo && a.frecce.length < 2 && a.fase === 'mira') centro('Tieni premuto: blocca la mira e tendi', 160, argento, 1); if (!o.demo && a.frecce.length < 2 && a.fase === 'tende') centro('Lascia al centro!', 160, oro, 1);
  }
  /* ================================================ tiro al piattello */
  const PX = x => 192 + x * 150, PY = y => 158 - y * 138;
  function piattello(g, t, dt, o) {
    const a = g.att; cam.x = 420; cam.y = 58; const V = Scena.vista(420, 58); Scena.sfondo(S, 420, 58, tifo, t); Scena.prato(S, V, Scena.OR, H);
    for (const s of [-1, 1]) { const x = 192 + s * 152; rect(x - 16, 152, 32, 20, hx('#8c94a8')); rect(x - 18, 148, 36, 5, hx('#c8d0e0')); rect(x - 9, 156, 18, 7, BLK); }
    const Rr = (.15 + a.kit.mira * .008) * 150; let bersaglio = null;
    for (const p of a.piatti) {
      if (p.x == null) continue; const cx = PX(p.cx), cy = PY(p.cy), x = PX(p.x), y = PY(p.y); if (!p.stato) { const vic = p.r * 150 < Rr; if (!bersaglio || p.tc < bersaglio.tc) bersaglio = p; for (let q = 0; q < 360; q += 4) { const an = q * PI / 180; if (vic || q % 16 < 8) { dot(cx + Math.cos(an) * Rr, cy + Math.sin(an) * Rr, vic ? YEL : WHT); dot(cx + Math.cos(an) * (Rr + 1), cy + Math.sin(an) * (Rr + 1), BLK); } } rect(cx - 2, cy, 5, 1, RED); rect(cx, cy - 2, 1, 5, RED); }
      if (p.stato !== 1 && x > -10 && x < W + 10) { const z = Math.abs(x - 192) > 140 ? 1 : 0; disc(x, y, 5, BLK); rect(x - 4, y - 1, 9, 3, ORA); rect(x - 2, y - 3, 5, 2, hx('#ffb860')); }
    }
    const f = { l: -.1, gA: [.3, .1], gB: [-.3, .05], bA: [1.9, .05], bB: [1.7, .5] }, bx = bersaglio ? PX(bersaglio.cx) : 192 + Math.sin(t) * 20, by = bersaglio ? PY(bersaglio.cy) : 60; if (a.mx == null || cam.chi !== a) { a.mx = 192; a.my = 60; cam.chi = a; } const kk = 1 - Math.exp(-14 * dt); a.mx += (bx - a.mx) * kk; a.my += (by - a.my) * kk;
    const an = Math.atan2(150 - a.my, a.mx - 192), dx = Math.cos(an), dy = -Math.sin(an); ombra(192, 186, 12); if (a.fase === 'fermo') A.disegna(a.colpi >= 10 ? P.esulta(t) : P.fermo(t), 192, 186, look[a.i]); else { const s = Math.cos(an) < -.05 ? PI - an : an; f.bA = [PI / 2 + s * .62, .05]; f.bB = [PI / 2 + s * .4, .4]; f.l = -.12; const w = A.disegna(f, 192, 186, look[a.i]), sx = w.spalla[0], sy = w.spalla[1] - 1; line(sx - dx * 6, sy - dy * 6 + 2, sx + dx * 6, sy + dy * 6, LEGNO, 4); line(sx + dx * 5, sy + dy * 5, sx + dx * 27, sy + dy * 27, hx('#404858'), 2); if (a.lampo > 0) { disc(sx + dx * 31, sy + dy * 31, 5, YEL); disc(sx + dx * 31, sy + dy * 31, 3, WHT); } }
    finale(g, t, dt); tabellone(g.ev_.nome, 'PUNTI ' + a.punti, o.demo ? 'DIMOSTRAZIONE' : 'RECORD ' + o.rec, o.demo ? '' : o.recN); riquadro(g, a, o.demo); if (a.serie > 2) text('Serie ' + a.serie, 8, 24, YEL, BLK); { const s = 'Lancio ' + Math.min(10, a.lanci) + '/10'; mini(s, W - 60, 24, WHT); }
    if (!o.demo && a.lanci < 2) { if (o.piu && t % 1 < .7) centro('Tocca a ' + nomeCorto(a), 24, () => col(a), 1); centro('Spara quando è al centro dell\'anello', 36, argento, 1); }
  }
  /* particelle e scritte sopra a tutto */
  function finale(g, t, dt) {
    for (const p of parti) { p.vita -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; rect(p.x - cam.x, p.y + cam.y, p.s, p.s, p.c); } parti = parti.filter(p => p.vita > 0 && p.y < H + 20);
    if (colpo > 0) { velo(0, 18, W, H - 18, WHT, colpo); colpo -= dt * 3; } for (const s of scritte) { s.t += dt; const z = s.t < .08 ? s.z + 1 : s.z; if (s.t < s.d - .4 || t % .16 < .1) centro(s.s, s.y - (s.t < .08 ? 3 : 0), s.c, larg(s.s, z) > (s.x < W / 2 ? 252 : W - 8) ? Math.max(1, z - 1) : z, s.x); } scritte = scritte.filter(s => s.t < s.d); tifo += ((g && g.over ? .5 : .15) - tifo) * Math.min(1, dt * .8);
  }
  function podio(L, t, dt) {
    cam.x = 200; cam.y = 0; const V = Scena.vista(200, 0); tifo = .85; Scena.sfondo(S, 200, 0, tifo, t); Scena.prato(S, V, Scena.OR, H); [[1, 122, 30, '#c0c8d8'], [0, 192, 46, '#f8c828'], [2, 262, 20, '#c88048']].forEach(([k, x, h, c]) => { const a = L[k]; if (!a) return; rect(x - 32, 186 - h, 64, h, hx(c)); rect(x - 32, 186 - h, 64, 3, WHT); rect(x + 28, 186 - h, 4, h, mix(hx(c), BLK, .3)); text('' + (k + 1), x - 5, 190 - h, BLK, null, 2); A.disegna(k ? P.fermo(t + k) : P.esulta(t), x, 186 - h, look[a.i]); const s = nomeCorto(a); velo(x - s.length * 2 - 2, 189, s.length * 4 + 3, 9, BLK, .6); mini(s, x - s.length * 2, 191, a.human ? YEL : WHT); }); if (R() < .4) coriandoli(2); finale(null, t, dt); centro('Podio finale', 26, oro, 2);
  }
  /* gli eventi della simulazione diventano polvere, scritte e tifo */
  function evento(e, g, demo) {
    const a = e.a, x = a ? (g.dist ? a.x * 16 + (150 - YC(CORSIE[a.i])) * .42 : a.x * 16) : 0, y = a && g.dist ? YC(CORSIE[a.i]) : 154, me = a && a.human && !demo;
    if (e.type === 'sabbia') spruzza(x, y, 34, [S.c.sabbia[0], S.c.sabbia[1], WHT]); if (e.type === 'terra') spruzza(e.x * 16, 154, 22, [S.c.prato[1], hx('#7c5430'), S.c.bordo]); if (e.type === 'tappeto') spruzza(x, y - 14, 10, [WHT, CYA], .6); if (e.type === 'ostacolo') spruzza(x, y - 8, 7, [WHT, RED]); if (e.type === 'stacco' && !g.dist) spruzza(x, y, 6, [S.c.pista[1], WHT], .5);
    if (e.type === 'colpito') { for (let i = 0; i < 18; i++) part(PX(e.p.x) + cam.x, PY(e.p.y) - cam.y, R() * 160 - 80, R() * 120 - 80, .7, [ORA, hx('#ffb860'), YEL][i % 3], 220, 1 + i % 2); if (me) scritta('+' + e.v, e.v === 10 ? oro : argento, 2, .5, 34); } if (e.type === 'bersaglio' && me) scritta('' + e.p, e.p >= 9 ? oro : argento, 3, .9, 26); if (e.type === 'vuoto' && me) scritta('Fuori', rosso, 2, .5, 34);
    if (e.type === 'via') { tifo = .6; if (!demo) scritta('Via!', oro, 4, .7, 40); } if (e.type === 'arrivo' && a.human) tifo = .9; if (['misura', 'arrivo'].includes(e.type)) tifo = Math.max(tifo, .55); if (demo) return;
    if (me && e.type === 'falsa') scritta('Falsa partenza!', rosso, 2, 1.2, 60); if (me && e.type === 'scatto') scritta('Scatto felino!', oro, 1, .8, 62); if (me && e.type === 'presto') scritta('Troppo presto', rosso, 1, .8, 62); if (me && e.type === 'testimone') scritta('Testimone a terra!', rosso, 2, 1, 60); if (me && e.type === 'cambio') scritta(e.q > .82 ? 'Cambio perfetto!' : e.q > .5 ? 'Buon cambio' : 'Cambio lento', e.q > .5 ? oro : argento, e.q > .82 ? 2 : 1, .9, 60); if (me && e.type === 'bravo') scritta('Perfetto!', oro, 1, .7, 62);
    if (e.type === 'nullo') { scritta('Nullo', rosso, 3, 2, 64, lato()); if (e.msg) scritta(e.msg, argento, 1, 2, 94, lato()); } if (e.type === 'misura') { if (g.ev_.punti) scritta(e.mark + ' punti', oro, 3, 2, 64, lato()); else scritta(g.ev_.asta ? 'Valido! ' + e.mark.toFixed(2) : e.mark.toFixed(2) + ' M', oro, 3, 2, 64, lato()); if (e.msg && !g.ev_.asta) scritta(e.msg, argento, 1, 2, 94, lato()); }
  }
  function gara(g, t, dt, o) { marg = o.margine || 0; if (g.dist) corsa(g, t, dt, o); else if (!g.att) return; else if (g.id === 'arco') arco(g, t, dt, o); else if (g.id === 'piattello') piattello(g, t, dt, o); else pedana(g, t, dt, o); }
  return { prepara, gara, evento, podio, scritta, coriandoli, festa: v => { tifo = v; }, get tifo() { return tifo; }, oro, argento, rosso };
})();
