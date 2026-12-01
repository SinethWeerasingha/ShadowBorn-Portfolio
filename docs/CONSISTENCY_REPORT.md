# DESIGN CONSISTENCY AUDIT — report

Method: every public page (landing, Explore, Modules 01–09) was loaded in Chromium and measured (computed styles, contrast, overflow, accessibility), then screenshotted in dark and light themes at 1440px (desktop) and 390px (mobile). There is no admin interface in this project.

## Inconsistencies found
| Area | Found |
|---|---|
| H1 | 64px – 168px at 1440px; line-height 0.92 – 1.05; letter-spacing −0.01em – −0.03em; uppercase on only 3 of 9 modules |
| H2 | 35px – 90px; uppercase on only 4 of 9 modules; closing statements 56 – 90px |
| Eyebrows (IBM Plex Mono) | 10.9px – 12px, weight 400/500, letter-spacing 1.3 – 2.1px |
| Spacing | content max-width 1120 / 1180 / 1200 / 1240 / none; page gutters 18 – 56px with seven different formulas; section spacing 48 – 120px; photography and game sections stretched edge to edge at 1920px |
| Footers | six modules had a private footer in addition to the shared one (duplicated labels); Explore had none; shared footer was 10px |
| Cards | education and engineering borders used a darker colour than every other module; journey cards had a 4px radius, all others square |
| Colours | hard-coded amber (#D9A400 / #d6a23a) for status; black text on the red "Back to Silverstone" button in Work (2.5 – 2.75:1) |
| Overflow | Education panels at 360px; Hobbies statistics at 768px and 1024px |
| Semantics | Modules 01 and 06 had no `<main>`; one unlabeled textarea (owner tool) |

## Corrections made
- **Central tokens** (`tokens.css`): type scale (`--fs-display`, `--fs-h1`, `--fs-h2`, `--fs-h2-close`, `--fs-h3`, line-height and letter-spacing tokens, eyebrow size/spacing), layout tokens (`--gutter`, `--content-max`, `--pad-x`, `--section-y`) and `--warn` (derived from the circuit gold). All sizes are container-based, so the Mobile preview and real phones match.
- Every module stylesheet now takes H1/H2/H3 size, line-height, letter-spacing, uppercase, eyebrow typography, gutters, content width and section spacing from those tokens. Layouts and content were not changed.
- One footer: the shared footer is larger (eyebrow typography, red tagline), aligned to the content gutter, and now also on Explore. Duplicate module footers were removed; the Work sentence and the Photography Instagram call-to-action were kept as closing blocks.
- Card borders unified on `--line`; journey card radius aligned (square); amber statuses use `--warn`; Work back button text is white on red.
- Fixed overflow (Education panels, Hobbies statistics), added `<main>` landmarks and the missing label.

## Testing actually performed
- **Desktop 1440 dark and light:** all 11 pages screenshotted and compared side by side; contrast measured for every text node. 
- **Mobile 390 dark and light:** all 11 pages screenshotted and compared; real 390px viewport and the Mobile preview (390px column) both checked for overflow on all pages.
- **Widths 360, 390, 430, 768, 1024, 1440, 1920:** horizontal overflow and out-of-viewport elements checked on all 11 pages: none.
- **Themes:** dark → light → every page → refresh → dark → every page → refresh keeps the choice; no page showed the wrong theme.
- **Header:** identical geometry on all 11 pages. **Breadcrumb:** current segment red, rest muted, both themes (all nine modules). **Explore:** select-then-open verified for all nine checkpoints (desktop and mobile list), keyboard Enter/Space, hover preview, selected checkpoint red in both themes.
- No JavaScript errors and no duplicate IDs on any page, in either theme.

## Remaining issues (not fixed)
- **Contrast of small brand-red/olive text:** with the specified palette, small red text measures 4.1 – 4.4:1 and white on #E34234 measures 4.12:1 (WCAG AA small text is 4.5:1); olive on dark surfaces 4.39:1. Changing it needs a decision on the palette (for example slightly darker/lighter text-only variants).
- **Intentional dark surfaces in both themes:** game player stage, photography lightbox, overlays on photographs, Work gallery band and Hobbies image captions use fixed dark colours so photographs and game frames stay legible.
- Game Studio: the loading layer inside the player uses an `h3` straight after the page `h1` (one skipped heading level).
- Card padding, button radius (2 – 4px) and H3 sizes still follow each module's content and were only partly unified.
- Not visually inspected: the 360 / 430 / 768 / 1024 / 1920 widths were checked by measurement only; light-theme appearance of the photography lightbox, Hobbies lightbox and form validation states were not opened and inspected; GitHub data (Module 05) and the hosted games could not be loaded from the offline test environment.
