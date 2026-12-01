/* Runs: static site (copy of the project with SB.API set) :8080, Worker :9102, fake GitHub/e-mail :9101, control API :9103 */
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
import worker from '../src/index.js'; import { createKV, createFakeGitHub, startWorker, baseEnv } from './fakes.mjs';
const SRC = new URL('../../', import.meta.url).pathname.replace(/\/$/, ''), SITE = '/tmp/sb-e2e-site';
execSync(`rm -rf ${SITE} && cp -r ${SRC} ${SITE} && rm -rf ${SITE}/worker`);
const cfg = SITE + '/assets/js/config.js'; fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace("SB.API='';", "SB.API='http://localhost:9102';"));
const kv = createKV(), gh = createFakeGitHub({ owner: 'me', repo: 'portfolio', projectDir: SRC });
const env = baseEnv({ kv, ghPort: 9101, workerPort: 9102, adminOrigin: 'http://localhost:8080', adminUrl: 'http://localhost:8080/admin' });
await gh.listen(9101); await startWorker(worker, env, 9102).listen();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(f)); }).listen(8080);
http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); res.setHeader('Content-Type', 'application/json');
  if (u.pathname === '/outbox') return res.end(JSON.stringify(gh.state.outbox));
  if (u.pathname === '/file') { const f = gh.state.files()[u.searchParams.get('path')]; return res.end(JSON.stringify({ exists: !!f, text: f && f.toString('utf8').slice(0, 200000), size: f && f.length })); }
  if (u.pathname === '/commits') return res.end(JSON.stringify(gh.state.commits));
  if (u.pathname === '/sync') { /* copy repo files into the static site so the public pages can be checked after publishing */ for (const [p, b] of Object.entries(gh.state.files())) { fs.mkdirSync(path.dirname(path.join(SITE, p)), { recursive: true }); fs.writeFileSync(path.join(SITE, p), b); } return res.end('{"ok":true}'); }
  if (u.pathname === '/flag') { gh.state[u.searchParams.get('k')] = u.searchParams.get('v') === '1'; return res.end('{"ok":true}'); }
  res.end('{}'); }).listen(9103);
console.log('READY');
