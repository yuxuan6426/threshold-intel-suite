import { createServer } from 'node:http';
import { readPublicFile } from '../src/kernel/manifest-guard.mjs';
import { staticFiles } from './public-files.mjs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.env.PORT || 4173);

createServer(async (req, res) => {
  try {
    const path = (req.url || '/').split('?')[0];
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!staticFiles.includes(file)) return res.writeHead(404).end('Not Found');
    const bytes = await readPublicFile(dist, file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(bytes);
  } catch {
    res.writeHead(404).end('Not Found (run npm run build first)');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Preview running at http://127.0.0.1:${port}/`);
});
