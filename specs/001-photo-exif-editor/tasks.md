---

description: "Task list for Photo Metadata Viewer & Cleaner"
---

# Tasks: Photo Metadata Viewer & Cleaner

**Input**: Design documents from `specs/001-photo-exif-editor/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/core.md,
contracts/ui.md, quickstart.md

**Tests**: Included for pure (non-DOM) modules only, as decided in plan.md (Technical Context →
Testing) and research.md R7. Canvas conversion and UI are validated manually with quickstart.md.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested
independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2)
- Paths are relative to the repository root (single Vite project, see plan.md → Project Structure)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the Vite + React + TypeScript project and tooling

- [X] T001 Scaffold a Vite `react-ts` project in the repository root (it already contains `.specify/`, `.claude/`, `specs/`; keep them) producing `package.json`, `index.html`, `tsconfig*.json`, `src/main.tsx`, `src/App.tsx`; delete the template's demo assets (`src/App.css`, `src/assets/`, `public/vite.svg`) and set the page `<title>` to "exif-edit" in `index.html`
- [X] T002 Add dependencies in `package.json`: runtime `exifreader` (v4); dev `vitest`; scripts `dev`, `build`, `preview`, `test` (`vitest run`) per quickstart.md → Commands
- [X] T003 [P] Configure `vite.config.ts`: `base: './'`, React plugin, an inline plugin with `apply: 'build'` that injects the CSP `<meta>` from research.md R8 into `index.html`, and a Vitest `test` block (`environment: 'node'`, `include: ['tests/**/*.test.ts']`)
- [X] T004 [P] Set `"strict": true` and target `ES2022` in `tsconfig.app.json` (and `tsconfig.node.json` if present)
- [X] T005 [P] Create empty folders from plan.md → Source Code (`src/metadata/`, `src/clean/`, `src/ui/state/`, `src/ui/components/`, `tests/unit/`, `tests/fixtures/`) and a `.gitignore` with `node_modules/` and `dist/`
- [ ] T006 [P] Create `tests/fixtures/README.md` listing every fixture required by research.md R7 (file name, what it contains, source, licence) and add the fixture files; replace real GPS in personal photos with dummy coordinates before adding

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Types, format detection, session state and opening a photo — needed by both stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T007 [P] Define shared types in `src/clean/types.ts`: `SupportedFormat` (data-model.md `SourcePhoto.format`), `SourcePhoto` (data-model.md `SourcePhoto.file`, `SourcePhoto.name`, `SourcePhoto.size`, `SourcePhoto.previewUrl`), `CleanCopy` (data-model.md `CleanCopy.blob`, `CleanCopy.fileName`, `CleanCopy.width`, `CleanCopy.height`) and `CleanError` with codes `decodeFailed | tooLarge | invalidJpeg` (contracts/core.md)
- [X] T008 [P] Define metadata types in `src/metadata/types.ts`: `MetadataReport` (data-model.md `MetadataReport.sections`, `MetadataReport.isEmpty`, `MetadataReport.problems`), `MetadataSection` (data-model.md `MetadataSection.id`, `MetadataSection.label`, `MetadataSection.sensitive`, `MetadataSection.items`) and `MetadataItem` (data-model.md `MetadataItem.key`, `MetadataItem.label`, `MetadataItem.value`)
- [X] T009 [P] Implement `detectFormat` in `src/clean/detect.ts` per contracts/core.md → Format detection (returns data-model.md `SourcePhoto.format` or `null`), with tests in `tests/unit/detect.test.ts` (JPEG, PNG, WebP signatures; HEIC, text and empty input → `null`)
- [X] T010 Implement the session reducer in `src/ui/state/session.ts`: state per data-model.md `Session.status`, `Session.photo`, `Session.report`, `Session.message`; actions `open`, `loaded`, `failed`, `cleanStart`, `cleanDone`, `cleanFailed`; transitions exactly as data-model.md → State transitions (depends on T007, T008)
- [X] T011 [P] Create `src/ui/styles.css` with the two-column `ready` layout from contracts/ui.md → Layout and base styles; class-based only, no inline styles (research.md R8)
- [X] T012 Implement `src/ui/components/DropZone.tsx`: keyboard-reachable file button plus drag-and-drop area accepting one file, texts from contracts/ui.md → States (`empty`, `loading`) (depends on T011)
- [X] T013 Implement the open flow in `src/App.tsx`: read the first 16 bytes → `detectFormat`; unsupported → `error` with the "Unsupported file" message (contracts/ui.md → Messages); otherwise build `SourcePhoto`, show the "File > 50 MB" warning per data-model.md `SourcePhoto.size`, create the preview URL and revoke the previous one per data-model.md `SourcePhoto.previewUrl`; opening another file replaces the current photo without confirmation (depends on T009, T010, T012)

**Checkpoint**: A photo can be opened; unsupported files show the right message

---

## Phase 3: User Story 1 - See all metadata in a photo (Priority: P1) 🎯 MVP

**Goal**: After opening a photo, show its preview and all metadata grouped into sections, with
location highlighted, view-only.

**Independent Test**: quickstart.md → Scenario 1 — open the fixture photos and confirm every
section and value appears correctly, with no editable fields.

### Implementation for User Story 1

- [X] T014 [P] [US1] Implement `formatValue` in `src/metadata/format.ts` per contracts/core.md → Display helpers (prefer ExifReader `description`; binary-like values → `"binary data, N bytes"` per data-model.md `MetadataItem.value`), with tests in `tests/unit/format.test.ts`
- [X] T015 [P] [US1] Implement `toSections` in `src/metadata/sections.ts` per research.md R6: map ExifReader groups/tags to the sections and fixed order of data-model.md `MetadataSection.id`, set data-model.md `MetadataSection.sensitive` for location, build unique data-model.md `MetadataItem.key` values, label overrides for common tags (e.g. `DateTimeOriginal` → "Date taken") else split tag names into words, omit empty sections; tests in `tests/unit/sections.test.ts`
- [X] T016 [US1] Implement `readMetadata` in `src/metadata/read.ts` per contracts/core.md → Reading metadata (`ExifReader.load` with `expanded`, `includeUnknown`, `async`; never rejects; fills data-model.md `MetadataReport.problems` and `MetadataReport.isEmpty`), with fixture-based tests in `tests/unit/read.test.ts`; confirm and record in research.md R2 how unknown tags, thumbnail bytes and XMP (DOMParser in Node) behave (depends on T014, T015)
- [X] T017 [P] [US1] Implement `src/ui/components/Preview.tsx`: `<img>` using data-model.md `SourcePhoto.previewUrl`, plus file name, format and size
- [X] T018 [P] [US1] Implement `src/ui/components/ItemRow.tsx`: plain `label — value` row from `MetadataItem`, no edit controls (spec FR-008)
- [X] T019 [US1] Implement `src/ui/components/SectionView.tsx`: collapsible header button with `aria-expanded` and item count; Location expanded by default and marked "sensitive" in text, not only colour (contracts/ui.md → Layout, Accessibility) (depends on T018)
- [X] T020 [US1] Implement `src/ui/components/MetadataPanel.tsx`: render sections in order; "This photo contains no metadata." when data-model.md `MetadataReport.isEmpty`; "Some metadata unreadable" message from data-model.md `MetadataReport.problems` with `role="status"` (contracts/ui.md → Messages) (depends on T019)
- [X] T021 [US1] Wire US1 into `src/App.tsx`: after open, call `readMetadata` (state `loading` → `ready`), render `Preview` and `MetadataPanel`, stack preview above the panel on narrow screens (contracts/ui.md → Layout) (depends on T013, T016, T017, T020)

**Checkpoint**: User Story 1 works on its own — run quickstart.md Scenario 1

---

## Phase 4: User Story 2 - Download a metadata-free copy (Priority: P2)

**Goal**: One action downloads `<name>-clean.jpg`, re-encoded from pixels, with no metadata.

**Independent Test**: quickstart.md → Scenario 2 — clean each fixture and check with
`exiftool -a -G1 -s` that no metadata remains and the image opens with the same orientation and size.

### Implementation for User Story 2

- [X] T022 [P] [US2] Implement `stripJpegMetadata` in `src/clean/strip-jpeg.ts` per contracts/core.md → Stripping and research.md R4 (keep SOI, DQT, DHT, DRI, SOFn, SOS + entropy data, EOI; drop APP0–APP15 and COM; throw `CleanError('invalidJpeg')` on malformed input), with tests in `tests/unit/strip-jpeg.test.ts` using small synthetic JPEG byte arrays (APP0/APP1/APP2/APP13/COM removed, segment order kept, idempotent, truncated input rejected) — this enforces data-model.md `CleanCopy.blob`
- [X] T023 [P] [US2] Implement the decoder registry in `src/clean/decoders.ts` per contracts/core.md → Decoding and research.md R3/R5 (`createImageBitmap` with `imageOrientation: 'from-image'`, fallback via `<img>`; reject with `CleanError('decodeFailed')`)
- [X] T024 [P] [US2] Implement `encodeJpeg` in `src/clean/encode-jpeg.ts` per contracts/core.md → Encoding (canvas sized to the bitmap so data-model.md `CleanCopy.width`/`CleanCopy.height` match the oriented image, white fill, `toBlob('image/jpeg', 0.92)`, `CleanError('tooLarge')` on failure or `null`)
- [X] T025 [US2] Implement `cleanPhoto` and `cleanFileName` in `src/clean/clean-photo.ts` per contracts/core.md → Orchestration and File naming (data-model.md `CleanCopy.fileName`); output built only from canvas pixels, never from original bytes; tests for `cleanFileName` in `tests/unit/clean-file-name.test.ts` (examples from contracts/core.md) (depends on T022, T023, T024)
- [X] T026 [US2] Implement `src/ui/components/CleanButton.tsx`: "Remove all metadata & download" button, disabled with spinner while `cleaning`; on success download via a temporary `<a download>` with a `blob:` URL that is revoked afterwards (research.md R10, spec FR-009: normal download only); map `CleanError` codes to messages with `role="alert"` (contracts/ui.md → Messages) (depends on T025)
- [X] T027 [US2] Wire US2 into `src/App.tsx` and `src/ui/state/session.ts`: `ready` → `cleaning` → `ready`, failure → `ready` + message and no file (spec FR-015); button available even when the photo has no metadata (contracts/ui.md → States) (depends on T026, T013)

**Checkpoint**: User Stories 1 and 2 both work — run quickstart.md Scenario 2

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Privacy, accessibility, documentation and final validation

- [X] T028 [P] Accessibility pass over `src/ui/components/*.tsx` per contracts/ui.md → Accessibility (keyboard-only use, visible focus, `role="status"`/`role="alert"`, text "sensitive" marker)
- [X] T029 Run `npm run build`; confirm `dist/index.html` contains the CSP meta tag, assets use relative paths, no inline `style` attributes are rendered (CSP), and record the compressed bundle size in plan.md → Complexity Tracking (ExifReader row)
- [X] T030 [P] Write `README.md` at the repository root: what the app does, privacy promise, supported formats, commands from quickstart.md → Commands
- [ ] T031 Run quickstart.md Scenarios 1–4 in Chrome/Edge, Firefox and Safari (desktop, plus one phone) and note results and any browser-specific issues (canvas limits, orientation) in research.md R3

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: start immediately
- **Foundational (Phase 2)**: after Setup — blocks both user stories
- **User Story 1 (Phase 3)** and **User Story 2 (Phase 4)**: after Foundational; independent of
  each other (US2 needs only the open flow, T013)
- **Polish (Phase 5)**: after the stories you want to ship

### User Story Dependencies

- **US1 (P1)**: depends only on Phase 2
- **US2 (P2)**: depends only on Phase 2. Both stories edit `src/App.tsx` (T021, T027), so do
  those two wiring tasks one after the other

### Within Each Story

- Pure modules (with their tests) → components → wiring into `App.tsx`

---

## Parallel Examples

### Phase 1

```text
T003 vite.config.ts   |   T004 tsconfig   |   T005 folders + .gitignore   |   T006 fixtures
```

### Phase 2

```text
T007 clean/types.ts   |   T008 metadata/types.ts   |   T009 detect.ts + test   |   T011 styles.css
```

### User Story 1

```text
T014 format.ts + test   |   T015 sections.ts + test   |   T017 Preview.tsx   |   T018 ItemRow.tsx
```

### User Story 2

```text
T022 strip-jpeg.ts + test   |   T023 decoders.ts   |   T024 encode-jpeg.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3 (US1) → **stop and validate** with quickstart.md Scenario 1
3. Result: a working metadata viewer

### Incremental Delivery

1. Setup + Foundational → photos can be opened
2. + US1 → viewer (MVP)
3. + US2 → viewer + cleaner (feature complete)
4. Polish → ready to publish later (GitHub Pages deploy is a separate, deferred step)

---

## Notes

- [P] = different files, no dependency on unfinished tasks
- Commit after each task or logical group (once the project is a git repository)
- Constitution v3.0.0 applies throughout: no network calls, no CDN assets, no inline styles,
  output built only from canvas pixels
