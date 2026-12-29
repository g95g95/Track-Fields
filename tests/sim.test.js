// node tests/sim.test.js - tutte le gare senza grafica: misure credibili, determinismo, regole
require('../game/sim.js'); const assert = require('assert'), S = globalThis.Sim;
const corri = (ev, opt, n = 60 * 400) => { const g = S.crea(ev, Object.assign({ seed: 1, count: S.EVENTI[ev].dist ? 0 : undefined }, opt)), T = []; while (!g.over && n--) { g.step(); g.events.forEach(e => T.push(e.type)); } assert(g.over, ev + ' non finisce'); return { g, T }; };
const gruppo = (sk, n = 6) => Array.from({ length: n }, (_, i) => ({ name: 'C' + i, skill: sk }));
// limiti credibili per il migliore di sei, e piu' bravura = risultato migliore
const LIM = { cento: [9.3, 12.2], ostacoli: [11, 16], staffetta: [17.5, 22.5], lungo: [5.5, 10], triplo: [10, 19.2], alto: [1.75, 2.46], asta: [4.2, 6.4], giavellotto: [60, 100], peso: [12, 19], martello: [48, 84], arco: [24, 60], piattello: [60, 160] };
for (const ev in S.EVENTI) {
  const med = sk => { const m = []; for (let s = 1; s <= 8; s++) for (const a of corri(ev, { seed: s * 31, atleti: gruppo(sk) }).g.atleti) { if (a.mark == null) continue; assert(Number.isFinite(a.mark)); m.push(a.mark); } m.sort((a, b) => a - b); return m[m.length >> 1]; };
  const [lo, md, hi] = [.05, .5, .95].map(med), s = S.EVENTI[ev].basso ? -1 : 1; console.log(ev.padEnd(12), 'scarso', S.formato(ev, lo), ' medio', S.formato(ev, md), ' forte', S.formato(ev, hi));
  assert((md - lo) * s > 0 && (hi - md) * s > 0, ev + ': la bravura non conta'); for (const v of [lo, md, hi]) assert(v >= LIM[ev][0] && v <= LIM[ev][1], ev + ' fuori scala ' + v);
  const A = corri(ev, { seed: 9, atleti: gruppo(.6) }).g, B = corri(ev, { seed: 9, atleti: gruppo(.6) }).g; assert.deepStrictEqual(A.atleti.map(a => a.mark), B.atleti.map(a => a.mark), ev + ' non deterministico');
}
/* una persona che martella a ritmo costante */
const mano = (r, act = () => 0) => { let p = 0; return (g, a) => { p += r / 60; const run = p >= 1 ? 1 : 0; if (run) p--; g.setInput(a.i, { run, act: act(g, a) ? 1 : 0 }); }; };
const umano = (ev, f, opt = {}) => { const g = S.crea(ev, Object.assign({ seed: 4, count: S.EVENTI[ev].dist ? 0 : undefined, atleti: [{ name: 'io', human: true }, ...gruppo(.4, 5)] }, opt)), T = []; for (let n = 0; !g.over && n < 60 * 500; n++) { const a = g.att || g.atleti[0]; f(g, a); g.step(); g.events.forEach(e => T.push(e)); } assert(g.over); return { g, T, io: g.atleti[0] }; };
{ const t = [6, 9, 12, 15].map(r => umano('cento', mano(r)).io.tempo); console.log('100 m a 6, 9, 12, 15 falcate al secondo:', t.join(' ')); assert(t[0] > t[1] && t[1] > t[2] && t[2] > t[3] && t[0] < 13.5 && t[3] > 9); assert(Math.abs(umano('cento', mano(30)).io.tempo - umano('cento', mano(17)).io.tempo) < .35, 'martellare oltre misura non deve regalare secondi'); }
{ const f = mano(10), { io, T } = umano('cento', f, { count: 2.5 }); assert(T.some(e => e.type === 'falsa')); assert(io.tempo > umano('cento', mano(10)).io.tempo + .4, 'la falsa partenza deve costare'); }
{ const via = (g, a) => a.ost < 10 && S.OST[a.ost] - a.x < a.v * .23, si = umano('ostacoli', mano(10, via)).io, no = umano('ostacoli', mano(10)).io; assert.equal(si.caduti.length, 0); assert.equal(no.caduti.length, 10); assert(si.tempo < no.tempo - 3); console.log('ostacoli: puliti', si.tempo, 'abbattuti', no.tempo); }
{ const bene = umano('staffetta', mano(10, (g, a) => a.x > 50 * (a.frazione + 1) - .3 && a.frazione < 3)).io, mai = umano('staffetta', mano(10)).io; assert(bene.tempo < mai.tempo - 3); }
{ const salto = (d, ang) => umano('lungo', mano(10, (g, a) => a.fase === 'rincorsa' ? 40 - a.x < d : a.fase === 'carica' && a.ang < ang)); const ok = salto(4.6, .74).io, nullo = salto(1, .74).io, basso = salto(4.6, .3).io; console.log('lungo:', ok.mark, 'piatto', basso.mark, 'pedana superata', nullo.mark); assert(ok.mark > 7 && basso.mark < ok.mark && nullo.mark === null); assert.equal(ok.prove.length, 3); }
{ const { io } = umano('alto', () => { }); assert(io.mark === null && io.errori === 3, 'chi non salta esce dopo tre errori'); }
{ // il computer si sfida anche quando la persona e' gia' fuori, e le corse finiscono senza aspettare i ritardatari
  const { g } = umano('asta', () => { }); assert(g.atleti.slice(1).some(a => a.mark > 4.2) && g.classifica()[5].i === 0); const { g: c } = umano('cento', mano(15)); assert(c.atleti.every(a => a.tempo > 0)); }
{ // corse a turno: chi ha gia' corso viene rifatto identico dai comandi registrati, qualunque sia la compagnia
  const A = () => [{ name: 'a', human: true }, { name: 'b', human: true }, { name: 'c', human: true }, ...gruppo(.5, 3)], N = {}, T = {}, C = {};
  for (let k = 0; k < 3; k++) { const L = A(); L.forEach((a, i) => { if (i < k) a.replay = N[i]; else if (i < 3 && i > k) a.assente = true; }); const g = S.crea('ostacoli', { seed: 77, atleti: L, registra: true }), f = mano(8 + k * 2, (g, a) => a.ost < 10 && S.OST[a.ost] - a.x < a.v * .23); while (!g.over) { f(g, g.atleti[k]); g.step(); } N[k] = g.atleti[k].nastro; T[k] = g.atleti[k].tempo; for (let i = 0; i < k; i++) assert.equal(g.atleti[i].tempo, T[i]); for (let i = 3; i < 6; i++) { if (k) assert.equal(g.atleti[i].tempo, C[i]); C[i] = g.atleti[i].tempo; } if (k === 2) assert.equal(g.classifica().length, 6); }
  console.log('corse a turno:', Object.values(T).join(' ')); }
{ const k = { scatto: 4, molla: 4, braccio: 4, mira: 4 }; for (const ev of ['cento', 'lungo', 'giavellotto']) { let w = 0; for (let s = 1; s <= 12; s++) { const g = corri(ev, { seed: s, atleti: gruppo(.6).map((a, i) => i ? a : Object.assign(a, { kit: k })) }).g; if (g.classifica()[0].i === 0) w++; } assert(w >= 6, 'allenarsi non serve in ' + ev + ' ' + w); } }
console.log('TUTTO OK');
