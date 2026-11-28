# INTEGRATION NOTES

## Source → destination mapping

| Uploaded source | Destination | How it was integrated |
|---|---|---|
| Integrated app (`shadowborn/index.html`, `css/base.css`, `css/about.css`, `js/app.js`, `js/config.js`, `README.md`, `assets/img/README.txt`) — supplied as a text bundle | `index.html`, `explore.html`, `assets/css/{tokens,global,navigation,components,landing,explore}.css`, `assets/css/modules/about.css`, `assets/js/{config,theme,preview,navigation,interactions,landing,explore}.js`, `assets/js/modules/about.js`, `modules/module-01-about.html` | The single-page app was split into real pages. Landing hero/boot → `index.html` + `landing.css/js`. Silverstone circuit (original SVG path, sectors, corner markers, pit lane, start/finish, animated dot) → `explore.html` + `explore.css/js`, unchanged apart from the checkpoint list. About Me view → Module 01 with its original markup, rail and image-slot logic. Theme/preview/header → shared files. |
| `deepseek_html_20261125_5657cc.html` | not used as a source | Earlier standalone About Me prototype; the later integrated About Me from the app bundle (same content, tokens-based CSS) was used for Module 01. |
| `SHADOWBORN____Journey_Log___Module_02.html` | `modules/module-02-journey.html`, `assets/css/modules/journey.css`, `assets/js/modules/journey.js` | Timeline, milestone data, selection and staggered reveal kept. Its own header, theme/preview controls and hash router removed; "data-go" buttons became real links. |
| `shadowborn-module-03-education.html` | `module-03-education.html`, `education.css`, `education.js` | Tables, GPA panel, semester accordions kept. Footer prev/next replaced by the shared module bar. |
| `shadowborn-module-04-work.html` | `module-04-work.html`, `work.css` (no module script: shared `interactions.js` reveals) | Career intro, Lens & Lines section and image slots kept (paths now `../assets/img/…`). |
| `shadowborn-module-05-engineering-lab.html` | `module-05-engineering-lab.html`, `engineering.css`, `engineering.js` | GitHub API discovery, cache, search/filter/sort, loading and error states kept. Own ThemeManager and online badge removed; username read from `config.js`. |
| `shadowborn-module-06-photography.html` | `module-06-photography.html`, `photography.css`, `photography.js` | Certificates, gallery, filtering, IndexedDB upload, lightbox, edit, delete, reorder kept. MANAGE button moved from the old toolbar into the hero. Lightbox/dialog/toast sit outside `#app`. |
| `shadowborn-module-07-game-studio-fixed.html` | `module-07-game-studio.html`, `game-studio.css`, `game-studio.js` | Game selection, embedded player, reload, fullscreen, new tab, repo links, embed-failure handling kept. `DEBUG_MODE` set to `false`. |
| `shadowborn-module-08-contact.html` | `module-08-contact.html`, `contact.css`, `contact.js` | Contact info, socials, enquiry form, validation, mailto fallback, optional Formspree kept. |
| `shadowborn-module-09-hobbies.html` | `module-09-hobbies.html`, `hobbies.css`, `hobbies.js` | F1 and PUBG sections, uploads and lightbox kept. The section "jump" bar is now sticky below the global header. |

Originals are preserved unchanged in `SHADOWBORN-source-backup.zip` (next to the project ZIP).

## What changed (and why)

- **One shell:** each module had its own header, theme toggle, preview toggle, burger menu and token names. All were replaced by one header (`navigation.css`, `navigation.js`, `theme.js`, `preview.js`). Colours/fonts are defined once in `tokens.css`; module stylesheets use the shared token names (the 8 modules that used other names were renamed mechanically).
- **Scoping:** every module stylesheet is prefixed with `.m01 … .m09` so module class names (`.nav`, `.hero`, `.card`, `.grid` …) cannot collide with the shell or with each other.
- **Mobile preview:** viewport units (`vw`) and `@media` width queries in modules were converted to container units / `@container` so the 390px preview matches a real phone.
- **Explore:** now exactly **nine** checkpoints; the former Socials checkpoint (Stowe) was removed and socials live in Contact. Each checkpoint is a real link. On phones the circuit is replaced by a module list (every row is a link). Returning to Explore re-selects the last visited module.
- **Module 02 naming:** the old placeholder Timeline view in the app was superseded by the Journey Log module.
- **Navigation:** previous/next loops (09 → 01). Header links: Home, Explore, Contact.
- **Theme:** default is dark; the saved choice is shared by all pages. (The old app followed the system theme when nothing was saved.)
- **Small fixes:** Game Studio hero text was flush to the edge (padding fix); inline `onerror` handler in Hobbies exposed globally after scoping; duplicate IDs checked (none).
- **Additions you did not have:** a fifth social card (Lens & Lines Instagram, from the existing URL) in Contact; two certificate filenames for Education; automatic detection of dropped-in images (Hobbies) and certificate PDFs (Photography), so no code edit is needed to publish them.

## Needs your attention

1. **No images exist yet.** Every slot shows a placeholder; browsers log 404s for missing images and for certificate PDFs probed in `assets/certificates/` (set `CERT_PROBE=[]` in `photography.js` to stop the probing).
2. **Module 05** calls `api.github.com` unauthenticated (60 requests/hour per IP). It shows an error state with a retry button when blocked or offline.
3. **Module 07** embeds the hosted GitHub Pages builds; if one is down or blocks framing, the failure panel appears. Those games must stay deployed.
4. **Module 08** form: Formspree is not configured, so the form falls back to `mailto:`. Add your endpoint in `contact.js` (`FORM_CONFIG`).
5. **Module 06 uploads** live in the visitor's own browser (IndexedDB); to publish photos, add files to `assets/photography/…` and register them in `GALLERY_DATA`.
6. **Hobbies/PUBG:** check what personal details (UID, birthday) your screenshots show before publishing.
7. Fonts come from Google Fonts (needs internet; system fallbacks otherwise).

## Tests run (Chromium, local server)

Landing, Explore and all nine modules load independently with no JavaScript errors and no duplicate IDs; the only failed requests are the missing images/PDFs (expected) and external hosts unreachable from the test sandbox (GitHub API, hosted games, Google Fonts).
Boot → Explore hand-off, checkpoint click → module, Explore ↔ module with preselection, browser Back, previous/next/explore/home links on all nine modules (all return HTTP 200), theme persistence across pages, mobile preview on every page, 390px real-viewport layout, About rail, Journey milestone selection, Education accordions, Photography manage mode, Game Studio list, Contact validation, Hobbies jump links. 251 local `href`/`src` references checked; the only unresolved ones are the images you will add.
