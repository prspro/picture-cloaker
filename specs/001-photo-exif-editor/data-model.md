# Data Model: Photo Metadata Viewer & Cleaner

All data lives in memory for the current photo. Nothing is persisted and nothing is edited.
Exact TypeScript lives in `src/metadata/` and `src/ui/state/session.ts`.

## SourcePhoto

The file the user opened. Never modified (FR-014).

| Field | Type | Notes |
|---|---|---|
| `file` | `File` | As received from the picker / drop |
| `name` | string | Used for the output name (FR-013) |
| `format` | `'jpeg' \| 'png' \| 'webp'` | Detected from magic bytes (FR-002) |
| `size` | number | Bytes; > 50 MB → warning |
| `previewUrl` | string | `blob:` URL; revoked when replaced |

## MetadataReport

Result of reading the photo with ExifReader, already grouped for display.

| Field | Type | Notes |
|---|---|---|
| `sections` | `MetadataSection[]` | Only non-empty sections, in fixed order |
| `isEmpty` | boolean | No metadata at all → FR-007 message |
| `problems` | string[] | e.g. "Some metadata could not be read" (FR-007) |

## MetadataSection

| Field | Type | Notes |
|---|---|---|
| `id` | `'camera' \| 'dateTime' \| 'capture' \| 'location' \| 'otherExif' \| 'makerNotes' \| 'xmp' \| 'iptc' \| 'colourProfile' \| 'file'` | Order as listed |
| `label` | string | e.g. "Location" |
| `sensitive` | boolean | true for `location` (FR-006) |
| `items` | `MetadataItem[]` | |

## MetadataItem

| Field | Type | Notes |
|---|---|---|
| `key` | string | `${group}:${tagName}`, unique within the report |
| `label` | string | Readable name (research R6) |
| `value` | string | Display text, or "binary data, N bytes" (FR-005) |

## CleanCopy

| Field | Type | Notes |
|---|---|---|
| `blob` | `Blob` | `image/jpeg`, pixels only, no APPn/COM segments (FR-011) |
| `fileName` | string | `<base>-clean.jpg` (FR-013) |
| `width`, `height` | number | Equal to the oriented preview (FR-012) |

## Session (reducer state)

| Field | Type | Notes |
|---|---|---|
| `status` | `'empty' \| 'loading' \| 'ready' \| 'cleaning' \| 'error'` | |
| `photo` | SourcePhoto \| null | |
| `report` | MetadataReport \| null | |
| `message` | string \| null | Error / warning text (see contracts/ui.md) |

## State transitions

```text
          open file              read ok
 [empty] ──────────► [loading] ──────────► [ready] ──"Remove all & download"──► [cleaning]
                         │                    ▲                                    │
                         │ unsupported        │◄──────── ok: file downloaded ──────┤
                         ▼                    │◄──────── fails: message ───────────┘
                     [error]                  │
 open another file (from any state) ─► [loading]
```

- Metadata that fails to read partly still leads to `ready` with `problems` filled.
- Cleaning can be repeated; each run starts from the original file.
