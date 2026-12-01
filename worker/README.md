# worker/ — SHADOWBORN admin API

Cloudflare Worker (plain JavaScript, no dependencies at runtime). Full setup: `../docs/ADMIN_PANEL_SETUP.md`.

- `src/index.js` router, three-step login, sessions, content / media / publish endpoints
- `src/github.js` GitHub OAuth, REST and git-data calls; e-mail provider
- `src/schemas.js` content schemas (single source of truth for validation and for the editor forms)
- `src/util.js`, `src/qr.js` crypto helpers, TOTP, QR generator
- `test/` `npm test` (crypto, QR, 70 API checks against a fake GitHub); `python3 test/e2e.py` (browser end-to-end, needs Playwright)

Never commit secrets: `.dev.vars` is git-ignored; production secrets live in `wrangler secret`.
