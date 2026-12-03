#!/usr/bin/env node
/* Run The Pub: a local static server for play and for the browser check.
 *
 *   node bar/test/serve.mjs [port]      then open http://localhost:8790/bar/ (?debug for the frame rate)
 *
 * Phase 1 has no server code: the bar is kept on the device. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };

export function serve(port = 0) {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost');
    let file = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(port, () => ok({ server, port: server.address().port, close: () => new Promise(r => server.close(r)) })));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  serve(+process.argv[2] || 8790).then(s => console.log('Run The Pub at http://localhost:' + s.port + '/bar/  (?debug for the frame rate)'));
}
