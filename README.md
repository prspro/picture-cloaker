# exif-edit

A single-page web app that shows **all metadata** in a photo — EXIF (camera, date, GPS location,
maker notes), XMP, IPTC, colour profile — and downloads a **metadata-free copy** with one click.

## Site
[prspro.github.io/picture-cloaker](https://prspro.github.io/picture-cloaker/)

## Privacy

- Your photo **never leaves your device**. Everything runs in your browser; there is no server,
  no analytics and no tracking.
- The production build includes a Content-Security-Policy that blocks all network requests the
  page could make (`connect-src 'none'`).
- After the page has loaded, it works offline.

## What it does

| Step | Details |
|---|---|
| Open | Choose or drop a **JPEG, PNG or WebP** photo (recognised by content, not file name). HEIC and RAW are not supported yet. |
| View | All metadata grouped into sections. Location is highlighted as sensitive. Nothing can be edited. |
| Clean | **Remove all metadata & download** re-draws the image on a canvas and saves it as `<name>-clean.jpg` — for every format, JPEG included — then strips any metadata block the browser's encoder added. The original file is never changed. |

The clean copy keeps the photo's orientation and size. Re-encoding costs a little quality,
transparent areas become white, and colours are converted to standard sRGB.

## Development

Requires Node.js (current LTS) and npm.

```bash
npm install          # install dependencies
npm run dev          # local dev server with hot reload (no CSP in dev)
npm test             # unit tests (Vitest)
npm run build        # type-check + production build into dist/ (CSP injected)
npm run preview      # serve dist/ locally
```

The built `dist/` folder is plain static files with relative paths, so it can be hosted anywhere
(e.g. GitHub Pages, including a repository subpath).

## Project documents

Built with [Spec Kit](https://github.com/github/spec-kit): see `.specify/memory/constitution.md`
and `specs/001-photo-exif-editor/` (spec, plan, research, data model, contracts, tasks,
quickstart).

## Licences

- App code: not yet licensed.
- [ExifReader](https://github.com/mattiasw/ExifReader) — MPL-2.0.
- [React](https://react.dev) — MIT.
