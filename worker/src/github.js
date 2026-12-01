/* SHADOWBORN admin API — GitHub + email provider clients. The repository, branch and writable paths are fixed by the
   Worker's environment: nothing here accepts a repository or an arbitrary path from the browser. */
import { b64 } from './util.js';
import { isImagePath } from './schemas.js';

export class HttpError extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; } }

const apiBase = env => env.GITHUB_API || 'https://api.github.com';
const repo = env => `/repos/${encodeURIComponent(env.REPO_OWNER)}/${encodeURIComponent(env.REPO_NAME)}`;
const branch = env => env.REPO_BRANCH || 'main';

async function gh(env, path, { method = 'GET', body, token } = {}) {
  const r = await fetch(apiBase(env) + path, { method, headers: { Authorization: `Bearer ${token || env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'shadowborn-admin', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let json = null; try { json = await r.json(); } catch { /* empty body */ }
  return { status: r.status, ok: r.ok, json };
}
const fail = (r, what) => { throw new HttpError(502, `GitHub ${what} failed (${r.status}${r.json && r.json.message ? ': ' + String(r.json.message).slice(0, 120) : ''})`); };

/* ---- OAuth (step 1) ---- */
export async function oauthExchange(env, code, redirectUri) {
  const base = env.GITHUB_OAUTH_BASE || 'https://github.com';
  const r = await fetch(`${base}/login/oauth/access_token`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'shadowborn-admin' }, body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: redirectUri }) });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) throw new HttpError(400, 'OAuth code exchange failed');
  return j.access_token;
}
export async function oauthUser(env, token) {
  const r = await gh(env, '/user', { token });
  if (!r.ok || !r.json || r.json.id == null) throw new HttpError(400, 'Could not read GitHub account');
  return { id: String(r.json.id), login: String(r.json.login || '') };
}

/* ---- repository ---- */
export async function checkAccess(env) {
  const r = await gh(env, repo(env));
  if (!r.ok) fail(r, 'repository check');
  if (!r.json.permissions || !r.json.permissions.push) throw new HttpError(403, 'The configured GitHub token cannot write to the repository');
}
export async function readFile(env, path) {
  const r = await gh(env, `${repo(env)}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch(env))}`);
  if (r.status === 404) return null;
  if (!r.ok) fail(r, 'read');
  return { text: new TextDecoder().decode(b64.decode(r.json.content.replace(/\n/g, ''))), sha: r.json.sha };
}
export async function fileExists(env, path) { const r = await gh(env, `${repo(env)}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch(env))}`); return r.status === 200; }

/* one atomic commit for any number of files. changes: [{path, text}|{path, base64}|{path, delete:true}] */
export async function commitChanges(env, changes, message) {
  const b = branch(env), R = repo(env);
  const ref = await gh(env, `${R}/git/ref/heads/${encodeURIComponent(b)}`); if (!ref.ok) fail(ref, 'branch lookup');
  const head = ref.json.object.sha;
  const commit = await gh(env, `${R}/git/commits/${head}`); if (!commit.ok) fail(commit, 'commit lookup');
  const tree = [];
  for (const c of changes) {
    if (c.delete) { tree.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); continue; }
    const blob = await gh(env, `${R}/git/blobs`, { method: 'POST', body: c.base64 != null ? { content: c.base64, encoding: 'base64' } : { content: c.text, encoding: 'utf-8' } });
    if (!blob.ok) fail(blob, 'blob upload');
    tree.push({ path: c.path, mode: '100644', type: 'blob', sha: blob.json.sha });
  }
  const nt = await gh(env, `${R}/git/trees`, { method: 'POST', body: { base_tree: commit.json.tree.sha, tree } }); if (!nt.ok) fail(nt, 'tree creation');
  const nc = await gh(env, `${R}/git/commits`, { method: 'POST', body: { message, tree: nt.json.sha, parents: [head] } }); if (!nc.ok) fail(nc, 'commit creation');
  const up = await gh(env, `${R}/git/refs/heads/${encodeURIComponent(b)}`, { method: 'PATCH', body: { sha: nc.json.sha, force: false } }); if (!up.ok) fail(up, 'branch update');
  return { sha: nc.json.sha, url: `https://github.com/${env.REPO_OWNER}/${env.REPO_NAME}/commit/${nc.json.sha}`, message };
}
export async function listAssets(env) {
  const r = await gh(env, `${repo(env)}/git/trees/${encodeURIComponent(branch(env))}?recursive=1`); if (!r.ok) fail(r, 'asset listing');
  return (r.json.tree || []).filter(t => t.type === 'blob' && /^assets\//.test(t.path) && (isImagePath(t.path) || /^assets\/certificates\/.+\.(pdf|jpe?g|png|webp)$/i.test(t.path))).map(t => ({ path: t.path, size: t.size || 0 }));
}
export async function lastCommit(env, path) {
  const r = await gh(env, `${repo(env)}/commits?sha=${encodeURIComponent(branch(env))}&path=${encodeURIComponent(path)}&per_page=1`);
  if (!r.ok || !Array.isArray(r.json) || !r.json[0]) return null;
  const c = r.json[0]; return { sha: c.sha, date: c.commit.committer.date, message: String(c.commit.message).split('\n')[0], url: c.html_url };
}

/* ---- email (step 3) ---- */
export async function sendEmail(env, { to, subject, text }) {
  const r = await fetch((env.EMAIL_API || 'https://api.resend.com') + '/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text }) });
  if (!r.ok) throw new HttpError(502, 'Could not send the verification email');
}
