<!--
Sync Impact Report
==================
Version change: 2.0.0 → 3.0.0
Bump rationale: MAJOR — Principle IV redefined again: the app no longer preserves or writes
metadata; every output is a metadata-free JPEG produced by re-encoding the pixels.

Modified principles:
  - IV. Original File Safety & Metadata Fidelity → IV. Original File Safety & Clean Output
    - Removed: JPEG image data never re-encoded; untouched EXIF carried into the output.
    - Added: all inputs (JPEG included) are re-encoded; output MUST contain no metadata.
    - Kept: original never modified, output is a new downloaded file, refuse rather than
      produce a broken file.

Modified sections:
  - Development Workflow: integrity check now verifies the output has no metadata.

Added / removed sections: none.

Templates: not modified (they read the constitution at runtime).

Follow-up TODOs: none.

History: 1.0.0 initial ratification; 2.0.0 output always JPEG, JPEG not re-encoded.
-->

# exif-edit Constitution

## Core Principles

### I. Local-Only Processing (NON-NEGOTIABLE)

- Photo files, their pixel data and their metadata MUST be processed entirely inside the
  user's browser. They MUST NOT be uploaded, transmitted or sent to any server or third party.
- The app MUST NOT include analytics, telemetry, tracking, error-reporting services or
  advertising.
- At runtime the page MUST only load resources from its own origin (no CDN scripts, web
  fonts or remote images), so that using the app reveals nothing to third parties.
- The page MUST ship a Content-Security-Policy (`<meta http-equiv>`) restricting
  `default-src` and `connect-src` to `'self'` or stricter, so that an accidental network
  call is blocked by the browser rather than relied on to be absent.

Rationale: photo metadata often contains GPS coordinates, device serial numbers and
timestamps. Users must be able to trust the tool with private photos; "never leaves the
device" has to be true by construction, not by promise.

### II. Static, Backend-Free Architecture

- The app MUST be a single-page site made only of static files (HTML, CSS, JavaScript,
  and optionally WebAssembly and static assets).
- There MUST be no server-side code, API, database, serverless function or account system.
- The app MUST be fully functional when served by GitHub Pages, including from a
  repository subpath (e.g. `https://<user>.github.io/exif-edit/`); all asset URLs MUST
  therefore be relative.
- Any build step is optional; if one exists, its output MUST be plain static files.

Rationale: no backend means nothing to operate, pay for or secure, and nowhere for user
data to go. GitHub Pages is the deployment target, so it defines what is allowed.

### III. Minimal Dependencies

- Built-in web platform APIs (File API, canvas, `DataView`, `Blob`, downloads via object
  URLs) MUST be preferred over third-party packages.
- Each runtime dependency MUST be justified in the feature's `plan.md`: what it does, why
  the platform is insufficient, its size, licence and maintenance status.
- A UI framework MUST NOT be added unless the plan shows the page cannot reasonably be
  built without one.
- Development-only tooling (bundler, test runner, linter) is allowed but MUST also be kept
  to the minimum needed and recorded in the plan.

Rationale: fewer dependencies means a smaller page, a smaller attack surface (important for
Principle I) and less maintenance.

### IV. Original File Safety & Clean Output

- Opening or reading a photo MUST NOT alter the user's file on disk.
- The output MUST be a new file the user explicitly downloads; the app MUST NOT overwrite
  files.
- The output is always a JPEG produced by re-encoding the image's pixels, for every input
  format including JPEG.
- The output MUST contain no metadata of any kind: no EXIF (including GPS and maker notes),
  XMP, IPTC, colour profile, comments or embedded thumbnails. Any metadata block added by the
  encoder itself MUST be removed before the file is offered.
- The output MUST look like the original as displayed: same orientation and dimensions.
  Quality loss from re-encoding, conversion to standard colours and loss of transparency are
  accepted and need not be announced.
- If a clean output cannot be produced, the app MUST refuse and explain why, rather than
  offer a file that might still contain metadata or be broken.

Rationale: the app's purpose is to show what a photo reveals and to produce a copy that
reveals nothing. Re-encoding every input through one path is the simplest way to guarantee
that, and the original always stays safe on the user's device.

## Technology & Deployment Constraints

- Target: current versions of evergreen desktop and mobile browsers (Chrome, Edge,
  Firefox, Safari). No plugins or extensions required.
- Language and tooling are chosen per feature in `/speckit-plan`, within Principles I–III.
- Deployment: GitHub Pages over HTTPS. Releasing MUST NOT require anything beyond
  publishing the static files.
- The app MUST keep working offline once loaded, since it never needs the network after
  the page and its assets have been fetched.

## Development Workflow

- Every feature follows the Spec Kit flow: specify → (clarify) → plan → tasks → implement.
- Each `plan.md` MUST include a Constitution Check that passes against all four principles
  before implementation starts; any deviation is recorded with a justification in the
  plan's Complexity Tracking section.
- Before a release, a privacy check MUST be done: open the deployed page, load a photo and
  download the clean copy, and confirm in the browser's network tools that no request leaves
  the page's own origin.
- Before a release, a clean-output check MUST be done on sample images of every supported
  format: the downloaded file opens correctly in standard viewers with the right orientation,
  and an independent metadata tool finds no metadata in it.

## Governance

- This constitution overrides any other practice or document in the project. Specs, plans
  and tasks that conflict with it MUST be changed, or the constitution amended first.
- Amendments are made with `/speckit-constitution`, which updates this file, records the
  change in the Sync Impact Report, and bumps the version:
  - MAJOR: a principle is removed or redefined in a backward-incompatible way.
  - MINOR: a principle or section is added or materially expanded.
  - PATCH: wording, clarification or typo fixes.
- Compliance is reviewed at each `/speckit-plan` (Constitution Check) and each
  `/speckit-analyze` run.

**Version**: 3.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
