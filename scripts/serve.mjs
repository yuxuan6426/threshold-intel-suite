import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.env.PORT || 4173);

createServer(async (req, res) => {
  try {
    const reqPath = normalize((req.url || '/').split('?')[0]).replace(/^(\.\.[\/\\])+/u, '');
    const rel = reqPath === '/' || reqPath === '\\' ? 'index.html' : reqPath.replace(/^[\/\\]+/u, '');
    const file = join(dist, rel);
    if (!file.startsWith(dist)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(bytes);
  } catch {
    res.writeHead(404).end('Not Found (run npm run build first)');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Preview running at http://127.0.0.1:${port}/`);
});
