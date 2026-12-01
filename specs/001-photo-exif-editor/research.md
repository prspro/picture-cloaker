# Research: Photo Metadata Viewer & Cleaner

All Technical Context unknowns are resolved below. Format: Decision / Rationale / Alternatives.
Items marked **Verify during implementation** are believed correct but must be confirmed by the
first tests or browser checks.

History: an earlier version of this plan covered editing and writing EXIF (own reader/writer,
tag dictionary, value editors). The user removed editing; those decisions are obsolete.

## R1. Build tooling and framework

- **Decision**: Vite + React + TypeScript (`npm create vite@latest` → `react-ts`), `base: './'`.
- **Rationale**: Create React App is deprecated (2025). Vite is the standard choice for
  client-only React apps and outputs plain static files. `base: './'` makes asset URLs relative
  so a later GitHub Pages deploy (subpath) needs no changes.
- **Alternatives**: Next.js static export (server features unused); Preact (fallback if size
  matters); no framework.

## R2. Reading metadata: ExifReader

- **Decision**: `exifreader` v4 as the only metadata reader, called as
  `ExifReader.load(arrayBuffer, { expanded: true, includeUnknown: true, async: true })`.
- **Facts checked in the README (2026-11-30)**:
  - Formats: JPEG, PNG, WebP (also TIFF, HEIC/HEIF, AVIF, JPEG XL, GIF).
  - `expanded: true` returns separate groups: `exif`, `gps`, `makerNotes`, `canon`, `pentax`,
    `xmp`, `iptc`, `icc`, `photoshop`, `mpf`, `thumbnail`, `composite`, and format groups
    (`file`, `jfif`, `png`, `riff`).
  - Each tag has `value` (raw-ish) and `description` (display text).
  - `includeUnknown: true` adds tags not in its dictionary (default off).
  - Maker notes: raw `MakerNote` tag in the `exif` group; decoded tags only for Canon and Pentax.
  - Compressed PNG text chunks (zTXt/iTXt, incl. XMP) need `async: true` and the Compression
    Streams API.
  - Licence MPL-2.0. Full default build is about 42 KB (Brotli); a composable API allows smaller
    builds.
- **Decision on build size**: use the default `load` entry. The app shows *all* metadata, so it
  needs nearly every group; trimming would save little. Revisit only if size becomes a concern.
- **Verify during implementation**: exact shape of unknown tags; how the `thumbnail` group
  exposes its bytes; XMP parsing in all target browsers (uses the browser's `DOMParser`).
- **Verified (2026-11-30, exifreader 4.57.0)**:
  - Unknown tags are keyed `undefined-<decimal tag id>` (e.g. `undefined-49374` for 0xC0DE) with
    `{ id, value, description }`; shown as "Unknown tag 0xC0DE".
  - Expanded groups also include `pngFile`, `pngText`, `gif`, `composite`, `metadataRange`, and a
    deprecated duplicate `Thumbnail` (skipped). `thumbnail` has `type`, `image` (ArrayBuffer) and a
    duplicate `base64` (skipped). `makerNotes` merges Canon/Pentax decoded tags.
  - The package exports a default object (`load`, `errors.MetadataMissingError`) in Node and in
    the browser build. Reading EXIF from synthetic JPEG, PNG (`eXIf`) and WebP (`EXIF`) works in
    Node (tests/unit/read.test.ts). XMP in Node is not tested (no `DOMParser`); check in browsers.
- **Alternatives**: exifr (no WebP, inactive); exif-js / exif-parser / exif-component
  (JPEG-only, abandoned); piexifjs (JPEG-only, unmaintained); own parser (large effort).

## R3. Producing the clean copy with a canvas

- **Decision**: For every input format:
  1. `createImageBitmap(file, { imageOrientation: 'from-image' })` — decodes the image and
     applies its stored orientation, so pixels are already the right way up.
  2. Create a canvas of the bitmap's size, fill it white (transparent areas become white),
     `drawImage(bitmap, 0, 0)`.
  3. `canvas.toBlob(cb, 'image/jpeg', 0.92)`.
- **Rationale**: Built-in browser APIs only. The canvas holds only pixels, so no metadata from the
  original file can be carried over (Principle IV by construction).
- **Effects (accepted, not announced)**: re-encoding quality loss; colours converted to the
  canvas colour space (sRGB), so wide-gamut photos may look slightly less vivid; animated images
  keep only the first frame.
- **Risks / Verify during implementation**:
  - Canvas size limits on some mobile browsers (iOS Safari historically ~16.7 megapixels).
    `toBlob` returning `null` or drawing failing → message "too large to convert on this device".
  - If `imageOrientation: 'from-image'` is not honoured somewhere, fall back to decoding via an
    `<img>` element (CSS `image-orientation: from-image` is the default).

## R4. Removing encoder-added metadata from the JPEG

- **Decision**: After encoding, run a pure function over the JPEG bytes that keeps only the
  segments needed to decode the image — SOI, DQT, DHT, DRI, SOFn, SOS + entropy-coded data, EOI
  — and drops every APP0–APP15 segment and every COM segment.
- **Rationale**: Browsers' JPEG encoders may add a JFIF header (APP0) and possibly a colour
  profile (APP2) or other blocks; which ones differs by browser. Dropping all APPn/COM makes the
  output metadata-free regardless of browser (FR-011). JFIF is optional for decoders; images
  without APPn segments open in all common viewers (to be confirmed by SC-003 testing).
- **Safety**: if the bytes do not parse as a valid JPEG (missing SOI/SOS/EOI), the clean copy is
  refused (FR-015) rather than offered.

## R5. Decoder registry (future formats)

- **Decision**: `clean/decoders.ts` maps a detected format to a decode function returning an
  `ImageBitmap`. Initially `jpeg`, `png`, `webp` → the browser decoder (R3).
- **Rationale**: Reading (ExifReader) and encoding (canvas) are format-independent; only decoding
  differs per format. Later: `heic` → browser decoder in Safari, otherwise a lazily loaded,
  bundled libheif WebAssembly decoder; `dng` → embedded preview JPEG. Adding a format = adding a
  decoder + enabling it in `detect.ts`.

## R6. Sections, labels and display

- **Decision**: `metadata/sections.ts` maps ExifReader groups/tags to the spec's sections:
  - `exif` tags → camera (Make, Model, LensModel, BodySerialNumber, Software, …), date & time
    (DateTime*, OffsetTime*, SubSecTime*), capture settings (exposure, aperture, ISO, flash,
    focal length, …), other EXIF (the rest).
  - `gps` group + GPS* tags → location (sensitive).
  - `makerNotes` / `canon` / `pentax` + raw `MakerNote` → maker notes.
  - `xmp` → XMP; `iptc` → IPTC; `icc` → colour profile; `thumbnail` → other EXIF as
    "Embedded thumbnail — binary data, N bytes"; `file`/`jfif`/`png`/`riff` → file info.
- Values use ExifReader's `description`; binary values → "binary data, N bytes".
- Labels: a small override map for common tags (e.g. `DateTimeOriginal` → "Date taken");
  otherwise the tag name split into words.
- Empty sections hidden (FR-004).

## R7. Testing

- **Decision**: Vitest in Node for pure modules: `detect`, `strip-jpeg`, `sections`, `format`,
  file naming, and `read` (ExifReader runs in Node; for XMP a `domParser` option may be needed —
  verify). Fixture corpus in `tests/fixtures/` with a README listing source and licence: phone
  JPEG with GPS, camera JPEG with maker notes, rotated JPEG, JPEG with XMP + IPTC + ICC, JPEG
  without metadata, PNG with eXIf + XMP, transparent PNG, WebP with EXIF, animated WebP,
  corrupt file. Personal photos must have GPS replaced by dummy coordinates before committing.
- **Strip test**: given JPEGs with APP0/APP1/APP2/APP13/COM, output contains none of them and
  the remaining bytes still form a valid JPEG.
- **Canvas + clean output**: validated manually (quickstart) by downloading clean copies in each
  target browser and checking them with ExifTool CLI (`exiftool -a -G1 file.jpg`), a local dev
  tool, not a project dependency.

## R8. Content Security Policy

- **Decision**: A small Vite plugin injects, **only in production builds** (`apply: 'build'`):
  `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- **Consequences**: no inline `style={...}` in React; previews use `blob:` URLs; no `fetch`.
  ExifReader's XMP parsing uses `DOMParser` locally (no network).
- **Rationale**: Vite's dev server needs inline scripts for hot reload; it is never deployed.

## R9. State management

- **Decision**: React `useReducer` (see data-model.md). No state library.

## R10. Preview and download

- **Decision**: Preview via `URL.createObjectURL(file)` in an `<img>` (browsers apply
  orientation by default); revoked when another photo is opened. Download via a temporary
  `<a download="…-clean.jpg">` with a `blob:` URL, revoked afterwards. No unsaved-changes prompt
  is needed (nothing is edited).

## R11. Deployment

- **Decision**: Deferred (user request). The build already produces relative-path static files.
