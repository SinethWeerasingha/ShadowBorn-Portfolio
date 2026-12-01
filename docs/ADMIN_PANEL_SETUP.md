# ADMIN PANEL — complete setup

The admin console lets the owner edit portfolio content and upload images from a browser. GitHub Pages is static, so a small
backend (a **Cloudflare Worker**, folder `worker/`) does everything that must be secret: it checks the three verification steps,
validates every change and writes to the GitHub repository. The console (`/admin/`) is just a browser front end.

```
/admin/ (GitHub Pages)  →  Worker API (Cloudflare)  →  GitHub REST API  →  commit  →  GitHub Pages redeploys
```

**What is real and what needs you.** All code is implemented and was tested against a local fake of GitHub and the e-mail provider
(see *Testing*). It has **not** been run against your real Cloudflare, GitHub OAuth app or e-mail account, because those need your
credentials. Follow the steps below once; nothing here contains real secrets.

## 1. Three-step login (all enforced by the Worker)

| Step | What | Where it is enforced |
|---|---|---|
| 1 | GitHub OAuth. Only the account whose **numeric ID** equals `ADMIN_GITHUB_ID` passes (the username from the browser is never used). | `/auth/github/callback` |
| 2 | 6-digit TOTP from an authenticator app. Secret is generated server-side, shown once as a QR code at enrolment, stored AES-256-GCM encrypted, never returned again. Codes cannot be replayed. | `/auth/totp/*` |
| 3 | 6-digit code e-mailed to `ADMIN_EMAIL`: random, 5 minutes, single use, 5 attempts, max 3 e-mails per 15 minutes. | `/auth/email/*` |

Only after step 3 does the Worker issue the real session (new random ID, HttpOnly + Secure cookie, 8 h absolute, 60 min idle,
server-side revocable, CSRF token required for every write, Origin must equal `ALLOWED_ORIGIN`). Every `/api/*` route re-checks the session.
There is no registration page and `?admin=1`-style switches do not exist.

## 2. Prerequisites
- A Cloudflare account (free plan is enough) and Node.js 18+ on your computer.
- The repository `SinethWeerasingha/ShadowBorn-Portfolio` with GitHub Pages serving the `main` branch root.
- The project files from this folder pushed to that repository (including `admin/`, `data/`, `assets/js/data.js`, `assets/js/site.js`, `worker/`).

## 3. Create the Cloudflare Worker
```bash
cd worker
npm install                      # installs wrangler
npx wrangler login
npx wrangler kv namespace create ADMIN_KV
```
Copy the printed `id` into `wrangler.toml` (`[[kv_namespaces]] id = "…"`). Check the `[vars]` block: repository owner/name/branch,
`ALLOWED_ORIGIN` (`https://sinethweerasingha.github.io`) and `ADMIN_URL` (`https://sinethweerasingha.github.io/ShadowBorn-Portfolio/admin`).

## 4. GitHub OAuth App (step 1)
1. GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**.
2. Homepage URL: your Pages URL. **Authorization callback URL:** `https://<your-worker-host>/auth/github/callback`
   (the worker host is printed by `wrangler deploy`, e.g. `shadowborn-admin.<account>.workers.dev`; you can create the app first with a placeholder and edit it after step 8).
3. Generate a client secret. Keep **Client ID** and **Client secret** for step 7.
4. Find your numeric GitHub ID: open `https://api.github.com/users/SinethWeerasingha` and copy the `"id"` value (a number). This is `ADMIN_GITHUB_ID`.

## 5. Repository access token (publishing)
Create a **fine-grained personal access token** (GitHub → Settings → Developer settings → Fine-grained tokens):
- Resource owner: you; **Repository access: Only select repositories → ShadowBorn-Portfolio**
- Permissions: **Contents: Read and write**, **Metadata: Read-only**. Nothing else.
- Set an expiry and put a reminder in your calendar to rotate it.

The Worker only ever uses this token with the one configured repository, and only for `data/<name>.json` and `assets/…` images
(fixed allow-lists in `src/schemas.js` and `src/index.js`); the browser cannot choose a repository or an arbitrary path.
(A GitHub App installation token would also work but needs a small code change to mint the token; the fine-grained token is the supported path.)

## 6. E-mail provider (step 3) — Resend
1. Create an account at resend.com and an **API key** (sending access).
2. For `EMAIL_FROM` either verify a domain you own, or while testing use `onboarding@resend.dev` (Resend only delivers that sender to your own account address, which is exactly what is needed here).
3. `ADMIN_EMAIL` is the address that receives the codes (use the one registered with Resend if using the test sender).
Any provider with a similar JSON API can be swapped in `sendEmail()` in `src/github.js`.

## 7. Secrets (never commit them)
Generate two random keys:
```bash
openssl rand -base64 32     # → SESSION_SECRET
openssl rand -base64 32     # → TOTP_ENC_KEY  (must decode to exactly 32 bytes)
```
Then set each secret (you are prompted for the value):
```bash
npx wrangler secret put ADMIN_GITHUB_ID
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TOTP_ENC_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
npx wrangler secret put GITHUB_TOKEN
```
For local `wrangler dev`, put the same names in `worker/.dev.vars` (git-ignored) — plus `INSECURE_COOKIES=1` and `COOKIE_SAMESITE=Lax`.

## 8. Deploy and connect the console
```bash
npx wrangler deploy              # prints https://shadowborn-admin.<account>.workers.dev
```
1. Put that URL (no trailing slash) in the OAuth App callback (`…/auth/github/callback`).
2. Edit `assets/js/config.js` → `SB.API='https://shadowborn-admin.<account>.workers.dev';` then commit and push. (This single value is used by `/admin/` and by `?preview=1`.)
3. Wait for GitHub Pages to redeploy, then open `https://sinethweerasingha.github.io/ShadowBorn-Portfolio/admin/`.

## 9. First sign-in and authenticator enrolment
1. Press **Continue with GitHub** and authorise with the account whose ID you configured (any other account is rejected).
2. First time only: scan the QR code with Google Authenticator, Microsoft Authenticator or Authy (or type the shown key), enter the 6-digit code.
3. A code arrives by e-mail; enter it. You are in. Later sign-ins: GitHub → authenticator code → e-mail code.

Lost phone? Enrolment is deliberately impossible once an authenticator exists. Delete the `totp` key to re-enrol:
`npx wrangler kv key delete totp --binding ADMIN_KV --remote`, then sign in again.
Revoke every session at any time: **Security Settings → Sign out everywhere**.

## 10. Using the console
- **Edit** any section → **Save draft** (private, stored in the Worker) → **Preview** (opens the real page with `?preview=1`; only the authenticated admin sees draft content, everyone else gets published data) → **Publish changes** (one Git commit; shown with its SHA). “Published” appears only after GitHub confirmed the commit; a failed publish keeps your draft.
- **Discard changes** restores the published version. Unsaved edits trigger a browser warning before leaving, and the header shows the pending count.
- **Media Library** uploads images to `assets/<folder>/` (resized to ≤ 2400 px WebP in the browser, ≤ 6 MB, content-type checked on the server) and warns before deleting an image that content still references.
- **GitHub Publishing** publishes several sections in one commit. **Security Settings** shows the private activity log (logins, failures, edits, uploads, publishing; never codes or tokens).

## 11. What the console manages (and what it does not)
Managed JSON files in `data/`: `about`, `journey`, `education`, `work`, `engineering-lab`, `photography`, `games`, `hobbies`, `contact`, `settings`. The public modules read these files; if one is missing or invalid the module shows a short notice instead of breaking.
- Contact e-mail and social links, About introduction / biography / skills / image paths, Work status and optional experience entries, Journey timeline, Education tables and certificates, Engineering Lab projects (repository URLs must be github.com), photography gallery, games (thumbnail and screenshots), Hobbies images and PUBG data, site title / description / footer / accent colours / favicon.
- **Not** managed (still in code): the 23 photography award records (`CERTIFICATE_DATA` in `photography.js`), page section headings and fixed marketing copy, the Silverstone circuit artwork, and navigation. Open Graph tags and the document title are applied by JavaScript (`site.js`), which browsers honour but social-media crawlers usually do not; for crawler-visible tags edit the `<meta>` tags in the HTML.
- The Engineering Lab still lists live GitHub repositories; admin projects are curated overrides/additions keyed by repository URL.

## 12. Security notes and limits
- Secrets exist only as Worker secrets; the browser never receives a GitHub token, OAuth secret, TOTP secret (after enrolment) or e-mail key. Responses are `no-store`; CORS allows only `ALLOWED_ORIGIN`.
- **Cookies across sites:** `github.io` and `workers.dev` are different sites, so the session cookie is `SameSite=None; Secure; HttpOnly`. Chrome accepts this; Safari and Firefox (with tracking protection) may block third-party cookies and make sign-in loop. The robust fix is a custom domain for both (for example `www.example.com` for Pages and `api.example.com` for the Worker) with `COOKIE_SAMESITE = "Lax"`.
- Rate limits use Workers KV counters (good against casual brute force, not strictly atomic). For a hard guarantee, move them to a Durable Object. Brute force is also capped per login attempt (5 wrong codes destroy it).
- The worker source is public in the repository (it contains no secrets). Anyone can read how it works; they still cannot pass step 1.
- Rotate `GITHUB_TOKEN` before it expires and whenever you suspect exposure.

## 13. Testing
```bash
cd worker && npm test            # 12 crypto/TOTP/QR checks + 70 API checks (unauthorised account, wrong/expired/reused codes,
                                 # CSRF/origin/CORS, session expiry/logout/revocation, CRUD, publish commits, media rules, activity log)
python3 worker/test/e2e.py       # from the project root; real Chromium drives /admin/ against the Worker (needs: pip install playwright)
```
After deploying for real, run through once: sign in with a different GitHub account (must be rejected), enter a wrong code at each step, edit Contact → Save draft → Preview → Publish, confirm the commit appears on GitHub and the site updates, upload and delete a test image, sign out.

## 14. Troubleshooting
| Symptom | Fix |
|---|---|
| Login page says “API not configured” | set `SB.API` in `assets/js/config.js`, push |
| “Server not configured: missing …” | a secret/var is missing — `wrangler secret list`, `wrangler.toml` |
| Redirect back with `error=oauth` | callback URL in the OAuth app must exactly equal `https://<worker-host>/auth/github/callback` |
| `error=unauthorized` | `ADMIN_GITHUB_ID` is not the numeric ID of the account you signed in with |
| Signed in but console bounces to login | third-party cookies blocked — see *Cookies across sites* |
| “The configured GitHub token cannot write” | token lacks Contents: Read and write, or does not include this repository |
| E-mail never arrives | check Resend logs, `EMAIL_FROM` / sender verification |
