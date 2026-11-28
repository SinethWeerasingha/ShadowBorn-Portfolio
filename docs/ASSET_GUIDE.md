# ASSET GUIDE — where every image goes

Nothing in this project is generated, downloaded or invented. Every image slot below shows a labelled placeholder
(category, expected filename, location) until you add the real file, and the layout never breaks while files are missing.
Drop the files in with **exactly** these names; reload the page and they appear.

Only use photographs, certificates and screenshots that are genuinely yours (or that you have the right to use).

## 1. General images — `assets/img/`

| File | Used on | Ratio | Notes |
|---|---|---|---|
| `portrait.jpg` | Module 01 hero | 4:5 | Face near the top of the frame |
| `software.jpg` | Module 01, Dimensions card | 16:10 | Software / engineering visual |
| `ai.jpg` | Module 01, Dimensions card and AI ambition card | 16:10 | AI / ML visual |
| `game.jpg` | Module 01, Dimensions card | 16:10 | Game development visual |
| `photography.jpg` | Module 01, Dimensions card | 16:10 | Your own photograph |
| `lens-lines-1.jpg` | Module 01 (large slot) and Module 04 | ~3:2 | Lens & Lines featured photograph |
| `lens-lines-2.jpg` | Module 01 and Module 04 | 4:3 | Lens & Lines photograph 02 |
| `lens-lines-3.jpg` | Module 01 and Module 04 | 4:3 | Lens & Lines photograph 03 |
| `lens-lines-brand.jpg` | Module 04 | see slot | Lens & Lines brand image |
| `f1.jpg` | Module 01, Interests card | 16:10 | Formula 1 visual |
| `automotive.jpg` | Module 01, F1-photographer ambition card | 16:10 | Automotive / motorsport photograph |

The About Me paths are configured in `assets/js/config.js` (`SB.IMAGES`). Module 04 paths are in `modules/module-04-work.html`.

## 2. Certificates — `assets/certificates/`

### Education (Module 03)
| File | Course |
|---|---|
| `udemy-c-embedded-developers.jpg` | Udemy: C programming for embedded developers |
| `udemy-microcontroller-mcu2.jpg` | Udemy: Microcontroller programming (MCU2) |

(These two filenames are new: the original code had empty certificate slots. Change them in `assets/js/modules/education.js` if you prefer other names.)

### Photography awards (Module 06)
Put each PDF in `assets/certificates/` with the exact name below. Files that exist are detected automatically
(extensions searched are listed in `CERT_PROBE` in `assets/js/modules/photography.js`).

- `35awards_721_en.pdf`
- `35awards_751_en.pdf`
- `35awards_761_en.pdf`
- `35awards_770_en.pdf`
- `35awards_771_en.pdf`
- `35awards_780_en.pdf`
- `35awards_794_en.pdf`
- `35awards_797_en.pdf`
- `35awards_810_en.pdf`
- `35awards_811_en.pdf`
- `35awards_813_en.pdf`
- `35awards_829_en.pdf`
- `35awards_838_en.pdf`
- `35awards_918_en.pdf`
- `35awards_923_en.pdf`
- `35awards_933_en.pdf`
- `35awards_952_en.pdf`
- `35awards_979_en.pdf`
- `35awards_983_en.pdf`
- `35awards_994_en.pdf`
- `35awards_custom_910_en.pdf`
- `35awards2023_en.pdf`
- `35awards2024_en.pdf`

## 3. Photography gallery — `assets/photography/<category>/`

| Category folder | Gallery filter |
|---|---|
| `portraits/` | PORTRAITS |
| `events/` | EVENTS |
| `birthdays/` | BIRTHDAYS |
| `automotive/` | AUTOMOTIVE |
| `wildlife/` | WILDLIFE & NATURE |
| `conceptual/` | CONCEPTUAL |
| `other/` | OTHER |

Gallery photos are registered in `GALLERY_DATA` (`assets/js/modules/photography.js`). Fast way: open Module 06, press
**MANAGE UPLOADS**, add your photos (they are kept in your browser only), set title / category, press **Generate config**, and paste
the output over `CERT_ASSETS` and `GALLERY_DATA`. The generated paths already point into the category folders above.

## 4. Hobbies — `assets/hobbies/`

### Formula 1 — `assets/hobbies/f1/`
`hamilton.jpg`, `mercedes-team.jpg`, `toto-wolff.jpg`, `mercedes-w11.jpg`, `german-gp-2019-livery.jpg`, `british-gp-2020.jpg`,
`british-gp-2008.jpg`, `engineering.jpg`, `regulations.jpg`, `racecraft.jpg`

Use images you own or have a licence for.

### PUBG Mobile — `assets/hobbies/pubg/`
| File | Slot |
|---|---|
| `career-stats.png` | Career statistics screenshot |
| `profile.png` | Player profile screenshot |
| `gameplay-01.jpg` (then `gameplay-02.jpg` …) | Gameplay screenshots (your own) |

Hide personal details (UID, birthday) before publishing: see `PUBG_PRIVACY` in `assets/js/modules/hobbies.js`.

## 5. Games — `assets/games/`
Folders `grid-fall/`, `last-signal/`, `iron-front/` are prepared. The Game Studio currently plays the hosted GitHub Pages
builds, so these folders stay empty unless you choose to self-host (see `assets/games/README.txt`).
