// Tiny local server for trying the frontend without touching the backend project.
//   - serves ./public
//   - forwards /api/* to the order service (default http://localhost:8080)
// Because the browser only ever talks to this server, the backend needs no CORS setup.
//
//   node dev-server.mjs                      -> http://localhost:5173, backend at localhost:8080
//   PORT=3000 BACKEND=http://localhost:9090 node dev-server.mjs
//
// Needs only Node 20 or newer. Nothing to install.

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 5173;
const BACKEND = new URL(process.env.BACKEND || 'http://localhost:8080');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function proxy(req, res) {
  const upstream = http.request(
    {
      protocol: BACKEND.protocol,
      hostname: BACKEND.hostname,
      port: BACKEND.port,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: BACKEND.host },
    },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on('error', () => {
    // The frontend shows its own "can't reach the kitchen" message for this.
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ errorMessage: `Can't reach the order service at ${BACKEND.origin}. Is it running?` }));
  });
  req.pipe(upstream);
}

async function serveStatic(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(path.join(ROOT, pathname === '/' ? 'index.html' : pathname));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error('not a file');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
}

http
  .createServer((req, res) => {
    if (req.url?.startsWith('/api/')) proxy(req, res);
    else serveStatic(req, res).catch(() => res.writeHead(500).end('Server error'));
  })
  .listen(PORT, () => {
    console.log(`Salami Sergeant Guiseppe's Pies  ->  http://localhost:${PORT}`);
    console.log(`Order service                    ->  ${BACKEND.origin}  (start the Spring Boot app first)`);
  });
