// Preview your set on a board: npm run preview, then open the address it prints.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 5178;
const ROOT = path.resolve('.');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.css': 'text/css' };
// Only these folders are served. Each request is resolved (following links) and must land inside one.
const ALLOWED = ['preview', 'out', 'node_modules/three'];
const allowedDirs = () => ALLOWED.map((d) => { try { return fs.realpathSync(path.resolve(ROOT, d)); } catch { return null; } }).filter(Boolean);
const inside = (file, dir) => file === dir || file.startsWith(dir + path.sep);

http.createServer((req, res) => {
  let parsed, url;
  try { parsed = new URL(req.url, 'http://x'); url = decodeURIComponent(parsed.pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (url.includes('\0')) { res.writeHead(400); return res.end('Bad request'); }
  if (url === '/') { res.writeHead(302, { location: '/preview/' + parsed.search }); return res.end(); }
  if (url === '/sets.json') {
    const sets = fs.existsSync('out') ? fs.readdirSync('out').filter((d) => fs.existsSync(path.join('out', d, 'set.json'))).map((d) => JSON.parse(fs.readFileSync(path.join('out', d, 'set.json'), 'utf8'))) : [];
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify(sets));
  }
  let rel = url.replace(/^\/+/, '');
  if (rel.endsWith('/') || rel === 'preview') rel = rel.replace(/\/?$/, '/index.html');
  let file;
  try { file = fs.realpathSync(path.resolve(ROOT, rel)); } catch { file = null; }
  if (!file || !allowedDirs().some((d) => inside(file, d)) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}/  (Ctrl+C to stop)`));
