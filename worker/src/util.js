/* SHADOWBORN admin API — crypto helpers (Web Crypto only; runs on Cloudflare Workers and Node 18+) */
const enc = new TextEncoder(), dec = new TextDecoder();

export const b64u = {
  encode(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  decode(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - str.length % 4) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); },
};
export const b64 = {
  encode(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); },
  decode(str) { return Uint8Array.from(atob(str), c => c.charCodeAt(0)); },
};
export const randomBytes = n => crypto.getRandomValues(new Uint8Array(n));
export const randomToken = (n = 32) => b64u.encode(randomBytes(n));

/* uniform random digit string (rejection sampling, no modulo bias) */
export function randomDigits(len = 6) {
  const max = 10 ** len, limit = Math.floor(0x100000000 / max) * max;
  let x; do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while (x >= limit);
  return String(x % max).padStart(len, '0');
}

async function hmacKey(secret) { return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); }
export async function hmacHex(secret, msg) {
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(msg)));
  return [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function sha256Hex(msg) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(msg)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
/* constant-time string comparison (compares digests of equal length) */
export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([sha256Hex('a:' + a), sha256Hex('a:' + b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0 && a.length === b.length;
}

/* AES-256-GCM for secrets at rest. keyB64 = base64 of 32 random bytes. Output: iv.ciphertext (base64url) */
async function aesKey(keyB64) {
  const raw = b64.decode(keyB64);
  if (raw.length !== 32) throw new Error('TOTP_ENC_KEY must be 32 bytes, base64 encoded');
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function encryptSecret(keyB64, plain) {
  const iv = randomBytes(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(keyB64), enc.encode(plain)));
  return b64u.encode(iv) + '.' + b64u.encode(ct);
}
export async function decryptSecret(keyB64, packed) {
  const [iv, ct] = packed.split('.');
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u.decode(iv) }, await aesKey(keyB64), b64u.decode(ct)));
}

/* base32 (RFC 4648) + TOTP (RFC 6238, SHA-1, 6 digits, 30 s) */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(bytes) {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export function base32Decode(str) {
  let bits = 0, val = 0; const out = [];
  for (const c of str.replace(/=+$/, '').toUpperCase()) { const i = B32.indexOf(c); if (i < 0) throw new Error('bad base32'); val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Uint8Array.from(out);
}
export async function hotp(secretBytes, counter, digits = 6) {
  const key = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const msg = new Uint8Array(8); let c = counter; for (let i = 7; i >= 0; i--) { msg[i] = c & 255; c = Math.floor(c / 256); }
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg)), o = h[19] & 15;
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}
export const totpCounter = (nowMs = Date.now()) => Math.floor(nowMs / 30000);
/* returns the matching time-step counter (accepting ±1 step for clock drift) or null */
export async function totpVerify(secretB32, code, nowMs = Date.now(), window = 1) {
  if (!/^\d{6}$/.test(code)) return null;
  const secret = base32Decode(secretB32), c0 = totpCounter(nowMs); let found = null;
  for (let d = -window; d <= window; d++) { if (await safeEqual(await hotp(secret, c0 + d), code)) found = c0 + d; }
  return found;
}
export const newTotpSecret = () => base32Encode(randomBytes(20));
export const otpauthUri = (secretB32, account, issuer) =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secretB32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
