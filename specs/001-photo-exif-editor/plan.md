# Implementation Plan: Photo Metadata Viewer & Cleaner

**Branch**: `001-photo-exif-editor` (no git repository yet) | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-photo-exif-editor/spec.md`

## Summary

A single-page, browser-only app that opens a JPEG, PNG or WebP photo, shows all of its metadata
(EXIF incl. GPS and maker notes, XMP, IPTC, colour profile) grouped into readable sections, and
offers one action: download a metadata-free JPEG copy.

Technical approach: Vite + React + TypeScript. Metadata is read with **ExifReader**. The clean
copy is made by decoding the image in the browser, drawing it on a `<canvas>` and encoding it as
JPEG — for every input format, JPEG included. A small JPEG cleaner then removes any metadata
segment the browser's encoder may have added. Decoding goes through a small decoder registry so
HEIC/DNG can be added later. No metadata is ever written. Publishing (GitHub Pages) is deferred.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict`), compiled to ES2022

**Primary Dependencies**: Runtime: `react`, `react-dom`, `exifreader` (v4, MPL-2.0), `clsx`
(v2, MIT). Dev only: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `sass`

**Storage**: None. Everything is in memory for the current photo; nothing is persisted

**Testing**: Vitest (Node) for format detection, JPEG cleaner, metadata grouping/formatting and
file naming; fixture corpus. Canvas conversion and UI validated manually via
[quickstart.md](./quickstart.md), including an independent metadata check with ExifTool CLI

**Target Platform**: Current Chrome, Edge, Firefox and Safari, desktop and mobile

**Project Type**: Single-page static web app (no backend)

**Performance Goals**: Preview + metadata ≤ 3 s for a 25 MB photo (SC-001). Time is otherwise
not critical (user)

**Constraints**: Offline after load; zero cross-origin requests; CSP limited to `'self'`;
relative asset paths (`base: './'`); files ≤ 50 MB recommended; browser canvas size limits

**Scale/Scope**: One page, one photo at a time, ~6 components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Checked against constitution **v3.0.0**.

| Principle | Status | How the plan complies |
|---|---|---|
| I. Local-Only Processing | ✅ Pass | Reading, decoding, encoding and download all happen in the page (File API, canvas, Blob URLs). No analytics. Everything bundled, no CDN. Production build injects a CSP `<meta>` (`default-src 'self'`, `connect-src 'none'`) (research R8). |
| II. Static, Backend-Free | ✅ Pass | Vite outputs static files into `docs/`, served by GitHub Pages at `/picture-cloaker/` (`base`); `public/.nojekyll` stops Jekyll processing. |
| III. Minimal Dependencies | ⚠️ Justified | React (UI framework), ExifReader (metadata reader) and clsx (class names) justified in Complexity Tracking. Conversion uses only built-in browser APIs. Dev tooling: Vite, React plugin, TypeScript, Vitest, Sass. |
| IV. File Safety & Clean Output | ✅ Pass | File is only read. Output is a new JPEG via download. All inputs re-encoded via canvas (R3); encoder-added APPn/COM segments stripped (R4) → no metadata. Orientation applied at decode, size preserved. Failures refused with a message. |

**Gate result: PASS** (justified items listed in Complexity Tracking).

## Project Structure

### Documentation (this feature)

```text
specs/001-photo-exif-editor/
├── plan.md              # This file
├── research.md          # Phase 0: decisions and rationale
├── data-model.md        # Phase 1: entities and state
├── quickstart.md        # Phase 1: how to run and validate
├── contracts/
│   ├── core.md          # API of the framework-free modules
│   └── ui.md            # UI states, actions and messages
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
index.html
vite.config.ts               # base '/picture-cloaker/', outDir docs/, React plugin, build-only CSP injection
public/
└── .nojekyll                # Copied into docs/ on build (Vite empties docs/ each time)
docs/                        # Production build, committed — GitHub Pages serves this folder
tsconfig.json
package.json

src/
├── main.tsx                 # React entry, imports ui/styles/global.sass
├── messages.ts              # User-facing texts (contracts/ui.md)
├── metadata/                # Reading & presenting metadata (no React)
│   ├── read.ts              # ExifReader wrapper → MetadataReport
│   ├── sections.ts          # Map tags to sections, labels, sensitivity
│   └── format.ts            # Display values, "binary data, N bytes"
├── clean/                   # Producing the clean copy
│   ├── detect.ts            # Format from magic bytes
│   ├── decoders.ts          # Decoder registry: format → ImageBitmap (DOM)
│   ├── encode-jpeg.ts       # Canvas → JPEG bytes (DOM)
│   ├── strip-jpeg.ts        # Remove APP0–APP15 and COM segments (pure)
│   └── clean-photo.ts       # Orchestrates decode → encode → strip → Blob + file name
└── ui/
    ├── App/                 # Layout; useApp.ts holds session state + open/drop/clean handlers
    ├── state/session.ts     # useReducer: empty / loading / ready / error / cleaning
    ├── components/
    │   ├── Button/          # Shared button (default / primary)
    │   ├── Message/         # Info / error banner (role status / alert)
    │   ├── DropZone/
    │   ├── Preview/
    │   ├── MetadataPanel/
    │   ├── SectionView/
    │   ├── ItemRow/
    │   └── CleanButton/
    └── styles/
        ├── global.sass      # Theme variables (light/dark), reset, focus ring
        └── _mixins.sass     # Breakpoints and shared mixins (@use from modules)

tests/
├── fixtures/                # Sample photos + README listing source and licence of each
└── unit/                    # detect, strip-jpeg, sections, format, file naming
```

**Structure Decision**: one Vite project at the repository root. `metadata/` and the pure parts
of `clean/` (`detect`, `strip-jpeg`) have no React or DOM dependency and are unit-tested in
Node. Only `decoders` and `encode-jpeg` use browser APIs; only `ui/` uses React.

**Component pattern** (`ui/App/` and every folder in `ui/components/`):

```text
Component/
├── index.ts                 # Public API: named exports only — export { Component }, export type { ComponentProps }
├── Component.tsx            # Markup; props interface exported as ComponentProps
├── useComponent.ts          # Logic hook — only when the component has state or side effects
└── Component.module.sass    # Scoped styles (Sass indented syntax, CSS Modules)
```

Other code imports a component only through its folder (`'../Button'`), never its inner files.
Conditional class names use `clsx`. Styles are class-based only: no `style` attributes and no
CSS-in-JS, because the production CSP (`style-src 'self'`) blocks inline styles; Vite compiles
the Sass modules into one bundled `.css` file. No project-wide barrel (`components/index.ts`).

## Phase 0 & Phase 1 Outputs

- [research.md](./research.md): R1–R11, all unknowns resolved
- [data-model.md](./data-model.md)
- [contracts/core.md](./contracts/core.md), [contracts/ui.md](./contracts/ui.md)
- [quickstart.md](./quickstart.md)

## Constitution Check (post-design)

Re-checked after Phase 1 design: **PASS**, no new violations.

- The clean path never copies bytes from the original file into the output; the output is
  built only from canvas pixels, then stripped → Principle IV by construction.
- No module performs network I/O; CSP blocks it anyway → Principle I.
- No dependencies added during design → Principle III.
- CSP is injected only in production builds (R8) because Vite's dev server needs inline
  scripts. Accepted: the dev server is local and never deployed.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| UI framework (React) — Principle III | Developer knows React well; component model keeps the sectioned metadata view and states simple to build and change. | Plain DOM code is feasible for this smaller UI but slower to develop for this developer. Preact (~4 KB) remains a drop-in option if size matters. |
| Runtime dependency clsx — Principle III | Joins conditional class names for CSS Modules (`clsx(styles.a, isOn && styles.b)`). MIT, ~240 B, no dependencies, widely used and maintained. Added 2026-12-03 with the component restructure. | A local one-line helper would work; clsx chosen as the developer's standard tool, at negligible size. |
| Dev dependency Sass — Principle III | Compiles `*.module.sass` (nesting, `@use` mixins and breakpoints). Build-time only: nothing ships to the browser beyond the compiled CSS. MIT, maintained by the Sass team. Added 2026-12-03. | Plain CSS Modules need no dependency but give no mixins or shared breakpoints; developer prefers Sass indented syntax. |
| Runtime dependency ExifReader — Principle III | Reads EXIF, GPS, maker notes (some), XMP, IPTC and ICC from JPEG, PNG and WebP (and HEIC for later) with one API. Well known, maintained, MPL-2.0, about 42 KB (Brotli) for its full build per its README. Measured 2026-11-30 (T029): whole app bundle incl. React + ExifReader = 386 KB raw, 122 KB gzip, 105 KB Brotli. | Own parser: large effort for XMP/IPTC/ICC/PNG/WebP parsing and less tested. Other libraries are read-only too but miss WebP (exifr) or are abandoned (exif-js, exif-parser, exif-component). |
