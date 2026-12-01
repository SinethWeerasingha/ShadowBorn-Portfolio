/* SHADOWBORN admin API (Cloudflare Worker)
   Three-step login, enforced here and nowhere else:
     1. GitHub OAuth, only the account whose numeric ID equals ADMIN_GITHUB_ID
     2. TOTP authenticator code (secret encrypted at rest, never sent to the browser after enrollment)
     3. one-time code e-mailed to ADMIN_EMAIL (5 min, single use, limited attempts)
   Every /api/* route needs a fully verified session. Writes go to the one configured repository through fixed paths only. */
import { randomToken, randomDigits, hmacHex, safeEqual, encryptSecret, decryptSecret, totpVerify, newTotpSecret, otpauthUri, sha256Hex, b64 } from './util.js';
import { qrSvg } from './qr.js';
import { SCHEMAS, CONTENT_NAMES, dataPath, validateContent, referencesPath, countItems, isImagePath } from './schemas.js';
import { HttpError, oauthExchange, oauthUser, checkAccess, readFile, fileExists, commitChanges, listAssets, lastCommit, sendEmail } from './github.js';

const MIN = 60, PRE_TTL = 15 * MIN, FULL_TTL = 8 * 60 * MIN, IDLE_MS = 60 * MIN * 1000, EMAIL_TTL_MS = 5 * MIN * 1000;
const REQUIRED = ['ADMIN_GITHUB_ID', 'ADMIN_EMAIL', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'SESSION_SECRET', 'TOTP_ENC_KEY', 'RESEND_API_KEY', 'EMAIL_FROM', 'GITHUB_TOKEN', 'REPO_OWNER', 'REPO_NAME', 'ALLOWED_ORIGIN', 'ADMIN_URL'];
const MEDIA_FOLDERS = /^(profile|projects|img|certificates|photography\/(portraits|events|birthdays|automotive|wildlife|conceptual|other)|games\/[a-z0-9][a-z0-9-]{0,40}|hobbies\/(f1|pubg|other))$/;
const MAX_MEDIA = 6 * 1024 * 1024;

/* ---------- helpers ---------- */
const kv = env => { if (!env.ADMIN_KV) throw new HttpError(500, 'Server not configured (KV binding ADMIN_KV missing)'); return env.ADMIN_KV; };
const cookieName = env => (env.INSECURE_COOKIES === '1' ? 'sb_sess' : '__Host-sb_sess');
function cookie(env, name, value, maxAge, path = '/') {
  const secure = env.INSECURE_COOKIES === '1' ? '' : '; Secure';
  return `${name}=${value}; Path=${path}; HttpOnly${secure}; SameSite=${env.COOKIE_SAMESITE || 'None'}; Max-Age=${maxAge}`;
}
function corsHeaders(req, env) {
  const o = req.headers.get('Origin');
  if (!o || o !== env.ALLOWED_ORIGIN) return {};
  return { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin' };
}
function json(status, body, req, env, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(req ? corsHeaders(req, env) : {}), ...extra } });
}
const redirect = (loc, cookies = []) => { const h = new Headers({ Location: loc, 'Cache-Control': 'no-store' }); cookies.forEach(c => h.append('Set-Cookie', c)); return new Response(null, { status: 302, headers: h }); };
const ip = req => req.headers.get('CF-Connecting-IP') || 'local';
const parseCookies = req => Object.fromEntries((req.headers.get('Cookie') || '').split(/;\s*/).filter(Boolean).map(p => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; }));

async function rateLimit(env, bucket, limit, windowSec) {
  const key = `rl:${bucket}:${Math.floor(Date.now() / 1000 / windowSec)}`, n = parseInt(await kv(env).get(key) || '0', 10);
  if (n >= limit) throw new HttpError(429, 'Too many attempts. Please wait and try again.');
  await kv(env).put(key, String(n + 1), { expirationTtl: Math.max(60, windowSec * 2) });
}
async function logActivity(env, type, detail = {}, req) {
  try {
    const list = JSON.parse(await kv(env).get('activity') || '[]');
    list.unshift({ at: new Date().toISOString(), type, detail, who: req ? (await sha256Hex(ip(req))).slice(0, 8) : undefined });
    await kv(env).put('activity', JSON.stringify(list.slice(0, 300)));
  } catch { /* logging must never break a request */ }
}

/* ---------- sessions ---------- */
async function sign(env, id) { return (await hmacHex(env.SESSION_SECRET, 'sid:' + id)).slice(0, 32); }
async function createSession(env, data, ttl) {
  const id = randomToken(32), epoch = parseInt(await kv(env).get('epoch') || '0', 10), now = Date.now();
  const s = { ...data, csrf: randomToken(24), created: now, lastSeen: now, epoch, exp: now + ttl * 1000, attempts: 0 };
  await kv(env).put('sess:' + id, JSON.stringify(s), { expirationTtl: ttl });
  return { id, s, setCookie: cookie(env, cookieName(env), `${id}.${await sign(env, id)}`, ttl) };
}
const saveSession = async (env, id, s) => kv(env).put('sess:' + id, JSON.stringify(s), { expirationTtl: Math.max(60, Math.ceil((s.exp - Date.now()) / 1000)) });
async function getSession(req, env) {
  const raw = parseCookies(req)[cookieName(env)]; if (!raw) return null;
  const [id, sig] = raw.split('.'); if (!id || !sig || !(await safeEqual(sig, await sign(env, id)))) return null;
  const s = JSON.parse(await kv(env).get('sess:' + id) || 'null'); if (!s) return null;
  const epoch = parseInt(await kv(env).get('epoch') || '0', 10), now = Date.now();
  if (s.epoch !== epoch || now > s.exp || (s.stage === 'full' && now - s.lastSeen > IDLE_MS)) { await kv(env).delete('sess:' + id); return null; }
  if (s.stage === 'full' && now - s.lastSeen > 5 * MIN * 1000) { s.lastSeen = now; await saveSession(env, id, s); }
  return { id, s };
}
const destroyCookie = env => cookie(env, cookieName(env), '', 0);

function guardUnsafe(req, env, sess) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  if (req.headers.get('Origin') !== env.ALLOWED_ORIGIN) throw new HttpError(403, 'Origin not allowed');
  if (!(req.headers.get('Content-Type') || '').includes('application/json')) throw new HttpError(415, 'JSON required');
  if (!sess || req.headers.get('X-CSRF-Token') !== sess.s.csrf) throw new HttpError(403, 'Missing or invalid CSRF token');
}
async function body(req, max = 64 * 1024) {
  const len = parseInt(req.headers.get('Content-Length') || '0', 10); if (len > max) throw new HttpError(413, 'Request too large');
  const t = await req.text(); if (t.length > max) throw new HttpError(413, 'Request too large');
  try { return JSON.parse(t || '{}'); } catch { throw new HttpError(400, 'Invalid JSON'); }
}
const maskEmail = e => e.replace(/^(.).*(@.*)$/, '$1•••$2');

/* ---------- router ---------- */
export default {
  async fetch(req, env) {
    try {
      const missing = REQUIRED.filter(k => !env[k]); if (missing.length) throw new HttpError(500, 'Server not configured: missing ' + missing.join(', '));
      const url = new URL(req.url), p = url.pathname.replace(/\/+$/, '') || '/';
      if (req.method === 'OPTIONS') { const h = corsHeaders(req, env); return h['Access-Control-Allow-Origin'] ? new Response(null, { status: 204, headers: h }) : new Response(null, { status: 403 }); }
      if (p === '/') return json(200, { service: 'shadowborn-admin-api', ok: true }, req, env);
      if (p === '/auth/github/start' && req.method === 'GET') return githubStart(req, env);
      if (p === '/auth/github/callback' && req.method === 'GET') return githubCallback(req, env, url);
      if (p.startsWith('/auth/')) return await authRoutes(req, env, p);
      if (p.startsWith('/api/')) return await apiRoutes(req, env, p, url);
      throw new HttpError(404, 'Not found');
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message, ...e.extra }, req, env);
      console.error('unhandled', e && e.stack || e);
      return json(500, { error: 'Internal error' }, req, env);
    }
  },
};

/* ---------- step 1: GitHub OAuth ---------- */
async function githubStart(req, env) {
  await rateLimit(env, 'ghstart:' + ip(req), 20, 10 * MIN);
  const state = randomToken(24);
  await kv(env).put('oauth:' + state, '1', { expirationTtl: 10 * MIN });
  const redirectUri = new URL(req.url).origin + '/auth/github/callback';
  const q = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: redirectUri, state, allow_signup: 'false' });
  const base = env.GITHUB_OAUTH_BASE_PUBLIC || env.GITHUB_OAUTH_BASE || 'https://github.com';
  return redirect(`${base}/login/oauth/authorize?${q}`, [`sb_oauth=${state}; Path=/auth/github; HttpOnly${env.INSECURE_COOKIES === '1' ? '' : '; Secure'}; SameSite=Lax; Max-Age=600`]);
}
async function githubCallback(req, env, url) {
  const back = k => redirect(`${env.ADMIN_URL}/login.html?error=${k}`, [`sb_oauth=; Path=/auth/github; HttpOnly; Max-Age=0`]);
  const state = url.searchParams.get('state'), code = url.searchParams.get('code'), c = parseCookies(req).sb_oauth;
  if (!state || !code || !c || !(await safeEqual(state, c)) || !(await kv(env).get('oauth:' + state))) return back('oauth');
  await kv(env).delete('oauth:' + state);
  let user; try { const token = await oauthExchange(env, code, url.origin + '/auth/github/callback'); user = await oauthUser(env, token); } catch { return back('oauth'); }
  /* the browser-supplied username is never trusted: only the numeric account ID returned by GitHub is compared */
  if (!(await safeEqual(user.id, String(env.ADMIN_GITHUB_ID)))) { await logActivity(env, 'login_rejected', { step: 'github', reason: 'account not authorised' }, req); return back('unauthorized'); }
  const { setCookie } = await createSession(env, { stage: 'github', ghId: user.id, ghLogin: user.login }, PRE_TTL);
  await logActivity(env, 'github_verified', {}, req);
  return redirect(`${env.ADMIN_URL}/login.html?step=totp`, [setCookie, `sb_oauth=; Path=/auth/github; HttpOnly; Max-Age=0`]);
}

/* ---------- steps 2 and 3, session ---------- */
const STAGES = ['github', 'totp', 'full'];
async function need(req, env, stage) {
  const sess = await getSession(req, env); if (!sess) throw new HttpError(401, 'Not signed in');
  guardUnsafe(req, env, sess);
  if (STAGES.indexOf(sess.s.stage) < STAGES.indexOf(stage)) throw new HttpError(403, 'Previous verification step not completed');
  return sess;
}
const totpRecord = async env => JSON.parse(await kv(env).get('totp') || 'null');

async function authRoutes(req, env, p) {
  if (p === '/auth/status' && req.method === 'GET') {
    const sess = await getSession(req, env); if (!sess) return json(200, { stage: 'none' }, req, env);
    const out = { stage: sess.s.stage, csrf: sess.s.csrf, expiresAt: sess.s.exp };
    if (sess.s.stage === 'github') out.totpEnrolled = !!(await totpRecord(env));
    if (sess.s.stage === 'totp') out.emailSent = !!sess.s.emailHash && Date.now() < sess.s.emailExp;
    return json(200, out, req, env);
  }
  if (p === '/auth/logout' && req.method === 'POST') {
    const sess = await getSession(req, env);
    if (sess) { guardUnsafe(req, env, sess); await kv(env).delete('sess:' + sess.id); if (sess.s.stage === 'full') await logActivity(env, 'logout', {}, req); }
    return json(200, { ok: true }, req, env, { 'Set-Cookie': destroyCookie(env) });
  }
  const failTotal = async (sess, what) => { // shared brute-force protection for both code steps
    sess.s.attempts = (sess.s.attempts || 0) + 1;
    await logActivity(env, 'verification_failed', { step: what }, req);
    if (sess.s.attempts >= 5) { await kv(env).delete('sess:' + sess.id); throw new HttpError(429, 'Too many incorrect codes. Sign in with GitHub again.', {}); }
    await saveSession(env, sess.id, sess.s);
  };
  if (p === '/auth/totp/enroll/start' && req.method === 'POST') {
    const sess = await need(req, env, 'github'); if (sess.s.stage !== 'github') throw new HttpError(409, 'Already verified');
    if (await totpRecord(env)) throw new HttpError(409, 'An authenticator is already enrolled');
    const secret = newTotpSecret(); sess.s.pendingTotp = await encryptSecret(env.TOTP_ENC_KEY, secret); await saveSession(env, sess.id, sess.s);
    const uri = otpauthUri(secret, env.ADMIN_EMAIL, 'SHADOWBORN Admin');
    return json(200, { qrSvg: qrSvg(uri), manualKey: secret.match(/.{1,4}/g).join(' ') }, req, env);
  }
  if (p === '/auth/totp/enroll/confirm' && req.method === 'POST') {
    const sess = await need(req, env, 'github'); if (sess.s.stage !== 'github') throw new HttpError(409, 'Already verified');
    await rateLimit(env, 'totp:' + ip(req), 20, 15 * MIN);
    if (await totpRecord(env)) throw new HttpError(409, 'An authenticator is already enrolled');
    if (!sess.s.pendingTotp) throw new HttpError(400, 'Start enrollment first');
    const { code } = await body(req), secret = await decryptSecret(env.TOTP_ENC_KEY, sess.s.pendingTotp), counter = await totpVerify(secret, String(code || ''));
    if (counter === null) { await failTotal(sess, 'totp-enroll'); throw new HttpError(401, 'Incorrect code'); }
    await kv(env).put('totp', JSON.stringify({ secret: sess.s.pendingTotp, enrolledAt: new Date().toISOString(), lastCounter: counter }));
    delete sess.s.pendingTotp; sess.s.stage = 'totp'; sess.s.attempts = 0; await saveSession(env, sess.id, sess.s);
    await logActivity(env, 'totp_enrolled', {}, req);
    return json(200, { ok: true, stage: 'totp' }, req, env);
  }
  if (p === '/auth/totp/verify' && req.method === 'POST') {
    const sess = await need(req, env, 'github'); if (sess.s.stage !== 'github') throw new HttpError(409, 'Already verified');
    await rateLimit(env, 'totp:' + ip(req), 20, 15 * MIN);
    const rec = await totpRecord(env); if (!rec) throw new HttpError(409, 'Enroll an authenticator first');
    const { code } = await body(req), counter = await totpVerify(await decryptSecret(env.TOTP_ENC_KEY, rec.secret), String(code || ''));
    if (counter === null || counter <= rec.lastCounter) { await failTotal(sess, 'totp'); throw new HttpError(401, counter === null ? 'Incorrect code' : 'That code was already used. Wait for the next one.'); }
    rec.lastCounter = counter; await kv(env).put('totp', JSON.stringify(rec));
    sess.s.stage = 'totp'; sess.s.attempts = 0; await saveSession(env, sess.id, sess.s);
    return json(200, { ok: true, stage: 'totp' }, req, env);
  }
  if (p === '/auth/email/send' && req.method === 'POST') {
    const sess = await need(req, env, 'totp'); if (sess.s.stage !== 'totp') throw new HttpError(409, 'Already verified');
    await rateLimit(env, 'emailsend:account', 3, 15 * MIN); await rateLimit(env, 'emailsend:' + ip(req), 6, 15 * MIN);
    const code = randomDigits(6);
    sess.s.emailHash = await hmacHex(env.SESSION_SECRET, `${sess.id}:${code}`); sess.s.emailExp = Date.now() + EMAIL_TTL_MS; sess.s.emailAttempts = 0;
    await sendEmail(env, { to: env.ADMIN_EMAIL, subject: 'SHADOWBORN admin verification code', text: `Your SHADOWBORN admin verification code is ${code}\n\nIt expires in 5 minutes and works once. If you did not just sign in, ignore this message and consider revoking sessions.` });
    await saveSession(env, sess.id, sess.s); await logActivity(env, 'email_code_sent', {}, req);
    return json(200, { sent: true, expiresInSec: EMAIL_TTL_MS / 1000, to: maskEmail(env.ADMIN_EMAIL) }, req, env);
  }
  if (p === '/auth/email/verify' && req.method === 'POST') {
    const sess = await need(req, env, 'totp'); if (sess.s.stage !== 'totp') throw new HttpError(409, 'Already verified');
    await rateLimit(env, 'emailverify:' + ip(req), 20, 15 * MIN);
    if (!sess.s.emailHash) throw new HttpError(400, 'Request a code first');
    if (Date.now() > sess.s.emailExp) { delete sess.s.emailHash; await saveSession(env, sess.id, sess.s); throw new HttpError(410, 'That code has expired. Request a new one.'); }
    const { code } = await body(req), ok = /^\d{6}$/.test(String(code || '')) && await safeEqual(await hmacHex(env.SESSION_SECRET, `${sess.id}:${code}`), sess.s.emailHash);
    if (!ok) { sess.s.emailAttempts = (sess.s.emailAttempts || 0) + 1; await logActivity(env, 'verification_failed', { step: 'email' }, req);
      if (sess.s.emailAttempts >= 5) { await kv(env).delete('sess:' + sess.id); throw new HttpError(429, 'Too many incorrect codes. Sign in with GitHub again.'); }
      await saveSession(env, sess.id, sess.s); throw new HttpError(401, 'Incorrect code'); }
    /* success: single use — the code is destroyed with the old session; a NEW session id is issued (no session fixation) */
    await kv(env).delete('sess:' + sess.id);
    const full = await createSession(env, { stage: 'full', ghId: sess.s.ghId, ghLogin: sess.s.ghLogin }, FULL_TTL);
    await logActivity(env, 'login_success', {}, req);
    return json(200, { ok: true, stage: 'full', csrf: full.s.csrf, expiresAt: full.s.exp }, req, env, { 'Set-Cookie': full.setCookie });
  }
  throw new HttpError(404, 'Not found');
}

/* ---------- protected API ---------- */
const nameOf = p => { const n = decodeURIComponent(p.split('/').pop()); if (!CONTENT_NAMES.includes(n)) throw new HttpError(404, 'Unknown content'); return n; };
async function published(env, name) { const f = await readFile(env, dataPath(name)); if (!f) return null; try { return { data: JSON.parse(f.text), sha: f.sha }; } catch { return null; } }
async function allContent(env) {
  const out = {};
  await Promise.all(CONTENT_NAMES.map(async n => { const pub = await published(env, n), d = JSON.parse(await kv(env).get('draft:' + n) || 'null'); out[n] = { published: pub && pub.data, draft: d && d.data }; }));
  return out;
}

async function apiRoutes(req, env, p, url) {
  const sess = await need(req, env, 'full');
  if (p === '/api/session' && req.method === 'GET') return json(200, { authenticated: true, user: sess.s.ghLogin, csrf: sess.s.csrf, expiresAt: sess.s.exp }, req, env);
  if (p === '/api/schemas' && req.method === 'GET') return json(200, { names: CONTENT_NAMES, schemas: SCHEMAS }, req, env);

  if (p.startsWith('/api/content/') && req.method === 'GET') {
    const name = nameOf(p), pub = await published(env, name), d = JSON.parse(await kv(env).get('draft:' + name) || 'null');
    return json(200, { name, published: pub, draft: d }, req, env);
  }
  if (p.startsWith('/api/preview/') && req.method === 'GET') {
    const name = nameOf(p), d = JSON.parse(await kv(env).get('draft:' + name) || 'null'); if (d) return json(200, d.data, req, env);
    const pub = await published(env, name); if (!pub) throw new HttpError(404, 'No content'); return json(200, pub.data, req, env);
  }
  if (p.startsWith('/api/draft/') && req.method === 'PUT') {
    const name = nameOf(p), { data } = await body(req, 600 * 1024), errors = validateContent(name, data);
    if (errors.length) throw new HttpError(422, 'Validation failed', { errors: errors.slice(0, 40) });
    await kv(env).put('draft:' + name, JSON.stringify({ data, savedAt: new Date().toISOString() }));
    await logActivity(env, 'draft_saved', { content: name }, req); return json(200, { ok: true, savedAt: new Date().toISOString() }, req, env);
  }
  if (p.startsWith('/api/draft/') && req.method === 'DELETE') { const name = nameOf(p); await kv(env).delete('draft:' + name); await logActivity(env, 'draft_discarded', { content: name }, req); return json(200, { ok: true }, req, env); }
  if (p === '/api/drafts' && req.method === 'GET') {
    const out = []; for (const n of CONTENT_NAMES) { const d = JSON.parse(await kv(env).get('draft:' + n) || 'null'); if (d) out.push({ name: n, savedAt: d.savedAt }); }
    return json(200, { drafts: out }, req, env);
  }
  if (p === '/api/publish' && req.method === 'POST') return publish(req, env);

  if (p === '/api/media' && req.method === 'GET') {
    const [files, content] = await Promise.all([listAssets(env), allContent(env)]);
    return json(200, { files: files.map(f => ({ ...f, usedBy: CONTENT_NAMES.filter(n => [content[n].published, content[n].draft].some(d => d && referencesPath(d, f.path))) })) }, req, env);
  }
  if (p === '/api/media' && req.method === 'POST') return uploadMedia(req, env);
  if (p === '/api/media' && req.method === 'DELETE') {
    const { path, force } = await body(req); if (typeof path !== 'string' || !/^assets\//.test(path) || path.includes('..') || !(isImagePath(path) || /^assets\/certificates\/[A-Za-z0-9._-]+\.(pdf|jpe?g|png|webp)$/i.test(path))) throw new HttpError(400, 'Not a managed media path');
    const content = await allContent(env), used = CONTENT_NAMES.filter(n => [content[n].published, content[n].draft].some(d => d && referencesPath(d, path)));
    if (used.length && !force) throw new HttpError(409, 'This file is used by published or draft content', { usedBy: used });
    if (!(await fileExists(env, path))) throw new HttpError(404, 'File not found');
    await checkAccess(env);
    const commit = await commitChanges(env, [{ path, delete: true }], `admin: delete media ${path}`);
    await logActivity(env, 'media_deleted', { path, commit: commit.sha.slice(0, 7) }, req); return json(200, { ok: true, commit }, req, env);
  }
  if (p === '/api/dashboard' && req.method === 'GET') {
    const [content, last, publishLast, act] = await Promise.all([allContent(env), lastCommit(env, 'data'), kv(env).get('publish:last'), kv(env).get('activity')]);
    const drafts = CONTENT_NAMES.filter(n => content[n].draft);
    const count = n => { const d = content[n].published; return d ? countItems(n, d) : null; };
    return json(200, { site: { name: (content.settings.published && content.settings.published.siteTitle) || env.REPO_NAME, repository: `${env.REPO_OWNER}/${env.REPO_NAME}`, branch: env.REPO_BRANCH || 'main' },
      publishing: JSON.parse(publishLast || 'null'), lastUpdate: last, counts: { projects: count('engineering-lab'), photos: count('photography'), games: count('games'), sections: CONTENT_NAMES.length, journey: count('journey') },
      pendingDrafts: drafts, recent: JSON.parse(act || '[]').slice(0, 8) }, req, env);
  }
  if (p === '/api/activity' && req.method === 'GET') return json(200, { entries: JSON.parse(await kv(env).get('activity') || '[]').slice(0, 100) }, req, env);
  if (p === '/api/security' && req.method === 'GET') {
    const rec = await totpRecord(env), act = JSON.parse(await kv(env).get('activity') || '[]'), since = Date.now() - 24 * 3600 * 1000;
    return json(200, { githubUser: sess.s.ghLogin, totpEnrolled: !!rec, totpEnrolledAt: rec && rec.enrolledAt, sessionExpiresAt: sess.s.exp, idleTimeoutMinutes: IDLE_MS / 60000, failedAttempts24h: act.filter(a => (a.type === 'verification_failed' || a.type === 'login_rejected') && Date.parse(a.at) > since).length, emailMasked: maskEmail(env.ADMIN_EMAIL) }, req, env);
  }
  if (p === '/api/security/revoke-sessions' && req.method === 'POST') {
    await kv(env).put('epoch', String(parseInt(await kv(env).get('epoch') || '0', 10) + 1)); await logActivity(env, 'sessions_revoked', {}, req);
    return json(200, { ok: true }, req, env, { 'Set-Cookie': destroyCookie(env) });
  }
  throw new HttpError(404, 'Not found');
}

async function publish(req, env) {
  const { names } = await body(req);
  if (!Array.isArray(names) || !names.length || names.some(n => !CONTENT_NAMES.includes(n)) || new Set(names).size !== names.length) throw new HttpError(400, 'Choose content to publish');
  const changes = [];
  for (const n of names) {
    const d = JSON.parse(await kv(env).get('draft:' + n) || 'null'); if (!d) throw new HttpError(400, `No saved draft for ${n}`);
    const errors = validateContent(n, d.data); if (errors.length) throw new HttpError(422, `Draft "${n}" is invalid`, { errors: errors.slice(0, 20) });
    changes.push({ path: dataPath(n), text: JSON.stringify(d.data, null, 2) + '\n' });
  }
  try {
    await checkAccess(env);
    const commit = await commitChanges(env, changes, `admin: update ${names.join(', ')}`);
    await Promise.all(names.map(n => kv(env).delete('draft:' + n)));
    await kv(env).put('publish:last', JSON.stringify({ ok: true, at: new Date().toISOString(), names, commit: { sha: commit.sha, url: commit.url, message: commit.message } }));
    await logActivity(env, 'published', { content: names, commit: commit.sha.slice(0, 7) }, req);
    return json(200, { ok: true, commit }, req, env);
  } catch (e) {
    await kv(env).put('publish:last', JSON.stringify({ ok: false, at: new Date().toISOString(), names, error: e.message }));
    await logActivity(env, 'publish_failed', { content: names, error: String(e.message).slice(0, 120) }, req);
    throw e;   /* drafts are kept */
  }
}

const MAGIC = { jpg: b => b[0] === 0xFF && b[1] === 0xD8, jpeg: b => b[0] === 0xFF && b[1] === 0xD8, png: b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47, gif: b => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46, webp: b => b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45, pdf: b => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 };
async function uploadMedia(req, env) {
  const { folder, filename, dataBase64, overwrite } = await body(req, 9 * 1024 * 1024);
  if (typeof folder !== 'string' || !MEDIA_FOLDERS.test(folder)) throw new HttpError(400, 'Folder not allowed');
  const name = String(filename || '').toLowerCase().replace(/[^a-z0-9._-]/g, '-').replace(/^[-.]+/, '').replace(/-+/g, '-').slice(0, 80), ext = (name.split('.').pop() || '');
  if (!name || !/^[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp|gif|pdf)$/.test(name) || name.includes('..')) throw new HttpError(400, 'Unsupported file name or type');
  if (ext === 'pdf' && folder !== 'certificates') throw new HttpError(400, 'PDF files are only allowed in certificates');
  let bytes; try { bytes = b64.decode(String(dataBase64 || '')); } catch { throw new HttpError(400, 'Invalid file data'); }
  if (!bytes.length) throw new HttpError(400, 'Empty file'); if (bytes.length > MAX_MEDIA) throw new HttpError(413, 'File is larger than 6 MB');
  if (!MAGIC[ext](bytes)) throw new HttpError(400, 'File content does not match its type');
  const path = `assets/${folder}/${name}`;
  if (!overwrite && await fileExists(env, path)) throw new HttpError(409, 'A file with this name already exists', { path });
  await checkAccess(env);
  const commit = await commitChanges(env, [{ path, base64: b64.encode(bytes) }], `admin: upload media ${path}`);
  await logActivity(env, 'media_uploaded', { path, size: bytes.length, commit: commit.sha.slice(0, 7) }, req);
  return json(200, { ok: true, path, size: bytes.length, commit }, req, env);
}
