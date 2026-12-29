/* Il gioco si tiene in memoria tutti i suoi file, cosi' parte anche senza rete.
   A ogni modifica pubblicata va cambiata VERSIONE: chi l'ha installato riceve l'aggiornamento alla riapertura. */
const VERSIONE = 'scatto-matto-1';
const FILE = ['./', 'index.html', 'style.css', 'pixel.ttf', 'motore.js', 'sim.js', 'atleti.js', 'scena.js', 'disegno.js', 'audio.js', 'game.js', 'manifest.webmanifest', 'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/maschera-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('scatto-matto-') && k !== VERSIONE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSIONE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
