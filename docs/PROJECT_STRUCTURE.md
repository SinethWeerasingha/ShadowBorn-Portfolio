# PROJECT STRUCTURE

```
SHADOWBORN/
├── index.html                 landing page (hero, radar, boot sequence)
├── explore.html               Silverstone circuit with nine checkpoint links + mobile module list
├── README.md  .nojekyll
├── modules/module-01-about.html … module-09-hobbies.html
├── assets/
│   ├── css/
│   │   ├── tokens.css         colours (dark/light), fonts, spacing, circuit colours  — the only place they are defined
│   │   ├── global.css         reset, body, #app size container, mobile-preview column, .module wrapper
│   │   ├── navigation.css     header, mobile menu, breadcrumbs, previous/explore/home/next bar
│   │   ├── components.css     grid backdrop, image placeholder (.sb-ph), buttons, toast, keyframes
│   │   ├── landing.css        landing page + boot overlay
│   │   ├── explore.css        circuit, checkpoint panel, mobile list   (supporting file)
│   │   └── modules/*.css      one per module, scoped to .m01 … .m09
│   ├── js/
│   │   ├── config.js          SB.MODULES, SB.ROUTES, SB.EXTERNAL, SB.ASSETS, SB.IMAGES, SB.url()
│   │   ├── theme.js           theme apply/persist (loaded in <head> so there is no flash)
│   │   ├── preview.js         desktop/mobile preview state
│   │   ├── navigation.js      active link, burger menu, previous/next bar from config
│   │   ├── interactions.js    SB.reveal() scroll reveals
│   │   ├── landing.js         canvas network, boot sequence
│   │   ├── explore.js         circuit build, hover/select, preselect  (supporting file)
│   │   └── modules/           about, journey, education, engineering, photography, game-studio, contact, hobbies
│   └── img, certificates, photography/*, hobbies/*, games/*     your assets
└── docs/
```

## How a module page is assembled
`<html data-root="../">` → shared CSS (tokens, global, navigation, components) → module CSS →
`<div id="app">` containing the shared `<header id="hd">`, optional breadcrumbs, `<div class="module mNN">` content, the module-navigation bar and footer →
scripts (`defer`): config, navigation, preview, module script, interactions. `theme.js` is the only blocking script (tiny, in `<head>`).

Toasts, the photography lightbox and similar `position:fixed` overlays sit **outside** `#app` (the size container would otherwise become their containing block).

## Relative paths
| From | CSS / JS | Pages |
|---|---|---|
| `index.html`, `explore.html` | `assets/css/…`, `assets/js/…` | `modules/module-0X-….html` |
| `modules/*.html` | `../assets/css/…`, `../assets/js/…` | sibling file names, `../index.html`, `../explore.html` |
