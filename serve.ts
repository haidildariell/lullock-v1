// Lullock — serve.ts (Node 22, standard library only)
// A tiny static file server for local testing: serves game/ on port 8080.
//   node serve.ts
// then open http://localhost:8080/ (or ?shot=start&seed=1 for a staged shot).

import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const port = 8080;

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((request, response) => {
  const rawPath = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const safePath = normalize(join(root, rawPath === '/' ? 'index.html' : rawPath));
  if (!safePath.startsWith(root)) {
    response.writeHead(403);
    response.end('forbidden');
    return;
  }
  let body: Buffer;
  try {
    const stat = statSync(safePath);
    if (!stat.isFile()) throw new Error('not a file');
    body = readFileSync(safePath);
  } catch {
    response.writeHead(404);
    response.end('not found');
    return;
  }
  const ext = safePath.slice(safePath.lastIndexOf('.'));
  response.writeHead(200, { 'content-type': types[ext] ?? 'application/octet-stream' });
  response.end(body);
});

server.listen(port, () => {
  console.log(`Lullock serves game/ at http://localhost:${port}/`);
});
