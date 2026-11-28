# ADMIN NOTES (private / owner use)

There is no server-side admin dashboard in this static project yet. The owner-only tools that already existed are kept but hidden from visitors:

- **Owner mode:** open any page once with `?admin=1` (for example `modules/module-06-photography.html?admin=1`). This sets a flag in *that browser only*; `?admin=0` turns it off.
- **Photography (Module 06):** in owner mode the MANAGE UPLOADS button appears. Uploaded certificates and photographs are stored in the browser (IndexedDB) and are never visible to visitors. SAVE FILE → move files into `assets/certificates/` or `assets/photography/<category>/` → GENERATE CONFIG → paste the output over `CERT_ASSETS` and `GALLERY_DATA` in `assets/js/modules/photography.js` → commit and push.
- **Hobbies (Module 09):** in owner mode each image slot shows its asset status and a local "Preview image" button, and the "+ Add gameplay screenshot" tile appears. Real images: copy files into `assets/hobbies/f1/` and `assets/hobbies/pubg/` with the names in `docs/ASSET_GUIDE.md` and reload. To hide the UID or birthday, set `PUBG_PRIVACY.uid` / `PUBG_PRIVACY.birthday` to `false` in `assets/js/modules/hobbies.js`.

The text of the removed public instruction blocks is kept in `docs/REMOVED_PUBLIC_INSTRUCTIONS.md`.
