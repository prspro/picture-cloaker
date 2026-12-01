# Feature Specification: Photo Metadata Viewer & Cleaner

**Feature Branch**: not created (the project is not a git repository yet)

**Created**: 2026-11-30

**Status**: Draft (rewritten 2026-11-30: view-only metadata + remove-all via re-encoding;
editing removed)

**Input**: User description: "Users open a photo, see all its EXIF data, edit or remove fields like date, camera and GPS, then download the photo with edited exif data."
Revised by the user: "The web app should only read metadata from the opened picture and remove
all metadata (including XMP, IPTC, colour profiles, maker notes etc.) by converting it to JPEG
using a canvas, even for JPEG files. Show all metadata. No verification step."

## Clarifications

### Session 2026-11-30

- Q: On phones, how should the clean copy be saved — normal download or the phone's share menu
  ("Save Image" to the gallery)? → A: Normal browser download only, on all devices (no share
  menu).
- Q: What language(s) should the app's interface use? → A: English only.
- Q: Should the app offer a link to show GPS coordinates on an online map? → A: No; coordinates
  are shown as numbers only, with no map link or embedded map.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See all metadata in a photo (Priority: P1)

A user opens a photo from their device (by choosing it or dragging it onto the page). The page
shows a preview of the photo and **all** metadata found in it, grouped into understandable
sections — camera, date & time, capture settings, location, other EXIF, maker notes, XMP, IPTC
and colour profile — with readable names and values. Location data is clearly highlighted.

**Why this priority**: Seeing what a photo reveals is the first half of the app's purpose and is
useful on its own.

**Independent Test**: Open sample photos with known metadata (EXIF with GPS, XMP, IPTC, colour
profile) and confirm every item is shown in the right section with the correct value.

**Acceptance Scenarios**:

1. **Given** the page is open, **When** the user chooses a photo containing metadata, **Then** a
   preview and all metadata are shown, grouped by section.
2. **Given** the page is open, **When** the user drags a photo onto the page, **Then** the same
   result is shown as when choosing the file.
3. **Given** a photo with GPS data, **When** it is opened, **Then** the location is shown as
   readable latitude/longitude (and altitude if present) and is clearly flagged as sensitive.
4. **Given** a photo with no metadata, **When** it is opened, **Then** the user is told the photo
   contains no metadata.
5. **Given** a photo is shown, **When** the user looks at any field, **Then** it cannot be edited.

---

### User Story 2 - Download a metadata-free copy (Priority: P2)

With one action, the user downloads a JPEG copy of the photo that contains no metadata at all.
Every input format — including JPEG — is converted by re-drawing the image, so nothing from the
original file's metadata can survive.

**Why this priority**: Removing everything before sharing is the app's main privacy benefit;
it depends on opening a photo (Story 1).

**Independent Test**: Open a JPEG, PNG and WebP with rich metadata, download the clean copy of
each, and check with an independent metadata tool that the copies contain no metadata, open in
standard viewers, and look like the originals (same orientation and size).

**Acceptance Scenarios**:

1. **Given** an opened photo, **When** the user chooses "Remove all metadata & download",
   **Then** a JPEG file is downloaded containing no metadata of any kind.
2. **Given** a photo that was taken rotated (orientation stored in metadata), **When** the clean
   copy is downloaded, **Then** it displays the same way up as the preview.
3. **Given** a PNG or WebP with transparent areas, **When** the clean copy is downloaded,
   **Then** transparent areas are white.
4. **Given** a downloaded copy, **When** the user checks the original on their device, **Then**
   the original is unchanged.

---

### Edge Cases

- **Not an image / unsupported format** (including HEIC and RAW for now): the user is told which
  formats are supported; nothing else happens.
- **Damaged metadata**: whatever can be read is shown, with a note that some metadata could not
  be read. A clean copy can still be downloaded if the image itself can be displayed.
- **Image cannot be decoded** (corrupt image data): the user is told the photo cannot be
  converted; no file is offered.
- **Photo with no metadata**: the clean-copy action is still available (it still produces a
  re-encoded JPEG).
- **Animated WebP / PNG**: only the first frame is kept in the clean copy.
- **Very large photo**: files up to 50 MB open without the page freezing; above that the user is
  told the file may be slow. If a device cannot convert a very large image, the user is told so
  and no file is offered.
- **Photos picked on mobile**: some phones may strip location or convert the format when a photo
  is picked in the browser; the app shows only what it actually receives.

## Requirements *(mandatory)*

### Functional Requirements

**Opening and viewing**

- **FR-001**: Users MUST be able to open one photo at a time, by choosing a file or by dragging
  it onto the page. Opening another photo replaces the current one.
- **FR-002**: The app MUST accept JPEG (`.jpg`/`.jpeg`), PNG and WebP files, recognised by their
  content rather than their file extension. HEIC/HEIF and RAW/DNG are out of scope for this
  feature.
- **FR-003**: The app MUST show a preview of the opened photo, the right way up.
- **FR-004**: The app MUST show all metadata found in the photo, grouped into sections: camera,
  date & time, capture settings, location, other EXIF, maker notes, XMP, IPTC and colour profile.
  Each item has a readable name and value. Empty sections are hidden.
- **FR-005**: Items whose content cannot be shown as text (e.g. undecoded maker notes, embedded
  thumbnails) MUST be shown as "binary data, N bytes".
- **FR-006**: The location section MUST be clearly highlighted as privacy-sensitive. Coordinates
  are shown as numbers only; the app MUST NOT show a map or link to an online map.
- **FR-007**: The app MUST tell the user when a photo contains no metadata, when some metadata
  could not be read, or when a file is not a supported image.
- **FR-008**: Metadata is view-only; the app MUST NOT offer editing of any field.

**Cleaning and downloading**

- **FR-009**: Users MUST be able to download a clean copy with a single action ("Remove all
  metadata & download"). Saving is always a normal browser download, on desktop and mobile
  alike; the phone share menu is not used (on iPhone the file therefore goes to the Files app).
- **FR-010**: The clean copy MUST be a JPEG produced by re-drawing the image's pixels, for every
  input format including JPEG.
- **FR-011**: The clean copy MUST contain no metadata of any kind: no EXIF (including GPS and
  maker notes), XMP, IPTC, colour profile, comments or embedded thumbnails.
- **FR-012**: The clean copy MUST have the same orientation and dimensions as the preview.
  Transparent areas become white. Quality loss and colour conversion are accepted and not
  announced.
- **FR-013**: The default file name MUST be the original name without its extension plus
  "-clean.jpg" (e.g. `IMG_0042.png` → `IMG_0042-clean.jpg`).
- **FR-014**: The original file on the user's device MUST never be modified.
- **FR-015**: If a clean copy cannot be produced, the app MUST explain why and MUST NOT offer a
  file.

**Privacy**

- **FR-016**: Photos and their metadata MUST NOT leave the user's device; all processing happens
  on the device.
- **FR-017**: Once the page has loaded, every feature MUST work with no internet connection.

### Key Entities

- **Photo**: the file the user opened — name, format, size and content. Never changed.
- **Metadata section**: a named group of related items (e.g. location, XMP, colour profile), with
  a flag for privacy-sensitive sections.
- **Metadata item**: one piece of information — readable name and value (text, or "binary data,
  N bytes").
- **Clean copy**: the downloaded JPEG — the photo's pixels only, with no metadata.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a 25 MB photo on a mid-range laptop or phone, the preview and all metadata
  appear within 3 seconds of opening.
- **SC-002**: A user can download a clean copy with at most 1 action after the photo is shown.
- **SC-003**: For 100% of photos in a test set covering JPEG, PNG and WebP (including photos from
  at least one phone and one dedicated camera, and at least one rotated photo), the clean copy
  opens in the device's standard photo viewer with the same orientation and dimensions as the
  original.
- **SC-004**: For 100% of the test set, an independent metadata inspection tool finds no EXIF,
  XMP, IPTC, colour profile, comment or thumbnail in the clean copy.
- **SC-005**: During opening and downloading, zero network requests leave the page's own origin
  (checked with the browser's network tools).
- **SC-006**: In informal testing with 3–5 first-time users, at least 4 out of 5 find a photo's
  location and download a clean copy on the first try, without help.

## Assumptions

- Single-user tool, no accounts; one photo at a time (batch processing is out of scope).
- The interface is in English only; translations are out of scope for this feature.
- Editing individual fields and selectively removing fields are out of scope; they may return as
  a later feature.
- "All metadata" means everything the reading component can find: EXIF (incl. GPS and maker
  notes), XMP, IPTC, colour profile and basic file information. Maker notes are shown in
  readable form only where the reading component can decode them; otherwise as binary data.
- No in-app verification of the clean copy (user decision); correctness is ensured by testing
  (SC-004).
- HEIC/HEIF (iPhone photos) and RAW/DNG are postponed to a later feature; the design should make
  adding them possible without reworking viewing or cleaning.
- Target browsers: current versions of Chrome, Edge, Firefox and Safari on desktop and mobile.
- Publishing the app (e.g. to GitHub Pages) is not part of this feature; the app only needs to
  build into static files that could be published later.
- Constraints from the project constitution (v3.0.0) apply.
