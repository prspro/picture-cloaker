# Quickstart & Validation: Photo Metadata Viewer & Cleaner

How to run the app and prove the feature works end-to-end. Details of behaviour live in
[contracts/core.md](./contracts/core.md), [contracts/ui.md](./contracts/ui.md) and
[data-model.md](./data-model.md).

## Prerequisites

- Node.js (current LTS) and npm
- A current Chrome or Edge, Firefox and Safari (desktop; plus a phone for mobile checks)
- [ExifTool](https://exiftool.org/) CLI installed locally — used only to inspect output files
  during validation, not a project dependency
- Fixture photos in `tests/fixtures/` (see its README)

## Commands

```bash
npm install          # install dependencies
npm run dev          # start local dev server (hot reload, no CSP)
npm test             # run Vitest unit tests
npm run build        # production build into dist/ (CSP injected)
npm run preview      # serve dist/ locally — use this for privacy and CSP checks
```

Expected: `npm test` passes; `npm run build` finishes without errors and `dist/index.html`
contains the `Content-Security-Policy` meta tag.

## Scenario 1 — View all metadata (User Story 1)

1. `npm run preview`, open the shown URL.
2. Drop the camera JPEG with GPS + maker notes.
   - Expected: preview the right way up; sections Location (marked sensitive, expanded), Camera,
     Date & time, Capture settings, Other EXIF, Maker notes appear with readable values.
3. Open the JPEG with XMP + IPTC + ICC.
   - Expected: XMP, IPTC and Colour profile sections appear.
4. Open the PNG with eXIf + XMP and the WebP with EXIF.
   - Expected: their metadata is shown the same way.
5. Open the JPEG without metadata. Expected: "This photo contains no metadata."
6. Open a `.txt` renamed to `.jpg`. Expected: "This file type isn't supported…".
7. Confirm no field is editable anywhere.

## Scenario 2 — Download a clean copy (User Story 2)

For each of: phone JPEG with GPS, rotated JPEG, JPEG with XMP/IPTC/ICC, PNG with metadata,
transparent PNG, WebP, animated WebP:

1. Open it, click **Remove all metadata & download**.
   - Expected: a file `<name>-clean.jpg` is downloaded.
2. Inspect it:

   ```bash
   exiftool -a -G1 -s ~/Downloads/<name>-clean.jpg
   ```

   - Expected: only `[ExifTool]`, `[System]`, `[File]` and `[Composite]` lines (file facts such
     as size and dimensions). **No** `[IFD0]`, `[ExifIFD]`, `[GPS]`, `[MakerNotes]`, `[XMP*]`,
     `[IPTC]`, `[ICC_Profile]`, `[JFIF]`, `[APP*]` or `Comment` lines.
3. Open it in the system photo viewer.
   - Expected: opens normally; same orientation and size as the preview; transparent areas
     white; animated WebP shows its first frame.
4. Confirm the original file is unchanged (same size and modification date).

Repeat Scenario 2 in Chrome/Edge, Firefox and Safari (SC-003, SC-004).

## Scenario 3 — Privacy and offline (SC-005, FR-017)

1. `npm run preview`, open DevTools → Network, enable "Preserve log", reload.
2. Open a photo and download a clean copy.
   - Expected: every request is to the page's own origin (or `blob:`); nothing else.
3. Set the Network panel to **Offline**, open another photo and download its clean copy.
   - Expected: everything still works.
4. In the Console, run `fetch('https://example.com')`.
   - Expected: blocked by the Content-Security-Policy.

## Scenario 4 — Limits

1. Open a ~25 MB photo. Expected: preview and metadata within ~3 s (SC-001).
2. On a phone, open a very large PNG (e.g. 8000×8000). Expected: either a clean copy, or the
   message "This image is too large to convert on this device." — never a broken file.
