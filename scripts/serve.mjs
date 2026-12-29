import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const port = Number(process.env.PORT || 8080);
const server = http.createServer(async (req, res) => { try { const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); const full = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`); if (!full.startsWith(root + path.sep) && full !== path.join(root, 'index.html')) throw new Error('Invalid path'); const info = await stat(full); if (!info.isFile()) throw new Error('Not found'); res.writeHead(200, { 'content-type': `${types[path.extname(full)] || 'application/octet-stream'}; charset=utf-8` }); res.end(await readFile(full)); } catch { res.writeHead(404); res.end('Not found'); } });
server.listen(port, () => console.log(`PathLab: http://localhost:${port}/`));
