# Scatto Matto

Dodici gare di atletica in pixel art, da soli o in compagnia: da 1 a 4 persone sullo stesso dispositivo. Si installa su telefono e computer e funziona senza rete.

![anteprima](docs/anteprima.png)

## Giocare

Serve solo un browser: `node tools/server.js`, poi apri `http://localhost:8000`.

| | Correre (alternando) | Azione |
|---|---|---|
| Giocatore 1 | ← → | ↑ (da soli anche Spazio o Invio) |
| Giocatore 2 | A D | W |
| Giocatore 3 | J L | I |
| Giocatore 4 | V N | G (oppure 4 6 e 8 del tastierino) |
| Gamepad | X B, o croce ← → | A, o i grilletti |
| Telefono | sfregare un dito sul pad a sinistra | premere a destra, in alto o in basso |

`P` o `Esc` mette in pausa. Da soli valgono tutti i tasti.

- **Meeting**: tre giornate da quattro gare contro cinque rivali (o meno, in compagnia), ognuno con le sue specialità.
  - Campo dell'Aia: 100 metri, lungo, peso, alto.
  - Stadio del Porto: 110 ostacoli, giavellotto, triplo, arco.
  - Arena dei Lampioni: martello, piattello, asta, staffetta 4x50.
- **Passaggio del turno**: da soli bisogna restare in alto in classifica a fine giornata. C'è un ripescaggio. In compagnia non viene eliminato nessuno.
- **Allenamento**: tra una giornata e l'altra i gettoni si spendono in Scatto, Molla, Braccio e Mira.
- **Gara singola** e **record**, salvati sul dispositivo. Un meeting interrotto si riprende con «Continua».

## In più persone

Il motore è quello di [Indy Sullivan 500](https://github.com/g95g95/indy-sullivan-maltignani): passo fisso a 60 al secondo, casualità con seme, `setInput(i, ...)` per ogni giocatore, tutti sullo stesso dispositivo. Non è un gioco in rete.

- Con tastiera e gamepad le corse si fanno tutti insieme; salti, lanci e tiri uno alla volta.
- Sul telefono c'è un pad solo, quindi anche le corse si fanno a turno. La simulazione è deterministica: chi ha già corso viene rifatto identico dai comandi registrati, e gli altri lo trovano davvero in pista accanto a loro.

## Installare

Il gioco è una PWA: una volta pubblicato su un indirizzo `https`, su Android e computer compare il pulsante **Installa** nel menu; su iPhone si usa Condividi, poi Aggiungi a schermata Home. A ogni modifica pubblicata va cambiata `VERSIONE` in `game/sw.js`.

## Com'è fatto

| File | Contenuto |
|---|---|
| `game/sim.js` | Le dodici gare: fisica, regole, rivali. Senza grafica, gira anche in Node. |
| `game/motore.js` | Schermo a 384x216 pixel, carattere, comandi (tastiera divisa, gamepad, tocco). |
| `game/atleti.js` | I personaggi: scheletri posati e ridotti a pixel a ogni fotogramma. |
| `game/scena.js` | I tre stadi, dipinti all'avvio. |
| `game/disegno.js` | Disegno delle gare e particelle. |
| `game/audio.js` | Suoni e musica sintetizzati. |
| `game/game.js` | Menu, meeting, turni, record, installazione. |
| `tests/` | `node tests/sim.test.js` senza grafica; `node tests/browser.js` partite vere con Playwright. |
| `tools/` | `server.js` per le prove, `icone.js` per rifare icone e anteprima. |

Nome, personaggi, grafica, testi, musica e codice sono originali. Le discipline sono quelle dell'atletica vera.
