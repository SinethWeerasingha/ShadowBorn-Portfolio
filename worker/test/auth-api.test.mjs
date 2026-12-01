import worker from '../src/index.js';
import { createKV, createFakeGitHub, startWorker, baseEnv } from './fakes.mjs';
import { hotp, base32Decode, totpCounter } from '../src/util.js';
const PROJECT = new URL('../../', import.meta.url).pathname;
const GH = 9101, WP = 9102, ORIGIN = 'http://localhost:8080', ADMIN = ORIGIN + '/admin';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) { fails++; } };
const kvs = createKV(), gh = createFakeGitHub({ owner: 'me', repo: 'portfolio', projectDir: PROJECT }), env = baseEnv({ kv: kvs, ghPort: GH, workerPort: WP, adminOrigin: ORIGIN, adminUrl: ADMIN });
await gh.listen(GH); const w = startWorker(worker, env, WP); await w.listen();
const API = `http://localhost:${WP}`;

class Client {
  constructor() { this.jar = {}; this.csrf = null; }
  async req(method, path, { json, origin = ORIGIN, csrf = true, raw } = {}) {
    const h = { Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ') };
    if (method !== 'GET') { h['Content-Type'] = 'application/json'; if (origin) h.Origin = origin; if (csrf && this.csrf) h['X-CSRF-Token'] = this.csrf; } else if (origin) h.Origin = origin;
    const r = await fetch(API + path, { method, headers: h, body: json !== undefined ? JSON.stringify(json) : raw, redirect: 'manual' });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1); if (/Max-Age=0/.test(c) || !v) delete this.jar[k]; else this.jar[k] = v; }
    let data = null; const txt = await r.text(); try { data = JSON.parse(txt); } catch { data = txt; }
    return { status: r.status, data, loc: r.headers.get('location') };
  }
  async githubLogin(code = 'OWNERCODE') {
    const s = await this.req('GET', '/auth/github/start'); const st = new URL(s.loc).searchParams.get('state');
    const cb = await this.req('GET', `/auth/github/callback?code=${code}&state=${st}`); return cb;
  }
  async status() { const r = await this.req('GET', '/auth/status'); if (r.data.csrf) this.csrf = r.data.csrf; return r.data; }
}
const codeFor = async (secretB32, delta = 0) => hotp(base32Decode(secretB32.replace(/ /g, '')), totpCounter() + delta);
const lastMail = () => gh.state.outbox[gh.state.outbox.length - 1], mailCode = () => lastMail().text.match(/code is (\d{6})/)[1];

// ===== 1. unauthorised GitHub account is rejected =====
let c = new Client(); let r = await c.githubLogin('STRANGERCODE');
ok(r.status === 302 && /error=unauthorized/.test(r.loc), 'unauthorised GitHub account (same username, different ID) is redirected with error=unauthorized');
ok(Object.keys(c.jar).filter(k => k.includes('sess')).length === 0, 'no session cookie issued to unauthorised account');
ok((await c.req('GET', '/api/session')).status === 401, 'unauthorised account cannot reach the API');
// ===== 2. authorised account starts authentication; dashboard locked =====
c = new Client(); r = await c.githubLogin(); ok(r.status === 302 && /step=totp/.test(r.loc), 'authorised account proceeds to step 2');
let st = await c.status(); ok(st.stage === 'github' && st.totpEnrolled === false, 'stage = github after step 1');
ok((await c.req('GET', '/api/content/about')).status === 403, 'API refused after GitHub login alone (403)');
ok((await c.req('POST', '/auth/email/send', { json: {} })).status === 403, 'cannot skip TOTP and ask for the e-mail code');
// callback replay / forged state
ok((await new Client().req('GET', '/auth/github/callback?code=OWNERCODE&state=forged')).loc.includes('error=oauth'), 'forged OAuth state is rejected');
// ===== 3. TOTP enrolment =====
const en = await c.req('POST', '/auth/totp/enroll/start', { json: {} }); ok(en.status === 200 && en.data.qrSvg.startsWith('<svg') && en.data.manualKey, 'enrolment returns a QR (SVG) and manual key');
const secret = en.data.manualKey;
ok((await c.req('POST', '/auth/totp/enroll/confirm', { json: { code: '000000' } })).status === 401, 'wrong code rejected during enrolment');
const goodEnroll = await codeFor(secret); r = await c.req('POST', '/auth/totp/enroll/confirm', { json: { code: goodEnroll } }); ok(r.status === 200, 'correct code completes enrolment');
st = await c.status(); ok(st.stage === 'totp', 'stage = totp'); ok((await c.req('GET', '/api/session')).status === 403, 'dashboard still locked after TOTP only');
ok(!JSON.stringify([...kvs.m.entries()]).includes(secret.replace(/ /g, '')), 'TOTP secret is not stored in plain text');
// ===== 4. e-mail step =====
r = await c.req('POST', '/auth/email/send', { json: {} }); ok(r.status === 200 && r.data.to.includes('•••'), 'e-mail code requested (address masked in reply)');
ok(gh.state.outbox.length === 1 && gh.state.outbox[0].to[0] === 'owner@example.test' && /^\d{6}$/.test(mailCode()), 'a 6-digit code was e-mailed to the configured address only');
ok((await c.req('POST', '/auth/email/verify', { json: { code: '000000' } })).status === 401, 'incorrect e-mail code rejected');
// expiry
const sidKey = [...kvs.m.keys()].find(k => k.startsWith('sess:')), sobj = JSON.parse(kvs.m.get(sidKey).v); const realExp = sobj.emailExp; sobj.emailExp = Date.now() - 1000; kvs.m.get(sidKey).v = JSON.stringify(sobj);
r = await c.req('POST', '/auth/email/verify', { json: { code: mailCode() } }); ok(r.status === 410, 'expired e-mail code rejected (410)');
await c.req('POST', '/auth/email/send', { json: {} }); const code1 = mailCode();
r = await c.req('POST', '/auth/email/verify', { json: { code: code1 } }); ok(r.status === 200 && r.data.stage === 'full', 'correct e-mail code grants a full session');
const fullCookie = { ...c.jar }; st = await c.status(); ok(st.stage === 'full', 'stage = full');
// reuse
const c2 = new Client(); await c2.githubLogin(); await c2.status(); await c2.req('POST', '/auth/totp/verify', { json: { code: await codeFor(secret, 1) } }); await c2.req('POST', '/auth/email/send', { json: {} });
r = await c2.req('POST', '/auth/email/verify', { json: { code: code1 } }); ok(r.status === 401, 'previously used e-mail code is rejected on another login (bound to its own session, single use)');
// ===== 5. TOTP verify on fresh login: wrong, replay, correct =====
const c3 = new Client(); await c3.githubLogin(); st = await c3.status(); ok(st.totpEnrolled === true, 'enrolled authenticator is used on later logins');
ok((await c3.req('POST', '/auth/totp/verify', { json: { code: '123456' } })).status === 401, 'wrong TOTP rejected');
r = await c3.req('POST', '/auth/totp/verify', { json: { code: goodEnroll } }); ok(r.status === 401, 'replay of an already used TOTP code rejected');
{ const rec = JSON.parse(kvs.m.get('totp').v); rec.lastCounter = totpCounter() - 5; kvs.m.get('totp').v = JSON.stringify(rec); } // simulate the next 30 s step
r = await c3.req('POST', '/auth/totp/verify', { json: { code: await codeFor(secret, 1) } }); ok(r.status === 200, 'fresh TOTP code accepted');
for (const k of [...kvs.m.keys()]) if (k.startsWith('rl:emailsend')) kvs.m.delete(k);
// brute force on email: 5 wrong -> session destroyed
await c3.req('POST', '/auth/email/send', { json: {} }); let last; for (let i = 0; i < 5; i++) last = await c3.req('POST', '/auth/email/verify', { json: { code: '111111' } });
ok(last.status === 429, 'after 5 wrong e-mail codes the login attempt is locked'); r = await c3.req('POST', '/auth/email/verify', { json: { code: mailCode() } }); ok(r.status === 401, 'even the correct code no longer works (session destroyed)');
// rate limit e-mail requests
{ const rec = JSON.parse(kvs.m.get('totp').v); rec.lastCounter = totpCounter() - 5; kvs.m.get('totp').v = JSON.stringify(rec); }
const c4 = new Client(); await c4.githubLogin(); await c4.status(); await c4.req('POST', '/auth/totp/verify', { json: { code: await codeFor(secret, 0) } });
for (const k of [...kvs.m.keys()]) if (k.startsWith('rl:emailsend')) kvs.m.delete(k);
const sends = []; for (let i = 0; i < 5; i++) sends.push((await c4.req('POST', '/auth/email/send', { json: {} })).status);
ok(sends.slice(0, 3).every(s => s === 200) && sends[3] === 429, 'e-mail code requests are rate limited (3 per 15 minutes, then 429): ' + sends.join(','));
for (const k of [...kvs.m.keys()]) if (k.startsWith('rl:emailsend')) kvs.m.delete(k);
// ===== 6. protected API with the full session =====
const A = new Client(); A.jar = fullCookie; await A.status();
ok((await A.req('GET', '/api/session')).data.authenticated === true, 'full session reaches the API');
ok((await new Client().req('PUT', '/api/draft/about', { json: { data: {} }, csrf: false })).status === 401, 'unauthenticated write rejected (401)');
ok((await A.req('PUT', '/api/draft/about', { json: { data: {} }, csrf: false })).status === 403, 'write without CSRF token rejected');
ok((await A.req('PUT', '/api/draft/about', { json: { data: {} }, origin: 'https://evil.example' })).status === 403, 'write from another origin rejected');
ok((await A.req('PUT', '/api/draft/../secret', { json: { data: {} } })).status === 404, 'unknown / traversal content name rejected');
const cors = await fetch(API + '/api/session', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }); ok(cors.status === 403, 'CORS preflight from another origin refused');
const pre = await fetch(API + '/api/session', { method: 'OPTIONS', headers: { Origin: ORIGIN } }); ok(pre.headers.get('access-control-allow-origin') === ORIGIN && pre.headers.get('access-control-allow-credentials') === 'true', 'CORS allows only the admin origin');
// content CRUD + publish
const got = (await A.req('GET', '/api/content/contact')).data; ok(got.published && got.published.data.email, 'reads published content from the repository');
const bad = await A.req('PUT', '/api/draft/contact', { json: { data: { ...got.published.data, github: 'https://evil.example/x', instagram: 'javascript:alert(1)' } } }); ok(bad.status === 422 && bad.data.errors.length >= 2, 'invalid draft rejected with field errors (422)');
const edited = { ...got.published.data, email: 'new@example.com' }; ok((await A.req('PUT', '/api/draft/contact', { json: { data: edited } })).status === 200, 'valid draft saved');
ok(((await A.req('GET', '/api/preview/contact')).data).email === 'new@example.com', 'preview returns the draft');
ok(JSON.parse(gh.state.files()['data/contact.json']).email !== 'new@example.com', 'saving a draft does not change the repository');
const before = gh.state.commits.length; gh.state.canPush = false; r = await A.req('POST', '/api/publish', { json: { names: ['contact'] } }); ok(r.status === 403, 'publish blocked when the token cannot write');
ok((await A.req('GET', '/api/drafts')).data.drafts.length === 1, 'draft preserved after a failed publish'); ok((await A.req('GET', '/api/dashboard')).data.publishing.ok === false, 'dashboard reports the publishing failure');
gh.state.canPush = true; gh.state.failNextCommit = true; r = await A.req('POST', '/api/publish', { json: { names: ['contact'] } }); ok(r.status === 502 && (await A.req('GET', '/api/drafts')).data.drafts.length === 1, 'GitHub error → 502, draft preserved');
r = await A.req('POST', '/api/publish', { json: { names: ['contact'] } }); ok(r.status === 200 && r.data.commit.sha, 'publish succeeds and returns the commit');
ok(JSON.parse(gh.state.files()['data/contact.json']).email === 'new@example.com' && gh.state.commits.length === before + 1 && gh.state.commits[0].message.startsWith('admin: update contact'), 'a real commit changed data/contact.json');
ok((await A.req('GET', '/api/drafts')).data.drafts.length === 0, 'draft removed after publish');
ok((await A.req('POST', '/api/publish', { json: { names: ['contact'] } })).status === 400, 'publishing with no draft refused');
// add / edit / delete list items (games)
const games = (await A.req('GET', '/api/content/games')).data.published.data; const n0 = games.games.length;
const g2 = { ...games, games: [...games.games, { id: 'new-game', title: 'New Game', category: 'Arcade', description: 'x', playUrl: 'https://example.com/play', repositoryUrl: 'https://github.com/me/new-game', art: 'grid', thumbnail: '', screenshots: [], featured: false, initial: false, playLabel: 'PLAY' }] };
await A.req('PUT', '/api/draft/games', { json: { data: g2 } }); await A.req('POST', '/api/publish', { json: { names: ['games'] } });
ok(JSON.parse(gh.state.files()['data/games.json']).games.length === n0 + 1, 'item added and published');
const g3 = { ...g2, games: g2.games.filter(g => g.id !== 'new-game').map(g => g.id === games.games[0].id ? { ...g, title: 'Renamed' } : g) };
await A.req('PUT', '/api/draft/games', { json: { data: g3 } }); await A.req('POST', '/api/publish', { json: { names: ['games'] } });
const after = JSON.parse(gh.state.files()['data/games.json']).games; ok(after.length === n0 && after[0].title === 'Renamed', 'item edited and deleted, then published');
// media
const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 1, 2, 3, 4]).toString('base64');
r = await A.req('POST', '/api/media', { json: { folder: 'projects', filename: 'My Shot!.PNG', dataBase64: png } }); ok(r.status === 200 && r.data.path === 'assets/projects/my-shot-.png' && gh.state.files()[r.data.path], 'valid image uploaded and committed with a sanitised name');
ok((await A.req('POST', '/api/media', { json: { folder: 'projects', filename: 'x.png', dataBase64: Buffer.from('<?php echo 1;').toString('base64') } })).status === 400, 'file whose content is not an image is rejected');
ok((await A.req('POST', '/api/media', { json: { folder: '../data', filename: 'x.png', dataBase64: png } })).status === 400, 'path traversal folder rejected');
ok((await A.req('POST', '/api/media', { json: { folder: 'projects', filename: 'x.svg', dataBase64: png } })).status === 400, 'SVG / unsupported type rejected');
ok((await A.req('POST', '/api/media', { json: { folder: 'projects', filename: 'big.png', dataBase64: Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47]), Buffer.alloc(6.5 * 1024 * 1024)]).toString('base64') } })).status === 413, 'file over 6 MB rejected');
ok((await A.req('POST', '/api/media', { json: { folder: 'projects', filename: 'my-shot-.png', dataBase64: png } })).status === 409, 'overwriting an existing file refused');
const lib = (await A.req('GET', '/api/media')).data.files; ok(lib.some(f => f.path === 'assets/img/portrait.jpg') && lib.find(f => f.path === 'assets/img/unused.png').usedBy.length === 0, 'media library lists files with usage');
// reference protection: reference an uploaded image in a draft then try to delete
const cur = (await A.req('GET', '/api/content/about')).data.published.data; await A.req('PUT', '/api/draft/about', { json: { data: { ...cur, images: { ...cur.images, portrait: 'assets/projects/my-shot-.png' } } } });
r = await A.req('DELETE', '/api/media', { json: { path: 'assets/projects/my-shot-.png' } }); ok(r.status === 409 && r.data.usedBy.includes('about'), 'deleting a referenced image warns (409) instead of deleting');
r = await A.req('DELETE', '/api/media', { json: { path: 'assets/img/unused.png' } }); ok(r.status === 200 && !gh.state.files()['assets/img/unused.png'], 'unused image deleted via commit');
ok((await A.req('DELETE', '/api/media', { json: { path: 'data/about.json' } })).status === 400, 'cannot delete non-media files through the media API');
// dashboard / activity / security
const dash = (await A.req('GET', '/api/dashboard')).data; ok(dash.counts.games === n0 && dash.counts.projects > 0 && dash.site.repository === 'me/portfolio' && dash.recent.length > 0, 'dashboard shows real counts from the repository');
const act = (await A.req('GET', '/api/activity')).data.entries; const types = new Set(act.map(a => a.type));
ok(['login_success', 'verification_failed', 'draft_saved', 'published', 'media_uploaded', 'login_rejected'].every(t => types.has(t)), 'activity log recorded logins, failures, edits, publishing and uploads');
const actStr = JSON.stringify(act); ok(!actStr.includes(secret.replace(/ /g, '')) && !actStr.includes(code1) && !actStr.includes('tok-owner') && !actStr.includes('ghp_test'), 'activity log contains no OTPs, tokens or secrets');
// idle expiry, absolute expiry
let sk = [...kvs.m.keys()].filter(k => k.startsWith('sess:')).find(k => JSON.parse(kvs.m.get(k).v).stage === 'full'); let so = JSON.parse(kvs.m.get(sk).v);
so.lastSeen = Date.now() - 61 * 60 * 1000; kvs.m.get(sk).v = JSON.stringify(so); ok((await A.req('GET', '/api/session')).status === 401, 'session expires after 60 minutes idle');
// new full session for expiry / logout / revoke checks
async function fullLogin() { const x = new Client(); await x.githubLogin(); await x.status(); const rec = JSON.parse(kvs.m.get('totp').v); await x.req('POST', '/auth/totp/verify', { json: { code: await codeFor(secret, 1) } }).then(async rr => { if (rr.status !== 200) { /* counter already consumed: wait for next step by forcing lastCounter back */ rec.lastCounter = 0; kvs.m.get('totp').v = JSON.stringify(rec); await x.req('POST', '/auth/totp/verify', { json: { code: await codeFor(secret, 1) } }); } }); await x.req('POST', '/auth/email/send', { json: {} }).then(async rr => { if (rr.status === 429) { for (const k of [...kvs.m.keys()]) if (k.startsWith('rl:emailsend')) kvs.m.delete(k); await x.req('POST', '/auth/email/send', { json: {} }); } }); await x.req('POST', '/auth/email/verify', { json: { code: mailCode() } }); await x.status(); return x; }
const B = await fullLogin(); ok((await B.req('GET', '/api/session')).status === 200, 'new full login works');
const key = [...kvs.m.keys()].filter(k => k.startsWith('sess:')).find(k => JSON.parse(kvs.m.get(k).v).stage === 'full' && JSON.parse(kvs.m.get(k).v).csrf === B.csrf); const so2 = JSON.parse(kvs.m.get(key).v);
so2.exp = Date.now() - 1; kvs.m.get(key).v = JSON.stringify(so2); ok((await B.req('GET', '/api/session')).status === 401, 'session expires at its absolute limit');
const C2 = await fullLogin(); const oldJar = { ...C2.jar }; r = await C2.req('POST', '/auth/logout', { json: {} }); ok(r.status === 200 && (await C2.req('GET', '/api/session')).status === 401, 'logout ends the session');
const replay = new Client(); replay.jar = oldJar; ok((await replay.req('GET', '/api/session')).status === 401, 'the old cookie is useless after logout (server-side revocation)');
const D = await fullLogin(); const E = await fullLogin(); ok((await D.req('POST', '/api/security/revoke-sessions', { json: {} })).status === 200 && (await E.req('GET', '/api/session')).status === 401, 'revoke-all-sessions invalidates other sessions');
// tampered cookie
const T = new Client(); T.jar = { sb_sess: 'abc.def' }; ok((await T.req('GET', '/api/session')).status === 401, 'forged cookie rejected');
await gh.close(); await w.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
