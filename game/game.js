/* SCATTO MATTO - il gioco: menu, meeting in tre giornate, turni tra piu' persone, record, installazione. La gara vera sta in sim.js */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), M = Motore, { EVENTI, GIORNATE, PUNTI, GETTONI, ALLENAMENTI, COSTO, LIVELLO_MAX } = Sim, F = Sim.formato, TUTTE = GIORNATE.flatMap(g => g.gare);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), stadioDi = ev => GIORNATE.find(g => g.gare.includes(ev));
  let store = {}; try { store = JSON.parse(localStorage.getItem('scatto-matto') || '{}'); } catch (e) { } const salva = () => { try { localStorage.setItem('scatto-matto', JSON.stringify(store)); } catch (e) { } };
  const cfg = Object.assign({ giocatori: 1, livello: 'Medio', nomi: [] }, store.cfg), NOMI = ['Rosso', 'Giallo', 'Blu', 'Verde'];
  const LIVELLI = { Facile: [.4, .3, .2, .1, 0], Medio: [.7, .58, .46, .34, .2], Tosto: [.97, .88, .78, .68, .56] }, PASSA = { Facile: [5, 5], Medio: [5, 4], Tosto: [4, 3] };
  /* ogni rivale ha le sue specialita' */
  const FORTE = [['cento', 'staffetta', 'ostacoli'], ['alto', 'asta', 'lungo'], ['arco', 'piattello', 'martello'], ['peso', 'giavellotto', 'martello'], ['triplo', 'ostacoli', 'lungo']];
  const RECORD = { cento: [9.92, 'Saetta'], lungo: [8.6, 'Pertica'], peso: [17.4, 'Macigno'], alto: [2.23, 'Pertica'], ostacoli: [12.05, 'Garretto'], giavellotto: [88.5, 'Macigno'], triplo: [17.1, 'Garretto'], arco: [56, 'Turbine'], martello: [75, 'Turbine'], piattello: [148, 'Turbine'], asta: [5.8, 'Pertica'], staffetta: [18.9, 'Saetta'] };
  const rec = ev => (store.rec && store.rec[ev]) || RECORD[ev];

  let g = null, demo = true, pausa = false, acc = 0, ultimoT = 0, T = 0, champ = null, inCorso = null, dopo = 0, modo = 'gara', podio = null, podioFine = null, soli = true, passi = {}, apertaDa = 0;
  const persone = () => inCorso ? inCorso.atleti.filter(a => a.human).length : 0;

  /* ------------------------------------------------ atleti */
  const nome = i => (cfg.nomi[i] || '').trim() || NOMI[i];
  const squadra = () => { const n = cfg.giocatori, S = LIVELLI[cfg.livello]; return Array.from({ length: 6 }, (_, i) => i < n ? { human: true, name: nome(i), look: i, skill: .5, kit: Sim.nuovoKit(), pts: 0, vinte: 0, gettoni: 3 } : { human: false, name: Atleti.RIVALI[i - n].nome, riv: i - n, skill: S[i - n], kit: Sim.nuovoKit(), pts: 0, vinte: 0, gettoni: 3 }); };
  const aspetto = L => L.map(a => a.human ? Atleti.CAST[a.look] : Atleti.RIVALI[a.riv]);
  const perSim = (L, ev) => L.map(a => ({ name: a.name, human: a.human, kit: a.kit, skill: a.human ? .5 : Sim.clamp(a.skill + (FORTE[a.riv].includes(ev) ? .1 : -.04), 0, 1) }));

  /* ------------------------------------------------ avvio delle gare */
  function dimostra(ev) { ev = ev || TUTTE[Math.random() * TUTTE.length | 0]; const L = Atleti.RIVALI.map((r, i) => ({ human: false, name: r.nome, riv: i, skill: .85 - i * .08, kit: Sim.nuovoKit() })); demo = true; modo = 'gara'; pausa = false; g = Sim.crea(ev, { demo: true, seed: Math.random() * 1e9, count: EVENTI[ev].dist ? 1.6 : undefined, atleti: perSim(L, ev) }); Disegno.prepara(stadioDi(ev).id, aspetto(L)); acc = 0; }
  /* Sul telefono c'e' un pad solo: nelle corse si parte uno alla volta. La simulazione e' deterministica, quindi chi ha gia'
     corso viene rifatto identico dai suoi comandi registrati e gli altri gli corrono davvero accanto. */
  function avvia(ev, L, fine) { inCorso = { ev, atleti: L, fine, seed: Math.random() * 1e9 >>> 0, nastri: {}, turno: 0, aTurni: M.aDito() && !!EVENTI[ev].dist && L.filter(a => a.human).length > 1 }; turno(); }
  function turno() {
    const C = inCorso, n = persone(), via = () => {
      const A = perSim(C.atleti, C.ev); if (C.aTurni) A.forEach((a, i) => { if (i < C.turno) a.replay = C.nastri[i]; else if (a.human && i > C.turno) a.assente = true; });
      g = Sim.crea(C.ev, { seed: C.seed, atleti: A, registra: C.aTurni }); Disegno.prepara(stadioDi(C.ev).id, aspetto(C.atleti)); demo = false; pausa = false; modo = 'gara'; dopo = 0; acc = 0; passi = {}; soli = n === 1 || C.aTurni; gioca(); if (EVENTI[C.ev].dist) Snd.play('posti');
    };
    if (C.aTurni) ui(`<h2 style="--c:${Atleti.CAST[C.turno].c}">Tocca a ${esc(C.atleti[C.turno].name)}</h2><p>${C.turno ? 'Passa il telefono. Accanto a te corre chi è già partito.' : 'Si corre uno alla volta: chi viene dopo troverà in pista chi ha già corso.'}</p><div class="row"><button class="go" id="ok">In pista</button></div>`), on('ok', via); else via();
  }
  function gioca() { $('ui').hidden = true; document.body.classList.add('gioco'); M.bloccati = false; M.svuota(); M.fit(); Snd.musica(EVENTI[inCorso.ev].dist ? 'sfida' : null); schermoAcceso(); if (document.activeElement) document.activeElement.blur(); }
  function finita() {
    const C = inCorso; if (C.aTurni) { C.nastri[C.turno] = g.atleti[C.turno].nastro; if (++C.turno < persone()) return turno(); }
    C.fine(g.classifica().map(a => ({ i: a.i, mark: a.mark })));
  }

  /* ------------------------------------------------ eventi di gara */
  function eventi() {
    for (const e of g.events) {
      Disegno.evento(e, g, demo); if (demo) continue; const a = e.a, me = a && a.human && !a.replay;
      if (['pronti', 'via', 'ostacolo', 'arrivo', 'sabbia', 'tappeto', 'terra', 'asticella', 'misura', 'nullo'].includes(e.type) || me) Snd.play(e.type); if (e.type === 'tocca') M.svuota(); if (e.type === 'colpito' && me && navigator.vibrate) navigator.vibrate(20);
      if (me && (e.type === 'misura' || e.type === 'arrivo')) { const v = e.type === 'arrivo' ? a.tempo : e.mark, R = rec(g.id); if (g.ev_.basso ? v < R[0] : v > R[0]) { (store.rec = store.rec || {})[g.id] = [v, a.name]; salva(); Snd.play('record'); Disegno.scritta('Nuovo record!', Disegno.oro, 3, 2.2, 116); Disegno.coriandoli(80); } }
    }
  }
  function rumori() { for (const a of g.atleti) if (a.human && !a.assente && !a.replay && a.v > .8 && !a.y && !a.ogg) { const k = a.strada / 2.25 | 0; if (k !== passi[a.i]) { passi[a.i] = k; Snd.play('passo'); } } Snd.tifo(Disegno.tifo); }

  /* ------------------------------------------------ ciclo: passo fisso come in Indy Sullivan */
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (t - ultimoT) / 1000 || 0); ultimoT = t; T += pausa ? 0 : dt; M.gamepad(); if (!g) return;
    if (modo === 'podio') { Disegno.podio(podio, T, dt); M.mostra(); if (podioFine && (dopo += dt) > 6) podioFine(); return; }
    if (!pausa) {
      acc += dt; let n = 0; while (acc >= Sim.DT && n++ < 7) {
        acc -= Sim.DT; if (!demo) { if (g.dist) { for (const a of g.atleti) if (a.human && !a.replay && !a.assente) g.setInput(a.i, M.leggi(a.i, soli, M.aDito())); } else if (g.att && g.att.human) g.setInput(g.att.i, M.leggi(g.att.i, soli, true)); }
        g.step(); eventi(); if (g.over) break;
      } if (n > 7) acc = 0; if (!demo) rumori();
    }
    const R = rec(g.id); Disegno.gara(g, T, pausa ? 0 : dt, { demo, rec: g.ev_.punti ? '' + R[0] : R[0].toFixed(2), recV: R[0], recN: R[1].slice(0, 12), piu: persone() > 1, margine: M.aDito() && !demo && innerWidth > innerHeight ? 38 : 0 });
    if (pausa) { M.velo(0, 0, M.W, M.H, M.rgb(16, 16, 32), .6); M.centro('Pausa', 92, Disegno.oro, 4); } M.mostra();
    if (g.over && !pausa) { dopo += dt; if (demo) { if (dopo > 1.5) { dopo = 0; dimostra($('ui').dataset.prova || null); } } else if (dopo > (g.dist ? 1.6 : .1) && $('ui').hidden) { document.body.classList.remove('gioco'); finita(); } }
  }
  function mettiPausa(v) { if (demo || !$('ui').hidden || modo !== 'gara') return; pausa = v == null ? !pausa : v; if (pausa) { ui(`<h2>Pausa</h2><p>${EVENTI[g.id].nome}. ${COME[g.id]()}</p><div class="row"><button class="go" id="ok">Riprendi</button><button class="opt" id="quit">Abbandona</button></div>`); on('ok', () => { pausa = false; gioca(); }); on('quit', () => { pausa = false; titolo(); }); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) mettiPausa(true); }); $('pausa').onclick = () => mettiPausa();
  const scriviAudio = () => $('audio').textContent = Snd.muto ? 'Audio no' : 'Audio sì'; scriviAudio(); $('audio').onclick = () => { Snd.init(); Snd.toggle(); scriviAudio(); $('audio').blur(); };
  addEventListener('pointerdown', () => { Snd.init(); if (podioFine && dopo > 1.2) podioFine(); }, true);
  M.suPremuto = (c, e) => {
    Snd.init(); const giu = !$('ui').hidden; if (modo === 'podio' && podioFine) { if (dopo > 1.2) podioFine(); return; } if (!giu) { if (c === 'Escape' || c === 'KeyP') return mettiPausa(true); if (!g.dist && g.chiuso && !demo && g.pausa > .1 && g.pausa < (g.D.attesa || 2.2) - .9 && ['Enter', 'Space', 'ArrowUp', 'KeyW', 'KeyI', 'KeyG', 'Pad', 'Tocco'].includes(c)) g.pausa = .05; return; }
    if (['Enter', 'Space', 'Pad'].includes(c) && performance.now() - apertaDa > 650 && !(document.activeElement && ['BUTTON', 'INPUT'].includes(document.activeElement.tagName))) { const b = $('ui').querySelector('.go'); if (b) { if (e) e.preventDefault(); b.click(); } }
  };
  let sveglia = null; async function schermoAcceso() { try { if (!sveglia && navigator.wakeLock) { sveglia = await navigator.wakeLock.request('screen'); sveglia.addEventListener('release', () => sveglia = null); } } catch (e) { } }

  /* ------------------------------------------------ istruzioni, con i tasti giusti per chi gioca */
  const dito = () => M.aDito(), corri = () => dito() ? '<b>sfrega</b> il dito sul pad' : 'martella i <b>due tasti</b> alternandoli', az = () => dito() ? '<b>tocca</b> a destra, in alto o in basso' : 'premi <b>azione</b>', tieni = () => dito() ? '<b>tieni premuto</b> a destra' : 'tieni premuto <b>azione</b>';
  const COME = {
    cento: () => `Allo sparo ${corri()} più in fretta che puoi. Negli ultimi due metri ${az()}: ti tuffi sul traguardo. Chi si muove prima dello sparo resta fermo sui blocchi.`,
    lungo: () => `Prendi velocità: ${corri()}. Poco prima della linea rossa ${tieni()}: l'ago sale. Lascia vicino ai <b>45°</b>. Un altro colpo appena prima della sabbia chiude il salto.`,
    peso: () => `Carica: ${corri()}. Quando sei al massimo ${tieni()}: l'ago va su e giù. Lascia vicino ai <b>41°</b>.`,
    alto: () => `Rincorsa: ${corri()}. A circa due passi dall'asticella ${az()} per staccare, e ancora nel punto più alto per inarcarti. Tre errori e sei fuori.`,
    ostacoli: () => `${dito() ? 'Sfrega' : 'Martella'} per correre e ${az()} poco prima di ogni ostacolo. Se lo colpisci perdi metà della velocità.`,
    giavellotto: () => `Prendi velocità: ${corri()}. Prima della linea ${tieni()} e lascia intorno ai <b>37°</b>. Il giavellotto vola teso: più in alto non conviene.`,
    triplo: () => `Rincorsa e primo stacco come nel lungo, ma intorno ai <b>30°</b>. Poi ${az()} <b>a tempo</b>, proprio quando il piede tocca terra: due volte.`,
    arco: () => `Sei frecce. Quando il mirino passa sul punto giusto ${tieni()}: si blocca e comincia a salire. Lascia al centro. Il <b>vento</b> sposta la freccia: mira un po' dalla parte opposta.`,
    martello: () => `Gira sempre più forte: ${corri()}. Poi ${az()} quando la lancetta passa nello <b>spicchio verde</b>. Fuori dallo spicchio finisce in rete, e dopo dieci secondi arriva il capogiro.`,
    piattello: () => `Il piattello attraversa l'anello: ${az()} quando è <b>al centro</b>. Dal quinto lancio partono in due. Un colpo per volta, sedici bersagli.`,
    asta: () => `Rincorsa: ${corri()}. Alla scritta «Punta!» ${tieni()}: l'asta si piega. Lascia quando l'indicatore è nel <b>verde</b>. Tre errori e sei fuori.`,
    staffetta: () => `Quattro frazioni. ${dito() ? 'Sfrega' : 'Martella'} e ${az()} per passare il testimone <b>sulla riga bianca</b> della zona verde. Se esci dalla zona, cade.`
  };
  const tasti = () => dito() ? '' : `<p class="keys">${Array.from({ length: cfg.giocatori }, (_, i) => `<span style="--c:${Atleti.CAST[i].c}">${esc(nome(i))} ${M.SET[i].txt[0].split(' ').map(k => `<kbd>${k}</kbd>`).join(' ')} azione <kbd>${M.SET[i].txt[1]}</kbd>${cfg.giocatori === 1 ? ' o <kbd>Spazio</kbd>' : ''}</span>`).join('')}</p>`;

  /* ------------------------------------------------ schermate */
  function ui(html, cls = '', prova = '') { const u = $('ui'); u.className = cls; u.dataset.prova = prova; u.innerHTML = `<div class="panel">${html}</div>`; u.hidden = false; u.scrollTop = 0; document.body.classList.remove('gioco'); M.bloccati = true; apertaDa = performance.now(); }
  const on = (id, f) => { $(id).onclick = () => { Snd.init(); Snd.play('click'); f(); }; };
  const opts = (k, L) => L.map((v, i) => `<button class="opt" data-k="${k}" data-i="${i}" aria-pressed="${cfg[k] === v}">${v}</button>`).join('');
  let invito = null; const installata = () => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone, iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; const b = $('goI'); if (b) b.hidden = false; }); addEventListener('appinstalled', () => { invito = null; const b = $('goI'); if (b) b.hidden = true; });

  function titolo() {
    champ = null; inCorso = null; podio = null; Snd.musica('titolo'); const L = { giocatori: [1, 2, 3, 4], livello: ['Facile', 'Medio', 'Tosto'] };
    ui(`<h1>Scatto Matto</h1><p>Dodici gare di atletica, tre stadi, un solo meeting.</p>
      <div class="row"><span>Giocatori</span>${opts('giocatori', L.giocatori)}</div>
      <div class="row nomi">${Array.from({ length: cfg.giocatori }, (_, i) => `<label style="--c:${Atleti.CAST[i].c}"><input id="n${i}" maxlength="9" autocomplete="off" spellcheck="false" aria-label="Nome del giocatore ${i + 1}" placeholder="${NOMI[i]}" value="${esc(cfg.nomi[i] || '')}"></label>`).join('')}</div>
      <div class="row"><span>Rivali</span>${opts('livello', L.livello)}</div>${tasti()}${dito() && cfg.giocatori > 1 ? '<p>Con un solo schermo si gareggia a turno, passandosi il telefono.</p>' : ''}
      <div class="row"><button class="go" id="goC">Meeting</button><button class="go alt" id="goS">Gara singola</button>${store.champ ? '<button class="opt" id="goR">Continua</button>' : ''}</div>
      <div class="row ultimo"><button class="opt" id="goH">Come si gioca</button><button class="opt" id="goQ">Record</button><button class="opt" id="goI" ${invito || iOS && !installata() ? '' : 'hidden'}>Installa</button></div>`, 'title');
    $('ui').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { cfg[b.dataset.k] = L[b.dataset.k][b.dataset.i]; store.cfg = cfg; salva(); Snd.init(); Snd.play('click'); titolo(); });
    for (let i = 0; i < cfg.giocatori; i++) $('n' + i).oninput = e => { cfg.nomi[i] = e.target.value; store.cfg = cfg; salva(); };
    on('goC', nuovoMeeting); on('goS', scegli); on('goH', aiuto); on('goQ', primati); on('goI', installa); if (store.champ) on('goR', () => { champ = store.champ; champ.gara ? prova() : giornata(); });
    if (!g || !demo || modo !== 'gara') dimostra();
  }
  async function installa() { if (invito) { const e = invito; e.prompt(); await e.userChoice; invito = null; return titolo(); } ui('<h2>Installa il gioco</h2><p>Su iPhone e iPad: apri la pagina in <b>Safari</b>, tocca <b>Condividi</b> e poi <b>Aggiungi a schermata Home</b>. Da lì parte a tutto schermo e funziona anche senza rete.</p><div class="row"><button class="go" id="ok">Ho capito</button></div>'); on('ok', titolo); }
  function aiuto() {
    ui(`<h2>Come si gioca</h2>${dito() ? '<p><b>Correre:</b> muovi un dito avanti e indietro sul pad a sinistra, il più in fretta possibile.</p><p><b>Saltare, lanciare, tirare:</b> premi a destra dello schermo, <b>in alto</b> o <b>in basso</b>: vale lo stesso. In salti e lanci tieni premuto per scegliere l\'angolo e lascia per staccare.</p>' : '<p><b>Correre:</b> alterna i due tasti il più in fretta possibile. Ripetere sempre lo stesso vale meno della metà.</p><p><b>Azione:</b> salta, lancia, tira. In salti e lanci tieni premuto per scegliere l\'angolo e lascia per staccare.</p>' + tasti()}
      <p><b>Meeting:</b> tre giornate da quattro gare, punti 10, 7, 5, 3, 2, 1. Tra una giornata e l'altra i gettoni si spendono in allenamento. Da soli bisogna restare in alto in classifica per passare il turno, con un ripescaggio a disposizione.</p>
      <p><b>In compagnia:</b> fino a quattro sullo stesso dispositivo, con tastiera o gamepad (<kbd>X</kbd> <kbd>B</kbd> per correre, <kbd>A</kbd> azione). Sul telefono si gioca a turno.</p><div class="row"><button class="go" id="ok">Indietro</button></div>`); on('ok', titolo);
  }
  function primati() { ui(`<h2>Record</h2><div class="due">${GIORNATE.flatMap(d => d.gare).map(ev => `<div class="voce"><span>${EVENTI[ev].nome}</span><b>${F(ev, rec(ev)[0])}</b><small>${esc(rec(ev)[1])}</small></div>`).join('')}</div><div class="row"><button class="go" id="ok">Indietro</button>${store.rec ? '<button class="opt" id="zero">Azzera</button>' : ''}</div>`); on('ok', titolo); if (store.rec) on('zero', () => { delete store.rec; salva(); primati(); }); }
  function scegli() { ui(`<h2>Scegli la gara</h2><div class="shop">${TUTTE.map(ev => `<button id="e_${ev}"><b>${EVENTI[ev].nome}</b><small>Record ${F(ev, rec(ev)[0])}</small></button>`).join('')}</div><div class="row"><button class="opt" id="quit">Indietro</button></div>`); TUTTE.forEach(ev => on('e_' + ev, () => singola(ev))); on('quit', titolo); }
  function singola(ev) {
    const via = () => { const L = squadra(); avvia(ev, L, R => { ui(`<h2>${testata(L, R)}</h2>${tabella(ev, L, R)}<div class="row"><button class="go" id="ok">Rivincita</button><button class="opt" id="altra">Altra gara</button><button class="opt" id="quit">Menu</button></div>`); Snd.musica('calma'); Snd.play(L[R[0].i].human ? 'vittoria' : 'misura'); on('ok', via); on('altra', () => { dimostra(); scegli(); }); on('quit', titolo); }); };
    presenta(ev, 'Gara singola', via, scegli);
  }
  function presenta(ev, sopra, via, indietro) { const d = stadioDi(ev); dimostra(ev); Snd.musica('calma'); ui(`<small class="sopra">${sopra} · ${d.nome}</small><h2>${EVENTI[ev].nome}</h2><p>${COME[ev]()}</p>${tasti()}<p class="tenue">Record: ${F(ev, rec(ev)[0])}, ${esc(rec(ev)[1])}</p><div class="row"><button class="go" id="ok">In pista</button><button class="opt" id="quit">${indietro === titolo ? 'Menu' : 'Indietro'}</button></div>`, 'basso', ev); on('ok', via); on('quit', indietro); }
  const testata = (L, R) => { const w = L[R[0].i]; return w.human ? (L.filter(a => a.human).length > 1 ? 'Vince ' + esc(w.name) + '!' : 'Vittoria!') : 'Ordine d\'arrivo'; };
  const riga = (L, i) => `<td><i style="--c:${aspetto(L)[i].c}"></i>${esc(L[i].name)}</td>`;
  const tabella = (ev, L, R, premi) => `<table>${R.map((r, k) => `<tr class="${L[r.i].human ? 'me' : ''}"><td>${k + 1}</td>${riga(L, r.i)}<td>${r.mark == null ? 'senza misura' : F(ev, r.mark)}</td>${premi ? `<td>+${premi[k]}</td>` : ''}</tr>`).join('')}</table>`;

  /* ------------------------------------------------ meeting */
  function nuovoMeeting() { champ = { giorno: 0, gara: 0, atleti: squadra(), ripescaggio: 1, livello: cfg.livello, n: cfg.giocatori }; giornata(); }
  const custodisci = () => { store.champ = champ; salva(); };
  function giornata() { champ.gara = 0; if (!champ.foto || champ.foto.giorno !== champ.giorno) champ.foto = { giorno: champ.giorno, atleti: JSON.parse(JSON.stringify(champ.atleti)) }; cfg.giocatori = champ.n; custodisci(); allenamento(); }
  function allenamento(k = 0) {
    const hs = champ.atleti.filter(a => a.human), a = hs[k], d = GIORNATE[champ.giorno]; if (!a) { champ.atleti.filter(q => !q.human).forEach(q => { while (q.gettoni >= COSTO) { const L = ALLENAMENTI.filter(u => q.kit[u.id] < LIVELLO_MAX); if (!L.length) break; q.kit[L[Math.random() * L.length | 0].id]++; q.gettoni -= COSTO; } }); return prova(); }
    Snd.musica('calma'); const disegna = () => {
      ui(`<div class="row testa"><h2>Allenamento${hs.length > 1 ? ' di ' + esc(a.name) : ''}</h2><span class="cash">${a.gettoni} gettoni</span></div><p>Giornata ${champ.giorno + 1} di 3: ${d.nome}, ${d.luce.toLowerCase()}. ${d.gare.map(e => EVENTI[e].nome).join(', ')}.</p>
        <div class="shop quattro">${ALLENAMENTI.map(u => { const v = a.kit[u.id], pieno = v >= LIVELLO_MAX; return `<button id="u_${u.id}" ${pieno || a.gettoni < COSTO ? 'disabled' : ''}><b><span>${u.nome}</span><span>${pieno ? 'max' : COSTO}</span></b><small>${u.info}</small><span class="pips">${Array.from({ length: LIVELLO_MAX }, (_, i) => `<i class="${i < v ? 'y' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div>
        <div class="row"><button class="go" id="ok">${k + 1 < hs.length ? 'Tocca a ' + esc(hs[k + 1].name) : 'Alle gare'}</button><button class="opt" id="quit">Menu</button></div>`);
      ALLENAMENTI.forEach(u => $('u_' + u.id).onclick = () => { a.gettoni -= COSTO; a.kit[u.id]++; Snd.play('soldi'); custodisci(); disegna(); }); on('ok', () => allenamento(k + 1)); on('quit', titolo);
    }; disegna();
  }
  function prova() {
    custodisci(); const d = GIORNATE[champ.giorno], ev = d.gare[champ.gara]; presenta(ev, `Giornata ${champ.giorno + 1}, gara ${champ.gara + 1} di 4`, () => avvia(ev, champ.atleti, R => {
      R.forEach((r, k) => { const a = champ.atleti[r.i]; r.p = r.mark == null ? 0 : PUNTI[k]; a.pts += r.p; a.gettoni += GETTONI[k]; if (!k) a.vinte++; }); champ.gara++; if (champ.gara < 4) custodisci();
      ui(`<h2>${testata(champ.atleti, R)}</h2>${tabella(ev, champ.atleti, R, R.map(r => r.p))}<div class="row"><button class="go" id="ok">Avanti</button></div>`); Snd.musica('calma'); Snd.play(champ.atleti[R[0].i].human ? 'vittoria' : 'misura'); on('ok', classifica);
    }), titolo);
  }
  const generale = () => champ.atleti.map((a, i) => ({ a, i })).sort((p, q) => q.a.pts - p.a.pts || q.a.vinte - p.a.vinte || p.i - q.i);
  function classifica() {
    const G = generale(), fineG = champ.gara >= 4, ultima = champ.giorno === 2, tab = `<table>${G.map((q, k) => `<tr class="${q.a.human ? 'me' : ''}"><td>${k + 1}</td>${riga(champ.atleti, q.i)}<td>${q.a.vinte} vitt.</td><td>${q.a.pts} pt</td></tr>`).join('')}</table>`;
    if (!fineG) { ui(`<h2>Classifica</h2>${tab}<div class="row"><button class="go" id="ok">Prossima gara</button><button class="opt" id="quit">Menu</button></div>`); on('ok', prova); on('quit', titolo); return; }
    if (ultima) return premiazione(G, tab);
    const serve = (PASSA[champ.livello] || PASSA.Medio)[champ.giorno], pos = G.findIndex(q => q.a.human) + 1, solo = champ.n === 1, passa = !solo || pos <= serve;
    const avanti = () => { champ.giorno++; giornata(); };
    if (passa) { ui(`<h2>Fine giornata ${champ.giorno + 1}</h2>${solo ? `<p>Passano i primi ${serve}: sei ${pos}°, si va avanti.</p>` : ''}${tab}<div class="row"><button class="go" id="ok">${GIORNATE[champ.giorno + 1].nome}</button></div>`); Snd.play('vittoria'); on('ok', avanti); }
    else if (champ.ripescaggio) { ui(`<h2>Ripescaggio</h2><p>Passano i primi ${serve} e sei ${pos}°. Hai un solo ripescaggio: la giornata si rifà da capo.</p>${tab}<div class="row"><button class="go" id="ok">Riprova la giornata</button><button class="opt" id="quit">Menu</button></div>`); Snd.play('fuori'); const f = () => { champ.ripescaggio = 0; champ.atleti = JSON.parse(JSON.stringify(champ.foto.atleti)); giornata(); }; champ.gara = 0; on('ok', f); on('quit', () => { champ.ripescaggio = 0; champ.atleti = champ.foto.atleti; custodisci(); titolo(); }); }
    else { delete store.champ; salva(); ui(`<h2>Fuori dal meeting</h2><p>Passano i primi ${serve} e sei ${pos}°. Il pubblico ti applaude lo stesso.</p>${tab}<div class="row"><button class="go" id="ok">Nuovo meeting</button><button class="opt" id="quit">Menu</button></div>`); Snd.play('fuori'); on('ok', nuovoMeeting); on('quit', titolo); }
  }
  function premiazione(G, tab) {
    const w = G[0].a; delete store.champ; salva(); Disegno.prepara('lampioni', aspetto(champ.atleti)); podio = G.slice(0, 3).map(q => ({ i: q.i, name: q.a.name, human: q.a.human })); modo = 'podio'; Snd.musica('titolo'); Snd.play('vittoria'); $('ui').hidden = true; dopo = 0; podioFine = () => { podioFine = null;
    ui(`<h2>${w.human ? 'Vince ' + esc(w.name) + '!' : 'Vince ' + esc(w.name)}</h2><p>${w.human ? 'Il meeting è tuo: giro d\'onore sotto i lampioni.' : 'Il meeting finisce qui. La rivincita è a un pulsante di distanza.'}</p>${tab}<div class="row"><button class="go" id="ok">Nuovo meeting</button><button class="opt" id="quit">Menu</button></div>`, 'basso'); on('ok', () => { modo = 'gara'; dimostra(); nuovoMeeting(); }); on('quit', () => { modo = 'gara'; titolo(); }); };
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.SCATTO = { get g() { return g; }, get demo() { return demo; }, get champ() { return champ; }, set champ(v) { champ = v; }, get store() { return store; }, get inCorso() { return inCorso; }, get podio() { return podio; }, cfg, singola, titolo, classifica, prova, avvia, squadra };   // comodo per i test
  M.fit(); titolo(); requestAnimationFrame(frame);
})();
