# ADMIN NOTES

The owner tools that used to be revealed with `?admin=1` were **removed as an access mechanism** (a query string is not authentication). Content and image management now happens in the real admin console at `/admin/`, protected by the three-step login described in `docs/ADMIN_PANEL_SETUP.md`.

What remains in the public code (hidden from visitors, never shown):
- Photography: the browser-local upload / edit / reorder tools and "Generate config" (IndexedDB, only in the visitor's own browser). They are not reachable from the page any more; the console replaces them (gallery images are uploaded to the repository and listed in `data/photography.json`).
- Hobbies: the local "Preview image" buttons and asset badges are hidden by CSS.

The text of the instruction blocks removed earlier is kept in `docs/REMOVED_PUBLIC_INSTRUCTIONS.md`.
