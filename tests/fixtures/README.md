# Test fixtures

Two kinds of sample files are used (research.md R7).

## 1. Synthetic files (automated tests) — done

Unit tests build small JPEG, PNG and WebP files **in code** (`tests/helpers/build-files.ts`)
with known EXIF content (camera, date, GPS). They need no files in this folder and contain no
personal data. They are only parsed, never displayed, so their image data is not decodable.

## 2. Real photos (manual quickstart checks) — still needed

Add these files here before running quickstart.md Scenarios 1–2. Real photos are needed because
only real cameras/phones produce maker notes, XMP, IPTC, ICC profiles and rotated images, and
because the browser must actually decode them.

| File name | Content | Status | Source / licence |
|---|---|---|---|
| `phone-gps.jpg` | Phone photo with GPS | ☐ missing | |
| `camera-makernotes.jpg` | Dedicated camera JPEG with maker notes | ☐ missing | |
| `rotated.jpg` | JPEG with Orientation ≠ 1 (e.g. portrait phone photo) | ☐ missing | |
| `xmp-iptc-icc.jpg` | JPEG with XMP + IPTC + ICC (e.g. exported from Lightroom/Photoshop) | ☐ missing | |
| `no-metadata.jpg` | JPEG without any metadata | ☐ missing | |
| `with-exif.png` | PNG with `eXIf` chunk (+ XMP if possible) | ☐ missing | |
| `transparent.png` | PNG with transparent areas | ☐ missing | |
| `rotated.png` / `rotated.webp` | PNG or WebP with an Orientation tag (checks analysis finding U1) | ☐ missing | |
| `with-exif.webp` | WebP with EXIF | ☐ missing | |
| `animated.webp` | Animated WebP | ☐ missing | |
| `corrupt.jpg` | Truncated JPEG (e.g. first half of `phone-gps.jpg`) | ☐ missing | |

**Privacy rule**: before adding a personal photo, replace its real GPS with dummy coordinates
(e.g. `exiftool -GPSLatitude=0 -GPSLongitude=0 file.jpg`) or use public-domain samples and fill in
the licence column.
