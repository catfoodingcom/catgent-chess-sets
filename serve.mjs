// Preview your set on a board: npm run preview, then open the address it prints.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 5178;
const ROOT = path.resolve('.');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.css': 'text/css' };
const ALLOWED = ['preview/', 'out/', 'node_modules/three/'];

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url === '/') { res.writeHead(302, { location: '/preview/' }); return res.end(); }
  if (url === '/sets.json') {
    const sets = fs.existsSync('out') ? fs.readdirSync('out').filter((d) => fs.existsSync(path.join('out', d, 'set.json'))).map((d) => JSON.parse(fs.readFileSync(path.join('out', d, 'set.json'), 'utf8'))) : [];
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(sets));
  }
  let rel = url.replace(/^\/+/, '');
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || !ALLOWED.some((a) => rel.startsWith(a)) || !fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}/  (Ctrl+C to stop)`));
