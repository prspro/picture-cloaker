# Contract: User Interface

One page. Describes what the user sees and can do in each state; visual styling is left to
implementation. State names refer to [data-model.md](../data-model.md).

## Layout (state `ready`)

```text
┌──────────────────────────────────────────────────────────────┐
│ exif-edit                               [Open photo…]        │
├───────────────┬──────────────────────────────────────────────┤
│               │ [ Remove all metadata & download ]           │
│   Preview     ├──────────────────────────────────────────────┤
│               │ ▾ Location ⚠ sensitive      (n items)        │
│ name, format, │ ▸ Camera                    (n items)        │
│ size          │ ▸ Date & time               (n items)        │
│               │ ▸ Capture settings          (n items)        │
│ notes /       │ ▸ Other EXIF · Maker notes · XMP · IPTC ·    │
│ warnings      │   Colour profile · File     (n items each)   │
└───────────────┴──────────────────────────────────────────────┘
```

- Sections are collapsible; Location is expanded by default when present.
- On narrow screens the preview stacks above the metadata panel.
- Items are plain text rows: `label — value`. No edit controls anywhere (FR-008).

## States

| State | What is shown |
|---|---|
| `empty` | Drop zone: "Drop a JPEG, PNG or WebP photo here, or choose a file". Note: "Your photo never leaves this device." |
| `loading` | Spinner inside the drop zone |
| `error` | Message (below) + drop zone to try another file |
| `ready` | Layout above. No metadata → "This photo contains no metadata." The clean button is still available |
| `cleaning` | Clean button disabled with spinner |

## Actions

| Action | Result |
|---|---|
| Open photo / drop file | `loading` → `ready` or `error`. Replaces any current photo (no confirmation needed; nothing is edited) |
| Expand / collapse section | Shows / hides its items |
| Remove all metadata & download | `cleaning` → browser downloads `<name>-clean.jpg` → `ready`; on failure → `ready` + message, no file |

## Messages

| Situation | Message |
|---|---|
| Unsupported file | "This file type isn't supported. Please choose a JPEG, PNG or WebP photo." |
| Some metadata unreadable | "Some of this photo's metadata couldn't be read. Everything readable is shown." |
| File > 50 MB | "This photo is very large and may be slow to process." |
| `decodeFailed` | "This photo's image data couldn't be read, so a clean copy can't be made." |
| `tooLarge` | "This image is too large to convert on this device." |
| `invalidJpeg` | "Something went wrong while creating the clean copy. No file was saved." |

## Accessibility

- Drop zone is also a regular, keyboard-reachable file button.
- Section headers are buttons with `aria-expanded`.
- The "sensitive" marker on Location is text, not only colour.
- Messages use `role="status"` (info) or `role="alert"` (errors).
