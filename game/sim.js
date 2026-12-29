/* SCATTO MATTO - simulazione delle gare, deterministica e senza grafica (gira anche in Node per i test).
   Stesso schema del motore di Indy Sullivan 500: passo fisso DT, casualita' con seme, setInput(i, ...) per ogni
   giocatore, step(), coda di eventi. Chi non e' umano viene guidato dal computer con gli stessi comandi.
   Unita': metri e secondi. Comandi di un atleta: { run: falcate da quando si e' letto l'ultima volta, act: tasto azione }. */
(function (root) {
  'use strict';
  const DT = 1 / 60, G = 9.81, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const centimetri = v => Math.floor(v * 100 + 1e-6) / 100;

  /* ------------------------------------------------ allenamento tra una giornata e l'altra */
  const ALLENAMENTI = [
    { id: 'scatto', nome: 'Scatto', info: 'corsa più veloce' },
    { id: 'molla', nome: 'Molla', info: 'salti più lunghi e più alti' },
    { id: 'braccio', nome: 'Braccio', info: 'lanci più potenti' },
    { id: 'mira', nome: 'Mira', info: 'mirino più calmo' }
  ];
  const COSTO = 3, LIVELLO_MAX = 4, PUNTI = [10, 7, 5, 3, 2, 1], GETTONI = [4, 3, 3, 2, 2, 2];
  const nuovoKit = () => ({ scatto: 0, molla: 0, braccio: 0, mira: 0 });

  class Atleta {
    constructor(i, d, seed) {
      Object.assign(this, { i, name: d.name, human: !!d.human, skill: d.skill == null ? .5 : d.skill, kit: Object.assign(nuovoKit(), d.kit), assente: !!d.assente, replay: d.replay || null });
      this.rand = rng((seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0);     // ognuno ha i suoi dadi: chi c'e' accanto non cambia la sua gara
      this.inp = { run: 0, act: 0 }; this._act = 0; this.prove = []; this.mark = null; this.pos = i + 1; this.azzera();
    }
    azzera() { Object.assign(this, { x: 0, y: 0, v: 0, vx: 0, vy: 0, t: 0, ang: 0, ritmo: 0, tocco: 9, passo: 0, prem: false, ril: false, fase: 'pronto', prox: 0, done: 0, tempo: null, blocco: 0, strada: 0, msg: '' }); }
    gauss() { return (this.rand() + this.rand() + this.rand() - 1.5) / 1.5 * 1.7; }
    /* le falcate troppo fitte valgono meno: sopra le 16 al secondo non si guadagna piu' */
    leggi() {
      this.tocco += DT; this.passo = 0;
      if (this.inp.run > 0) { this.passo = this.inp.run * Math.min(1, this.tocco / .0625); this.tocco = 0; this.inp.run = 0; }
      this.ritmo += this.passo * 1.5 - this.ritmo * 1.5 * DT; const a = this.inp.act ? 1 : 0;
      this.prem = !!a && !this._act; this.ril = !a && !!this._act; this._act = a;
    }
    /* accelerazione comune a tutte le corse: ogni falcata spinge, l'aria frena */
    spinta(vm = 13.8, k = .85, freno = .15) {
      vm += this.kit.scatto * .11; if (this.passo) this.v += k * (1 + this.kit.scatto * .02) * this.passo * (1 - this.v / vm);
      this.v = Math.max(0, this.v - freno * this.v * DT);
    }
    avanza() { this.x += this.v * DT; this.strada += this.v * DT; }
    /* il computer preme gli stessi tasti di una persona, con un ritmo che dipende dalla bravura */
    martella(f = 1) { this.prox -= DT; if (this.prox <= 0) { this.inp.run = 1; this.prox += 1 / ((6.2 + this.skill * 6.6) * f) * (.8 + .4 * this.rand()); if (this.prox < 0) this.prox = .06; } }
    errore() { return this.gauss() * (.022 + .085 * (1 - this.skill)); }   // secondi di anticipo o ritardo
  }

  class Gara {
    constructor(ev, opt) {
      this.ev_ = EVENTI[ev]; this.id = ev; this.t = 0; this.events = []; this.over = false; this.seed = (opt.seed || 1) >>> 0; this.rand = rng(this.seed ^ 0x51ED27);
      this.atleti = opt.atleti.map((d, i) => new Atleta(i, d, this.seed)); this.registra = !!opt.registra; this.nastri = {}; this.muto = false;
    }
    ev(type, o) { if (!this.muto) this.events.push(Object.assign({ type }, o)); }
    setInput(i, inp) { Object.assign(this.atleti[i].inp, inp); }
    /* classifica: chi ha una misura prima di chi non ce l'ha */
    classifica() {
      const s = this.ev_.basso ? 1 : -1, L = this.atleti.filter(a => !a.assente).slice();
      L.sort((a, b) => a.mark == null || b.mark == null ? (a.mark == null) - (b.mark == null) || a.i - b.i : (a.mark - b.mark) * s || this.spareggio(a, b) || a.i - b.i);
      L.forEach((a, k) => a.pos = k + 1); return L;
    }
    spareggio(a, b) { if (this.ev_.asta) return a.errori - b.errori; const f = q => q.prove.filter(v => v != null).sort((x, y) => y - x), A = f(a), B = f(b); for (let i = 1; i < 6; i++) if ((A[i] || 0) !== (B[i] || 0)) return (B[i] || 0) - (A[i] || 0); return 0; }
  }

  /* ================================================ CORSE: tutti insieme, una corsia a testa */
  const OST = Array.from({ length: 10 }, (_, k) => 13.7 + k * 9.1), SALTO_OST = .46, CAMBIO = 50;
  class Corsa extends Gara {
    constructor(ev, opt) {
      super(ev, opt); this.dist = this.ev_.dist; this.att = null; this.pronti = 1 + this.rand() * .9; this.count = opt.count == null ? 1.9 + this.pronti : opt.count; this.finale = 0; this.ordine = 0;
      for (const a of this.atleti) { Object.assign(a, { ost: 0, caduti: [], salto: 0, tuffo: 0, frazione: 0, cambi: [], reaz: .13 + (1 - a.skill) * .14 * a.rand() }); a.nastro = []; }
      this.classifica();
    }
    step() {
      this.events.length = 0;
      const via = this.count <= 0;
      if (!via) {
        const p = this.count > this.pronti; this.count -= DT; if (p && this.count <= this.pronti) this.ev('pronti', {});
        if (this.count <= 0) { this.count = 0; this.ev('via', {}); }
      } else this.t += DT;
      for (const a of this.atleti) {
        if (a.assente) continue;
        if (a.replay) { const r = a.replay[a.nastro.length] || [0, 0]; a.inp.run = r[0]; a.inp.act = r[1]; a.nastro.push(r); }
        else if (a.human) { if (this.registra) a.nastro.push([a.inp.run, a.inp.act ? 1 : 0]); }
        else if (via) this.pilota(a);
        a.leggi(); this.muovi(a, via);
      }
      const L = this.atleti.filter(a => !a.assente); L.slice().sort((a, b) => (a.tempo == null) - (b.tempo == null) || (a.tempo != null ? a.tempo - b.tempo : b.x - a.x) || a.i - b.i).forEach((a, k) => a.pos = k + 1);
      if (!this.over && via) {
        const U = L.filter(a => a.human), fatti = q => q.every(a => a.tempo != null); if (U.length && fatti(U)) this.finale += DT;
        if (fatti(L) || this.finale > 3) this.chiudi();
      }
    }
    chiudi() {                                                          // i computer ancora in pista finiscono senza farsi aspettare
      if (this.over) return; this.over = true; this.muto = true;
      for (const a of this.atleti) if (!a.assente && a.tempo == null) { const o = this.t; for (let n = 0; a.tempo == null && n < 7200; n++) { this.t += DT; this.pilota(a); a.leggi(); this.muovi(a, true); } if (a.tempo == null) a.tempo = a.mark = 99.99; this.t = o; }
      this.muto = false; this.classifica(); this.ev('fine', {});
    }
    muovi(a, via) {
      if (!via) { if (a.passo && this.count <= this.pronti && !a.falsa) { a.falsa = true; a.blocco = .7; this.ev('falsa', { a }); } a.fase = this.count <= this.pronti ? 'pronti' : 'posti'; return; }
      if (a.tempo != null) { a.v *= 1 - .9 * DT; a.avanza(); a.tuffo = Math.max(0, a.tuffo - DT); return; }
      if (a.blocco > 0) { a.blocco -= DT; return; }
      if (a.fase !== 'corre') { a.fase = 'corre'; }
      if (a.passo && !a.partito) { a.partito = true; if (this.t < .24 && !a.falsa) { a.v += 1.1; this.ev('scatto', { a }); } }
      const e = this.ev_.id, vm = e === 'ostacoli' ? 12.2 : 13.8;
      if (a.salto > 0) { a.salto -= DT; const u = 1 - clamp(a.salto / SALTO_OST, 0, 1); a.y = 4 * 1.05 * u * (1 - u); if (a.salto <= 0) { a.y = 0; this.ev('passo', { a }); } }
      else a.spinta(vm);
      const x0 = a.x; a.avanza(); if (a.inciampo > 0) a.inciampo -= DT;
      const manca = this.dist - a.x;
      if (e === 'ostacoli') {
        if (a.prem && a.salto <= 0) { a.salto = SALTO_OST; this.ev('stacco', { a }); }
        if (a.ost < OST.length && a.x >= OST[a.ost]) { if (a.y < .5) { a.v *= .5; a.caduti.push(a.ost); a.inciampo = .5; a.salto = 0; a.y = 0; this.ev('ostacolo', { a, x: OST[a.ost] }); } else if (a.human) this.ev('pulito', { a }); a.ost++; }
      }
      if (e === 'staffetta' && a.frazione < 3) {
        const p = CAMBIO * (a.frazione + 1), d = a.x - p;
        if (a.prem && d > -10) this.cambio(a, 1 - Math.min(1, Math.abs(d) / 10)); else if (a.prem && d > -25) { a.v *= .88; this.ev('presto', { a }); } else if (d > 6) this.cambio(a, -1);
      } else if (a.prem && !a.tuffo && manca < 9 && e !== 'ostacoli') { if (manca < 1.9) { a.tuffo = 1.2; this.ev('tuffo', { a }); } else { a.v *= .72; a.inciampo = .5; a.tuffo = .01; this.ev('presto', { a }); } }
      const D = this.dist - (a.tuffo > .02 ? .45 : 0); if (a.x >= D) { a.tempo = Math.max(.01, Math.ceil((this.t - (a.x - D) / Math.max(a.v, .1)) * 100) / 100); a.mark = a.tempo; a.arrivo = ++this.ordine; this.ev('arrivo', { a }); }
    }
    cambio(a, q) { a.frazione++; a.cambi.push(q); a.scambio = .6; if (q < 0) { a.v *= .22; a.inciampo = .7; this.ev('testimone', { a }); } else { a.v *= .62 + .4 * q; this.ev('cambio', { a, q }); } }
    pilota(a) {
      if (this.t < a.reaz) return; a.martella(); a.inp.act = 0; const e = this.ev_.id;
      if (e === 'ostacoli' && a.ost < OST.length && a.salto <= 0) { if (a.mira_ == null || a.miraO !== a.ost) { a.miraO = a.ost; a.mira_ = a.errore() * 1.5; } if (OST[a.ost] - a.x < a.v * (SALTO_OST / 2 + a.mira_)) a.inp.act = 1; }
      if (e === 'staffetta' && a.frazione < 3) { if (a.miraO !== a.frazione) { a.miraO = a.frazione; a.mira_ = a.errore() * 3; } if (CAMBIO * (a.frazione + 1) - a.x < a.v * a.mira_) a.inp.act = 1; }
      else if (e !== 'ostacoli' && this.dist - a.x < 1.6 - Math.abs(a.gauss()) * (1 - a.skill)) a.inp.act = 1;
    }
  }

  /* ================================================ CONCORSI: un atleta alla volta. Il computer gareggia "dietro le quinte" con la stessa fisica */
  class Concorso extends Gara {
    constructor(ev, opt) {
      super(ev, opt); this.D = this.ev_; this.giro = 0; this.pausa = 0; this.count = 0; this.att = null; this.demo = !!opt.demo; this.tentativo = 0; for (const a of this.atleti) { a.errori = 0; a.fuori = false; a.prove = []; }
      this.fila = []; this.nuovoGiro(); this.prossimo();
    }
    get quota() { return this.D.quote[Math.min(this.giro - 1, this.D.quote.length - 1)]; }
    nuovoGiro() {                                                       // prima i computer, poi le persone: si gareggia sapendo cosa battere
      this.giro++; const L = this.atleti.filter(a => !a.fuori); this.fila = [...L.filter(a => !a.human), ...L.filter(a => a.human)];
    }
    prossimo() {
      for (; ;) {
        if (!this.fila.length) {
          const finiti = this.D.asta ? this.giro >= this.D.quote.length || !this.atleti.some(a => a.human && !a.fuori) && !this.atleti.every(a => !a.human) || this.atleti.every(a => a.fuori) : this.giro >= this.D.tentativi;
          if (finiti) { this.concludi(); return; } this.nuovoGiro(); continue;
        }
        const a = this.fila.shift(); this.prepara(a); if (a.human || this.demo) { this.att = a; this.ev('tocca', { a }); return; } this.dietro(a);
      }
    }
    prepara(a) { a.azzera(); a.inp.run = 0; a._act = 1; this.tentativo = a.prove.length + 1; this.chiuso = false; this.vento = Math.round((this.rand() * 4 - 2) * 10) / 10; this.D.init && this.D.init(a, this); }
    dietro(a) { const m = this.muto; this.muto = true; for (let n = 0; !this.chiuso && n < 9000; n++) { a.inp.act = 0; this.D.pilota(a, this); a.leggi(); a.t += DT; this.D.step(a, this); } if (!this.chiuso) this.esito(a, null, 'Tempo'); this.muto = m; this.dopo(a); }
    concludi() {
      if (this.over) return;
      if (this.D.asta) { let n = 0; while (this.atleti.some(a => !a.fuori && !a.human) && this.giro < this.D.quote.length && n++ < 60) { this.giro++; for (const a of this.atleti) while (!a.fuori && !a.human && a.mark !== this.quota) { this.prepara(a); const f = this.fila; this.fila = []; this.dietro(a); this.fila = f; } } }
      this.over = true; this.classifica(); this.ev('fine', {});
    }
    /* esito di un tentativo: misura, oppure null se nullo */
    esito(a, mark, msg) {
      if (this.chiuso) return; this.chiuso = true; a.msg = msg || ''; a.ultimo = mark;
      if (this.D.asta) { if (mark == null) { a.errori++; if (a.errori >= 3) a.fuori = true; } else a.mark = mark; a.prove.push(mark); }
      else { if (mark != null) mark = this.D.punti ? mark : centimetri(mark); a.ultimo = mark; a.prove.push(mark); if (mark != null && (a.mark == null || mark > a.mark)) { a.mark = mark; a.migliora = true; } else a.migliora = false; }
      this.pausa = this.D.attesa || 2.2; this.ev(mark == null ? 'nullo' : 'misura', { a, mark, msg });
    }
    dopo(a) { this.classifica(); if (this.D.asta && a.ultimo == null && !a.fuori) this.fila.push(a); }
    step() {
      this.events.length = 0; if (this.over) return; const a = this.att; this.t += DT; if (!a.human && !this.chiuso) { a.inp.act = 0; this.D.pilota(a, this); }
      a.leggi(); a.t += DT; this.D.step(a, this);
      if (this.chiuso) { this.pausa -= DT; if (this.pausa <= 0) { this.dopo(a); this.prossimo(); } }
      else if (a.t > 40) this.esito(a, null, 'Tempo scaduto');
    }
  }

  /* ---- pezzi in comune tra salti e lanci */
  const ANG = 1.95;                                                     // rad/s: quanto sale l'angolo tenendo premuto
  function rincorsaAngolo(a, g, P, lascia, max = 1.2, vel = ANG) {      // corri, premi per caricare l'angolo, lascia per staccare
    if (a.fase === 'pronto' && a.passo) a.fase = 'rincorsa';
    if (a.fase === 'rincorsa') { a.spinta(); if (a.prem && a.x > 3) { a.fase = 'carica'; a.ang = .1; g.ev('carica', { a }); } }
    if (a.fase === 'rincorsa' || a.fase === 'carica') {
      a.avanza(); if (a.x > P) { a.fase = 'fermo'; g.esito(a, null, 'Pedana superata'); return; }
      if (a.fase === 'carica') { a.ang += vel * DT; if (!a._act || a.ang >= max) lascia(); }
    }
  }
  function pilotaRincorsa(a, P, ang, vel = ANG) {
    if (a.fase === 'pronto' || a.fase === 'rincorsa') { a.martella(); if (a.e1 == null || a.t < .1) { a.e1 = Math.abs(a.errore()) * 1.3 - .012 + a.errore() * .35; a.e2 = a.errore() * 1.6; } if (a.fase === 'rincorsa' && P - a.x < a.v * ((ang + a.e2) / vel + a.e1 + .03)) a.inp.act = 1; }
    else if (a.fase === 'carica') a.inp.act = a.ang < ang + a.e2 ? 1 : 0;
  }
  function frenata(a) { if (a.fase === 'fermo' || a.fase === 'atterra') { a.v *= 1 - 3 * DT; if (a.fase === 'fermo') a.avanza(); } }

  /* ================================================ LE DODICI GARE */
  const PL = 40, PT = 40, PG = 32, BA = 16, BP = 30;                    // assi di battuta, linea del giavellotto, ritti di alto e asta
  const EVENTI = {
    cento: { nome: '100 metri', dist: 100, basso: true },
    ostacoli: { nome: '110 ostacoli', dist: 110, basso: true },
    staffetta: { nome: 'Staffetta 4x50', dist: 200, basso: true },

    lungo: {
      nome: 'Salto in lungo', tentativi: 3, linea: PL,
      step(a, g) {
        rincorsaAngolo(a, g, PL, () => { const s = a.v * .85 * (1 + a.kit.molla * .012); a.vx = Math.cos(a.ang) * s; a.vy = Math.sin(a.ang) * s; a.fase = 'volo'; a.xs = a.x; g.ev('stacco', { a }); });
        if (a.fase === 'volo') {
          a.x += a.vx * DT; a.y += a.vy * DT; a.vy -= G * DT;
          if (a.prem && !a.chiusura) { a.chiusura = a.vy < 0 && a.y < .75 ? 2 : 1; if (a.chiusura === 2) g.ev('bravo', { a }); }
          if (a.y <= 0 && a.vy < 0) { a.y = 0; a.fase = 'atterra'; a.arrivoX = a.x + (a.chiusura === 2 ? .18 : 0); a.x = a.arrivoX; g.ev('sabbia', { a }); g.esito(a, Math.max(0, a.arrivoX - PL), a.chiusura === 2 ? 'Chiusura perfetta' : ''); }
        } frenata(a);
      },
      init(a) { a.chiusura = 0; a.e1 = null; },
      pilota(a) { pilotaRincorsa(a, PL, .74); if (a.fase === 'volo' && a.vy < 0 && a.y < .4 && a.rand() < a.skill * .3) a.inp.act = 1; }
    },

    triplo: {                                                           // tre rimbalzi: il primo con l'angolo, gli altri a tempo
      nome: 'Salto triplo', tentativi: 3, linea: PT,
      init(a) { a.balzo = 0; a.tapT = -9; a.e1 = null; a.qual = []; a.tapM = null; },
      step(a, g) {
        const salta = (ang, f) => { const s = a.v * .775 * f * (1 + a.kit.molla * .012); a.vx = Math.cos(ang) * s; a.vy = Math.sin(ang) * s; a.fase = 'volo'; a.balzo++; g.ev('stacco', { a, n: a.balzo }); };
        rincorsaAngolo(a, g, PT, () => { a.forza = 1 - .55 * Math.max(0, a.ang - .5); salta(a.ang, 1); });
        if (a.fase === 'volo') {
          a.x += a.vx * DT; a.y += a.vy * DT; a.vy -= G * DT; if (a.prem) a.tapT = a.t;
          if (a.y <= 0 && a.vy < 0) { a.y = 0; if (a.balzo === 3) { a.fase = 'atterra'; a.arrivoX = a.x; g.ev('sabbia', { a }); g.esito(a, Math.max(0, a.x - PT), a.qual.every(q => q > .96) ? 'Ritmo perfetto' : ''); } else { a.fase = 'contatto'; a.tc = a.t; g.ev('passo', { a }); } }
        } else if (a.fase === 'contatto') {
          let q = 0; if (a.tc - a.tapT < .16) q = 1 - (a.tc - a.tapT) * .9; else if (a.prem) q = 1 - (a.t - a.tc) * 1.1; else if (a.t - a.tc > .13) q = .74;
          if (q) { a.forza *= q; a.qual.push(q); a.tapT = -9; if (q > .93) g.ev('bravo', { a }); salta(a.balzo === 1 ? .44 : .64, a.forza * (a.balzo === 1 ? .95 : .92)); }
        } frenata(a);
      },
      pilota(a) { pilotaRincorsa(a, PT, .5); if (a.fase === 'volo' && a.balzo < 3) { if (a.tapB !== a.balzo) { a.tapB = a.balzo; a.tapM = a.errore() * .9 + .03; } if (a.vy < 0 && a.y < -a.vy * a.tapM) a.inp.act = 1; } else if (a.fase === 'contatto' && a.tapM <= 0 && a.t - a.tc >= -a.tapM) a.inp.act = 1; if (a.fase !== 'volo') a.tapB = a.fase === 'contatto' ? a.tapB : 0; }
    },

    alto: {
      nome: 'Salto in alto', asta: true, linea: BA, quote: [1.75, 1.85, 1.93, 2, 2.06, 2.11, 2.15, 2.19, 2.23, 2.27, 2.31, 2.34, 2.37, 2.4, 2.43, 2.46],
      init(a) { a.arco = 0; a.passata = false; a.e1 = null; a.e2 = null; },
      step(a, g) {
        if (a.fase === 'pronto' && a.passo) a.fase = 'rincorsa';
        if (a.fase === 'rincorsa') {
          a.spinta(8.6, .55); a.avanza();
          if (a.prem && a.x > 5) { a.fase = 'volo'; a.xs = a.x; a.vx = 3.3; a.vy = 1.3 + .5 * a.v + a.kit.molla * .06; g.ev('stacco', { a }); }
          else if (a.x > BA - .35) { a.fase = 'fermo'; a.v *= .3; g.ev('asticella', { a }); g.esito(a, null, 'Stacco mancato'); }
        } else if (a.fase === 'volo') {
          const x0 = a.x; a.x += a.vx * DT; a.y += a.vy * DT; a.vy -= G * DT;
          if (a.prem && !a.arco) { a.arco = Math.abs(a.vy) < 1.5 ? 2 : 1; if (a.arco === 2) g.ev('bravo', { a }); }
          if (!a.passata && a.x >= BA) { a.passata = true; a.altezza = a.y + 1.1 + (a.arco === 2 ? .09 : 0); a.ok = a.altezza >= g.quota; if (!a.ok) g.ev('asticella', { a }); }
          if (a.y <= .55 && a.vy < 0 && a.x > BA) { a.y = .55; a.fase = 'atterra'; a.v = 0; g.ev('tappeto', { a }); g.esito(a, a.ok ? g.quota : null, a.ok ? 'Valido' : 'Asticella caduta'); }
          else if (a.y <= 0 && a.vy < 0) { a.y = 0; a.fase = 'fermo'; a.v = 1; g.ev('asticella', { a }); g.esito(a, null, 'Troppo lontano'); }
        } frenata(a);
      },
      pilota(a) {
        if (a.e1 == null) { a.e1 = a.errore() * 1.6; a.e2 = a.rand() < a.skill * .8; }
        if (a.fase !== 'volo') { a.martella(.92); if (a.fase === 'rincorsa' && BA - a.x < 3.3 * (1.3 + .5 * a.v) / G + a.e1 * a.v) a.inp.act = 1; } else if (a.e2 && Math.abs(a.vy) < .8) a.inp.act = 1;
      }
    },

    asta: {
      nome: 'Salto con l\'asta', asta: true, linea: BP, quote: [4.2, 4.5, 4.75, 4.95, 5.1, 5.25, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6, 6.1, 6.2, 6.3, 6.4],
      init(a) { a.e1 = null; a.piega = 0; a.passata = false; a.picco = 0; },
      step(a, g) {
        if (a.fase === 'pronto' && a.passo) a.fase = 'rincorsa';
        if (a.fase === 'rincorsa') {
          a.spinta(12.8, .8); a.avanza(); const d = BP - a.x;
          if (a.prem && d < 6) { if (d > 2.6) { a.fase = 'fermo'; g.esito(a, null, 'Asta puntata troppo presto'); } else { a.q1 = 1 - Math.max(0, d - .6) * .13; a.fase = 'asta'; a.piega = 0; a.x0 = a.x; g.ev('asta', { a }); } }
          else if (d < 0) { a.fase = 'fermo'; g.esito(a, null, 'Asta non puntata'); }
        } else if (a.fase === 'asta') {
          a.piega += DT / 1.05; const s = clamp(a.piega, 0, 1); a.x = lerp(a.x0, BP - .15, Math.pow(s, .8)); a.y = 3.1 * s * s * (1.35 - .35 * s);
          if (!a._act || a.piega > 1.05) {
            if (s < .45) { a.fase = 'cade'; a.vx = -1; a.vy = 0; a.ok = false; } else if (a.piega > 1.05) { a.fase = 'cade'; a.vx = -1.6; a.vy = 0; a.ok = false; }
            else { a.q2 = 1 - Math.abs(s - .86) * 1.15; a.picco = Math.max(a.y + .15, a.v * a.v / 19.62 * .93 * a.q1 * a.q2 * (1 + a.kit.molla * .008)); a.vy = Math.sqrt(2 * G * (a.picco - a.y)); a.vx = Math.max(.5, (BP + .7 - a.x) / (a.vy / G)); a.fase = 'volo'; if (a.q2 > .95) g.ev('bravo', { a }); g.ev('stacco', { a }); }
          }
        } else if (a.fase === 'volo') {
          a.x += a.vx * DT; a.y += a.vy * DT; a.vy -= G * DT;
          if (!a.passata && a.x >= BP + .68) { a.passata = true; a.altezza = a.picco + 1.1; a.ok = a.altezza >= g.quota; if (!a.ok) g.ev('asticella', { a }); }
          if (a.y <= .7 && a.vy < 0) { a.y = .7; a.fase = 'atterra'; a.v = 0; g.ev('tappeto', { a }); g.esito(a, a.ok ? g.quota : null, a.ok ? 'Valido' : 'Asticella caduta'); }
        } else if (a.fase === 'cade') { a.x += a.vx * DT; a.y += a.vy * DT; a.vy -= G * DT; if (a.y <= 0) { a.y = 0; a.v = 0; a.fase = 'atterra'; g.ev('tonfo', { a }); g.esito(a, null, 'Asta lasciata ' + (a.piega > 1.05 ? 'tardi' : 'presto')); } } frenata(a);
      },
      pilota(a) {
        if (a.e1 == null) { a.e1 = .07 + Math.abs(a.errore()); a.e2 = .86 + a.errore() * 1.1; }
        if (a.fase === 'pronto' || a.fase === 'rincorsa') { a.martella(); if (a.fase === 'rincorsa' && BP - a.x < a.v * a.e1) a.inp.act = 1; } else if (a.fase === 'asta') a.inp.act = a.piega < a.e2 ? 1 : 0;
      }
    },

    giavellotto: {
      nome: 'Giavellotto', tentativi: 3, linea: PG, attesa: 2.6, ideale: .64,
      init(a) { a.e1 = null; a.ogg = null; },
      step(a, g) {
        rincorsaAngolo(a, g, PG, () => { lancia(a, g, (3.6 + 2.4 * a.v) * (1 - .3 * Math.max(0, a.ang - .64)) * (1 + g.vento * .008), a.x + .6, 1.9); }, 1.3, 1.6); volo(a, g, PG); frenata(a);
      },
      pilota(a) { pilotaRincorsa(a, PG, .64, 1.6); }
    },

    peso: {                                                             // da fermi: si carica martellando, poi l'ago dell'angolo va su e giu'
      nome: 'Getto del peso', tentativi: 3, linea: 2.1, attesa: 2.4, ideale: .72,
      init(a) { a.x = .4; a.e1 = null; a.ogg = null; a.carico = 0; },
      step(a, g) {
        if (a.fase === 'pronto' && a.passo) a.fase = 'rincorsa';
        if (a.fase === 'rincorsa') { a.spinta(13.8, .85, .3); a.strada += a.v * DT * .4; a.carico += DT; if (a.prem) { a.fase = 'carica'; a.ang = .1; a.tAng = 0; g.ev('carica', { a }); } else if (a.carico > 9) { a.fase = 'fermo'; g.esito(a, null, 'Tempo scaduto'); } }
        else if (a.fase === 'carica') { a.v *= 1 - .12 * DT; a.tAng += DT; const u = a.tAng * 1.35 / 1.2; a.ang = .1 + 1.2 * Math.abs(((u + 1) % 2 + 2) % 2 - 1); a.x = Math.min(1.7, a.x + 2.6 * DT); if (!a._act) lancia(a, g, 4.1 + .9 * a.v, a.x + .4, 2); else if (a.tAng > 4) { a.fase = 'fermo'; g.esito(a, null, 'Troppa attesa'); } }
        volo(a, g, 2.1);
      },
      pilota(a) { if (a.e1 == null) { a.e1 = 3.4 + a.rand(); a.e2 = .72 + a.errore() * 1.6; } if (a.fase === 'pronto' || a.fase === 'rincorsa') { a.martella(); if (a.carico > a.e1) a.inp.act = 1; } else if (a.fase === 'carica') a.inp.act = a.ang < a.e2 ? 1 : 0; }
    },

    martello: {                                                         // si gira sempre piu' forte: conta il momento in cui si lascia
      nome: 'Lancio del martello', tentativi: 3, linea: 2.1, attesa: 2.6, settore: .72,
      init(a) { a.x = .6; a.giro = Math.PI; a.giri = 0; a.e1 = null; a.ogg = null; a.dur = 0; },
      step(a, g) {
        if (a.fase === 'pronto' && a.passo) a.fase = 'gira';
        if (a.fase === 'gira') {
          a.spinta(13.8, .85, .22); a.dur += DT; const w = 2 + .62 * a.v, o = a.giro; a.giro += w * DT; if (Math.floor(a.giro / TAU) > Math.floor(o / TAU)) { a.giri++; g.ev('giro', { a }); }
          if (a.prem) { const f = wrap(a.giro); a.err = f; a.ang = .74; if (Math.abs(f) > EVENTI.martello.settore) { a.fase = 'fermo'; a.rete = true; g.ev('rete', { a }); g.esito(a, null, 'Martello in rete'); } else { if (Math.abs(f) < .16) g.ev('bravo', { a }); lancia(a, g, (2.4 + 2.35 * a.v) * (1 - .3 * f * f), a.x + .5, 1.6); } }
          else if (a.dur > 10) { a.fase = 'fermo'; g.ev('tonfo', { a }); g.esito(a, null, 'Capogiro'); }
        } volo(a, g, 2.1);
      },
      pilota(a) { if (a.e1 == null) { a.e1 = 4.5 + a.rand() * 2; a.e2 = a.errore() * 1.1; } if (a.fase !== 'pronto' && a.fase !== 'gira') return; a.martella(); if (a.dur > a.e1) { const w = 2 + .62 * a.v, f = wrap(a.giro) - a.e2 * w; if (f > 0 && f < w * DT * 1.6) a.inp.act = 1; } }
    },

    arco: {                                                             // si blocca la mira in orizzontale, poi si tende e si lascia in verticale
      nome: 'Tiro con l\'arco', tentativi: 1, frecce: 6, punti: true, max: 60, attesa: 2.2,
      init(a, g) { a.punti = 0; a.frecce = []; nuovaFreccia(a, g); },
      step(a, g) {
        a.tf += DT; const c = 1 - a.kit.mira * .07;
        if (a.fase === 'mira') { a.sx = Math.sin(a.tf * 2 * c + a.f1) * .95 + Math.sin(a.tf * 3.3 * c + a.f2) * .3; a.sy = -1.15; if (a.prem) { a.fase = 'tende'; a.tt = 0; g.ev('carica', { a }); } else if (a.tf > 14) { a.fase = 'tende'; a.tt = 0; a.forzata = true; } }
        else if (a.fase === 'tende') { a.tt += DT; a.sy = -1.15 + a.tt * 1.9 * c; if (!a._act && !a.forzata || a.sy > 1.1) { a.fase = 'vola'; a.tv = 0; a.hx = a.sx + g.vento * .16; a.hy = a.sy; g.ev('arco', { a }); } }
        else if (a.fase === 'vola') { a.tv += DT; if (a.tv > .55) { const r = Math.hypot(a.hx, a.hy), p = r < 1 ? 10 - Math.floor(r * 10) : 0; a.punti += p; a.frecce.push([a.hx, a.hy, p]); a.fase = 'segna'; a.tv = 0; g.ev(p ? 'bersaglio' : 'vuoto', { a, p }); } }
        else if (a.fase === 'segna') { a.tv += DT; if (a.tv > 1.1) { if (a.frecce.length >= 6) { a.fase = 'fermo'; g.esito(a, a.punti, a.punti > 53 ? 'Mano ferma!' : ''); } else nuovaFreccia(a, g); } }
      },
      pilota(a, g) {
        if (a.fase === 'mira') { if (a.sx0 == null || a.tf < .02) { a.mirax = -g.vento * .16 * (.6 + .4 * a.skill) + a.gauss() * (.1 + .5 * (1 - a.skill)); a.miray = a.gauss() * (.09 + .48 * (1 - a.skill)); a.sx0 = 1; } if (a.tf > .8 && Math.abs(a.sx - a.mirax) < .06) a.inp.act = 1; else if (a.tf > 9) a.inp.act = 1; }
        else if (a.fase === 'tende') a.inp.act = a.sy < a.miray ? 1 : 0;
      }
    },

    piattello: {                                                        // il piattello attraversa l'anello: si spara quando e' nel centro
      nome: 'Tiro al piattello', tentativi: 1, punti: true, max: 160, attesa: 2.2,
      init(a, g) { a.punti = 0; a.lanci = 0; a.piatti = []; a.tl = -.6; a.serie = 0; a.colpi = 0; a.schegge = []; a.fase = 'spara'; },
      step(a, g) {
        if (a.fase !== 'spara') return; a.tl += DT; a.lampo = Math.max(0, (a.lampo || 0) - DT);
        if (!a.piatti.length && a.tl > 0) {
          if (a.lanci >= 10) { a.fase = 'fermo'; g.esito(a, a.punti, a.colpi >= 15 ? 'Occhio di falco!' : a.colpi + ' su 16'); return; }
          const due = a.lanci > 3, n = due ? 2 : 1, s0 = g.rand() < .5 ? -1 : 1; a.lanci++; a.tl = 0; const vel = .8 + a.lanci * .035;
          for (let k = 0; k < n; k++) { const s = k ? -s0 : s0, tc = (.95 + g.rand() * .35) / vel + k * (.5 + g.rand() * .22); a.piatti.push({ s, tc, cx: -s * (.12 + g.rand() * .3), cy: .5 + g.rand() * .28 - k * .08, vx: s * 1.0 * vel, vy: .16 + g.rand() * .1, stato: 0, id: a.lanci * 2 + k }); }
          g.ev('piatto', { a });
        }
        const R = .15 + a.kit.mira * .008;
        for (const p of a.piatti) { const u = a.tl - p.tc; p.x = p.cx + p.vx * u; p.y = p.cy + p.vy * u - .22 * u * u; p.r = Math.hypot(p.x - p.cx, p.y - p.cy); }
        if (a.prem) {
          const L = a.piatti.filter(p => !p.stato).sort((p, q) => p.r - q.r), p = L[0]; a.lampo = .12;
          if (p && p.r < R) { const v = p.r < R * .3 ? 10 : p.r < R * .65 ? 8 : 6; p.stato = 1; p.v = v; a.serie++; a.colpi++; a.punti += v; g.ev('colpito', { a, p, v }); }
          else { a.serie = 0; if (p && p.r < R * 3) p.stato = 2; g.ev('vuoto', { a }); }
        }
        if (a.piatti.length && a.piatti.every(p => p.stato === 1 || a.tl > p.tc + .75)) { if (a.piatti.some(p => p.stato !== 1)) a.serie = 0; a.piatti = []; a.tl = -.75; }
      },
      pilota(a) { for (const p of a.piatti) { if (p.stato) continue; if (p.e == null) p.e = a.errore() * 2.3; const u = a.tl - p.tc - p.e; if (u >= 0 && u < DT * 1.5) a.inp.act = 1; } }
    }
  };
  for (const k in EVENTI) EVENTI[k].id = k;
  function nuovaFreccia(a, g) { a.fase = 'mira'; a.tf = 0; a.f1 = a.rand() * TAU; a.f2 = a.rand() * TAU; a.sx = 9; a.sy = -1.15; a.sx0 = null; a.forzata = false; g.vento = Math.round((a.rand() * 4 - 2) * 10) / 10; }
  /* oggetto in volo, uguale per i tre lanci */
  function lancia(a, g, v, x, y) { v *= 1 + a.kit.braccio * .012; a.ogg = { x, y, vx: Math.cos(a.ang) * v, vy: Math.sin(a.ang) * v, t: 0 }; a.fase = 'lanciato'; a.tLancio = a.t; g.ev('lancio', { a }); }
  function volo(a, g, linea) {
    if (a.fase !== 'lanciato') return; const o = a.ogg; o.t += DT; o.x += o.vx * DT; o.y += o.vy * DT; o.vy -= G * DT; a.v *= 1 - 4 * DT; if (a.x < linea - .3) a.x += Math.min(a.v, 3) * DT * .5;
    if (o.y <= 0) { o.y = 0; a.fase = 'misurato'; g.ev('terra', { a, x: o.x }); g.esito(a, Math.max(0, o.x - linea), ''); }
  }

  const GIORNATE = [
    { id: 'aia', nome: 'Campo dell\'Aia', luce: 'Mattina in campagna', gare: ['cento', 'lungo', 'peso', 'alto'] },
    { id: 'porto', nome: 'Stadio del Porto', luce: 'Tramonto sul mare', gare: ['ostacoli', 'giavellotto', 'triplo', 'arco'] },
    { id: 'lampioni', nome: 'Arena dei Lampioni', luce: 'Notturna in città', gare: ['martello', 'piattello', 'asta', 'staffetta'] }
  ];
  const crea = (ev, opt) => EVENTI[ev].dist ? new Corsa(ev, opt) : new Concorso(ev, opt);
  const formato = (ev, m) => { const E = EVENTI[ev]; return m == null ? '-' : E.punti ? m + ' pt' : m.toFixed(2) + (E.basso ? ' s' : ' m'); };
  root.Sim = { DT, G, TAU, clamp, lerp, wrap, rng, EVENTI, GIORNATE, PUNTI, GETTONI, ALLENAMENTI, COSTO, LIVELLO_MAX, OST, CAMBIO, SALTO_OST, nuovoKit, crea, formato, Corsa, Concorso, Atleta };
})(typeof globalThis !== 'undefined' ? globalThis : this);
