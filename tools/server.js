// piccolo server per le prove: node tools/server.js [porta]
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../game');
const T = { '.html': 'text/html; charset=utf-8', '.ttf': 'font/ttf', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, path.normalize(u === '/' ? '/index.html' : u)); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(d); }); });
if (require.main === module) srv.listen(+process.argv[2] || 8000, () => console.log('http://localhost:' + srv.address().port)); module.exports = srv;
