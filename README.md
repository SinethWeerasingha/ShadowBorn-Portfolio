# SHADOWBORN

Personal engineering portfolio of M. Sineth Chanthula Weerasingha.
**THINK BEYOND. BUILD WHAT'S NEXT.**

A static website: a landing page, an interactive Silverstone circuit (Explore) and nine independent module pages.
Plain HTML, CSS and vanilla JavaScript. No build step, no framework, no backend.

## Run it

```bash
cd SHADOWBORN
python -m http.server 8080
```

Open <http://localhost:8080>. (Opening `index.html` by double-click also works, but a local server is recommended: the
GitHub API, certificate detection and image detection need `http://`.) Google Fonts load from the web and fall back to system fonts offline.

## Pages

| Page | File |
|---|---|
| Landing | `index.html` |
| Explore (Silverstone circuit, 9 checkpoints) | `explore.html` |
| 01 About Me | `modules/module-01-about.html` |
| 02 Journey Log | `modules/module-02-journey.html` |
| 03 Education | `modules/module-03-education.html` |
| 04 Work | `modules/module-04-work.html` |
| 05 Engineering Lab | `modules/module-05-engineering-lab.html` |
| 06 Photography | `modules/module-06-photography.html` |
| 07 Game Studio | `modules/module-07-game-studio.html` |
| 08 Contact (includes all social links) | `modules/module-08-contact.html` |
| 09 Hobbies | `modules/module-09-hobbies.html` |

Every module has Previous / Explore / Home / Next links (the module order loops: after 09 comes 01, like a lap of the circuit).

## Folder structure

```
index.html, explore.html     top-level pages
modules/                     the nine module pages (each loads on its own)
assets/css/                  tokens.css (colours, fonts), global.css, navigation.css, components.css, landing.css, explore.css
assets/css/modules/          one stylesheet per module, every selector scoped to .m01 … .m09
assets/js/                   config.js (modules, routes, external links), theme.js, preview.js, navigation.js, interactions.js, landing.js, explore.js
assets/js/modules/           one script per module (about, journey, education, engineering, photography, game-studio, contact, hobbies)
assets/img, certificates, photography/<category>, hobbies/{f1,pubg}, games/<slug>   your files go here
admin/                       admin console (login.html, index.html, admin.js, …)
data/                        editable content (JSON) read by the public modules
worker/                      Cloudflare Worker: admin API + tests
docs/                        PROJECT_STRUCTURE.md, ASSET_GUIDE.md, INTEGRATION_NOTES.md, ADMIN_PANEL_SETUP.md, …
```

Edit colours and fonts **only** in `assets/css/tokens.css`. Edit module names, routes and social URLs in `assets/js/config.js`.
Paths in `config.js` are written relative to the site root; `SB.url()` converts them so they work from `index.html` and from `modules/`.

## Add photographs, certificates and screenshots

The full list of expected filenames is in [`docs/ASSET_GUIDE.md`](docs/ASSET_GUIDE.md). In short:

- **Photographs:** About Me / Work images go in `assets/img/` (exact filenames in the guide). Gallery photos go in
  `assets/photography/<portraits|events|birthdays|automotive|wildlife|conceptual|other>/` and are registered in `GALLERY_DATA`
  (`assets/js/modules/photography.js`; the Manage tool in Module 06 generates the lines for you).
- **Certificates:** put the 35AWARDS PDFs in `assets/certificates/` with the listed names, and the two Udemy images as listed. They are detected automatically.
- **PUBG screenshots:** `assets/hobbies/pubg/career-stats.png`, `profile.png`, `gameplay-01.jpg`, … Hide the UID/birthday if you do not want them public.
- Until a file exists, its slot shows a labelled placeholder (category, expected filename, location). Layouts never break.

## Add a future game

1. In `assets/js/modules/game-studio.js`, add an object to `GAMES` (id, title, category, description, `playUrl`, repository URL).
2. Optional: self-host the build in `assets/games/<slug>/` and use `../assets/games/<slug>/index.html` as `playUrl`.

## Deploy to GitHub Pages

1. Push the **contents of this folder** (so `index.html` is at the repository root) to a GitHub repository.
2. Settings → Pages → *Deploy from a branch* → `main` / root.
3. The site is served at `https://<user>.github.io/<repo>/`. All paths are relative, so project sites work. `.nojekyll` is included.

## Theme and preview

Dark/light theme and the Desktop/Mobile preview switch are in the header of every page and are remembered across pages
(`localStorage` keys `sb-theme`, `sb-preview`). Layouts use container queries on `#app`, so the 390px mobile preview behaves like a real phone.

## Admin console (`/admin/`)
Private content and image management with a three-step login (GitHub OAuth → authenticator code → e-mail code), backed by the Cloudflare Worker in `worker/`.
Editable content lives in `data/*.json`; the public modules read it. Full step-by-step setup: [`docs/ADMIN_PANEL_SETUP.md`](docs/ADMIN_PANEL_SETUP.md). Until `SB.API` (in `assets/js/config.js`) is set, the console shows a setup message and the site works exactly as before.

## Notes

- Module 05 reads the public GitHub REST API for the user set in `config.js` (rate limits apply; results are cached).
- Photographs, images and content are published through the admin console (it commits to the repository). The old browser-local upload tools are hidden (see `docs/ADMIN_NOTES.md`).
