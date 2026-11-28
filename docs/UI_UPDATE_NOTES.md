# UI UPDATE — 11 changes

1. Explore: checkpoints (SVG `role="button"`, `tabindex="0"`, Enter/Space) and mobile list items only *select*; the panel shows number, category, title, description, status and **OPEN MODULE NN →** (URL from `SB.MODULES`). Hover still previews; click locks; the URL changes only when Open Module is used. (Also fixed: the panel no longer re-renders on blur, which could swallow the first click on the button.)
2. Shared top navigation (`.sb-top`): breadcrumb row, then `[ ← BACK TO SILVERSTONE CIRCUIT ]` (left) and `[ NEXT MODULE: NN / NAME → ]` (right), on all nine modules; 09 → 01. Old per-module top rows removed.
3. Breadcrumb: `SHADOWBORN / COMMAND ROUTE` muted, `MODULE NN / TITLE` red with `aria-current="page"`, dark and light.
4. Back/Next links share one style (IBM Plex Mono, uppercase, red underline, red hover); they wrap/stack below 520px.
5. About Me closing cards now read 02 / 05 / 08.
6. Photography hero: `MODULE 06 / VISUAL ARCHIVE` removed.
7. Game Studio hero: `.mono.ident` row removed.
8. Game library heading: `GAME LIBRARY` eyebrow + `CHOOSE A GAME` Space Grotesk heading (IDs/JS untouched).
9. Interactive projects section: editorial two-column layout (stacked on mobile), wording unchanged.
10. Hobbies: top jump bar removed (`#f1`, `#pubg` kept).
11. Public developer instructions removed (Hobbies IMAGE SETUP, Photography deployment guide and notes, "add your own photo" placeholder labels). Owner tools are hidden unless owner mode is on (see `ADMIN_NOTES.md`).

Also fixed: Game Studio sections had no side gutters.
