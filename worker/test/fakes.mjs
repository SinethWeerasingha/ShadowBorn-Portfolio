/* Local test rig: in-memory KV, fake GitHub (OAuth + REST + git-data) and fake e-mail provider, plus an HTTP adapter for the Worker. */
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export function createKV() {
  const m = new Map();
  return {
    m,
    async get(k) { const e = m.get(k); if (!e) return null; if (e.exp && Date.now() > e.exp) { m.delete(k); return null; } return e.v; },
    async put(k, v, o = {}) { m.set(k, { v: String(v), exp: o.expirationTtl ? Date.now() + o.expirationTtl * 1000 : 0 }); },
    async delete(k) { m.delete(k); },
  };
}
const sha = s => crypto.createHash('sha1').update(s).digest('hex');
const body = req => new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c).toString() || '{}')); });

export function createFakeGitHub({ owner, repo, projectDir, ownerId = '111', strangerId = '999' }) {
  const state = { canPush: true, outbox: [], nextCode: 'OWNERCODE', commits: [], failNextCommit: false };
  const blobs = new Map(), trees = new Map(), commits = new Map(); let ref;
  // seed the repository with the real data files + a few assets
  const seed = {};
  for (const f of fs.readdirSync(path.join(projectDir, 'data'))) seed['data/' + f] = fs.readFileSync(path.join(projectDir, 'data', f));
  seed['assets/img/portrait.jpg'] = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3]);
  seed['assets/img/unused.png'] = Buffer.from([0x89, 0x50, 0x4E, 0x47, 9, 9]);
  const mkTree = files => { const id = sha('tree' + Math.random()); trees.set(id, files); return id; };
  const mkCommit = (tree, parents, message) => { const id = sha('c' + Math.random()); commits.set(id, { tree, parents, message, date: new Date().toISOString() }); state.commits.unshift({ id, message }); return id; };
  ref = mkCommit(mkTree(seed), [], 'initial');
  const files = () => trees.get(commits.get(ref).tree);
  state.files = files;
  const R = `/repos/${owner}/${repo}`;
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), p = u.pathname, send = (s, o, h = {}) => { res.writeHead(s, { 'Content-Type': 'application/json', ...h }); res.end(JSON.stringify(o)); };
    try {
      if (p === '/login/oauth/authorize') { const back = u.searchParams.get('redirect_uri') + `?code=${state.nextCode}&state=${u.searchParams.get('state')}`; res.writeHead(302, { Location: back }); return res.end(); }
      if (p === '/login/oauth/access_token') { const b = JSON.parse(await body(req)); return b.code === 'OWNERCODE' ? send(200, { access_token: 'tok-owner' }) : b.code === 'STRANGERCODE' ? send(200, { access_token: 'tok-stranger' }) : send(200, { error: 'bad_verification_code' }); }
      if (p === '/user') { const t = (req.headers.authorization || '').replace('Bearer ', ''); return t === 'tok-owner' ? send(200, { id: Number(ownerId), login: 'sineth' }) : t === 'tok-stranger' ? send(200, { id: Number(strangerId), login: 'sineth' /* same login name on purpose */ }) : send(401, { message: 'Bad credentials' }); }
      if (p === '/emails') { state.outbox.push(JSON.parse(await body(req))); return send(200, { id: 'mail' + state.outbox.length }); }
      if (!(req.headers.authorization || '').startsWith('Bearer ')) return send(401, { message: 'Requires authentication' });
      if (p === R) return send(200, { permissions: { push: state.canPush } });
      if (p.startsWith(R + '/contents/')) { const f = files()[decodeURIComponent(p.slice((R + '/contents/').length))]; return f ? send(200, { content: f.toString('base64').replace(/(.{60})/g, '$1\n'), sha: sha(f.toString('base64')) }) : send(404, { message: 'Not Found' }); }
      if (p === R + '/git/ref/heads/main') return send(200, { object: { sha: ref } });
      if (p.startsWith(R + '/git/commits/') && req.method === 'GET') { const c = commits.get(p.split('/').pop()); return c ? send(200, { tree: { sha: c.tree } }) : send(404, {}); }
      if (p === R + '/git/blobs') { const b = JSON.parse(await body(req)), buf = b.encoding === 'base64' ? Buffer.from(b.content, 'base64') : Buffer.from(b.content); const id = sha(buf.toString('base64')); blobs.set(id, buf); return send(201, { sha: id }); }
      if (p === R + '/git/trees' && req.method === 'POST') { const b = JSON.parse(await body(req)), next = { ...trees.get(b.base_tree) }; for (const t of b.tree) { if (t.sha === null) { if (!(t.path in next)) return send(422, { message: 'path not in tree' }); delete next[t.path]; } else next[t.path] = blobs.get(t.sha); } return send(201, { sha: mkTree(next) }); }
      if (p === R + '/git/commits' && req.method === 'POST') { if (state.failNextCommit) { state.failNextCommit = false; return send(500, { message: 'boom' }); } const b = JSON.parse(await body(req)); return send(201, { sha: mkCommit(b.tree, b.parents, b.message) }); }
      if (p === R + '/git/refs/heads/main' && req.method === 'PATCH') { ref = JSON.parse(await body(req)).sha; return send(200, {}); }
      if (p === R + '/git/trees/main') return send(200, { tree: Object.entries(files()).map(([pth, b]) => ({ path: pth, type: 'blob', size: b.length })) });
      if (p === R + '/commits') { const c = commits.get(ref); return send(200, [{ sha: ref, commit: { committer: { date: c.date }, message: c.message }, html_url: 'http://fake/commit/' + ref }]); }
      send(404, { message: 'not found ' + p });
    } catch (e) { send(500, { message: String(e) }); }
  });
  return { server, state, listen: port => new Promise(r => server.listen(port, r)), close: () => new Promise(r => server.close(r)) };
}

export function startWorker(worker, env, port) {
  const server = http.createServer(async (req, res) => {
    const chunks = []; req.on('data', c => chunks.push(c)); await new Promise(r => req.on('end', r));
    const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    const r = new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const out = await worker.fetch(r, env);
    const h = {}; out.headers.forEach((v, k) => { if (k !== 'set-cookie') h[k] = v; }); const sc = out.headers.getSetCookie(); if (sc.length) h['set-cookie'] = sc;
    res.writeHead(out.status, h); res.end(Buffer.from(await out.arrayBuffer()));
  });
  return { listen: () => new Promise(r => server.listen(port, r)), close: () => new Promise(r => server.close(r)) };
}

export function baseEnv({ kv, ghPort, workerPort, adminOrigin, adminUrl, ownerId = '111' }) {
  return {
    ADMIN_KV: kv, ADMIN_GITHUB_ID: ownerId, ADMIN_EMAIL: 'owner@example.test', GITHUB_CLIENT_ID: 'cid', GITHUB_CLIENT_SECRET: 'csecret',
    SESSION_SECRET: crypto.randomBytes(32).toString('base64'), TOTP_ENC_KEY: crypto.randomBytes(32).toString('base64'), RESEND_API_KEY: 're_test', EMAIL_FROM: 'admin@example.test',
    GITHUB_TOKEN: 'ghp_test', REPO_OWNER: 'me', REPO_NAME: 'portfolio', REPO_BRANCH: 'main', ALLOWED_ORIGIN: adminOrigin, ADMIN_URL: adminUrl,
    GITHUB_API: `http://localhost:${ghPort}`, GITHUB_OAUTH_BASE: `http://localhost:${ghPort}`, EMAIL_API: `http://localhost:${ghPort}`, INSECURE_COOKIES: '1', COOKIE_SAMESITE: 'Lax',
  };
}
