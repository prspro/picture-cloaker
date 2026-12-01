# Contract: Core Modules

Framework-free TypeScript in `src/metadata/` and `src/clean/`. Functions marked **(DOM)** need
browser APIs; all others are pure and unit-tested in Node. No function performs network I/O.
Types refer to [data-model.md](../data-model.md).

## Format detection — `clean/detect.ts`

```ts
detectFormat(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | null
```

- JPEG: `FF D8 FF`. PNG: 8-byte PNG signature. WebP: `RIFF....WEBP`.
- `null` for anything else (HEIC, RAW, non-images) → "unsupported format" message.
- Only the first 16 bytes are needed.

## Reading metadata — `metadata/read.ts`

```ts
readMetadata(buffer: ArrayBuffer): Promise<MetadataReport>
```

- Wraps `ExifReader.load(buffer, { expanded: true, includeUnknown: true, async: true })`.
- Never rejects: on a reader error returns the partial report with `problems` filled; if
  nothing could be read, `isEmpty: true` plus a problem.
- Uses `sections.ts` for grouping/labels and `format.ts` for values (research R6).

## Display helpers — `metadata/sections.ts`, `metadata/format.ts`

```ts
toSections(tags: ExifReaderExpandedTags): MetadataSection[]
formatValue(tag: { value: unknown; description?: string }): string
```

- Fixed section order; empty sections omitted; `location.sensitive === true`.
- Binary-like values → `"binary data, N bytes"`.

## Decoding — `clean/decoders.ts` **(DOM)**

```ts
type Decoder = (file: Blob) => Promise<ImageBitmap>
getDecoder(format: SupportedFormat): Decoder
```

- `jpeg`, `png`, `webp` → `createImageBitmap(file, { imageOrientation: 'from-image' })`
  (fallback via `<img>`; research R3).
- Rejects with `CleanError('decodeFailed')`.
- Extension point for HEIC/DNG (research R5).

## Encoding — `clean/encode-jpeg.ts` **(DOM)**

```ts
encodeJpeg(bitmap: ImageBitmap, quality = 0.92): Promise<Uint8Array>
```

- Canvas sized to the bitmap, filled white, bitmap drawn at 0,0, `toBlob('image/jpeg', quality)`.
- Rejects with `CleanError('tooLarge')` if the canvas cannot be created/drawn or `toBlob`
  returns `null`.

## Stripping — `clean/strip-jpeg.ts`

```ts
stripJpegMetadata(jpeg: Uint8Array): Uint8Array
```

- Output keeps SOI, DQT, DHT, DRI, SOFn, SOS + entropy-coded data, EOI, in original order.
- Output contains no APP0–APP15 and no COM segment.
- Throws `CleanError('invalidJpeg')` if SOI, a frame header, SOS or EOI is missing or a segment
  length runs past the end.
- Idempotent: `strip(strip(x))` equals `strip(x)`.

## Orchestration — `clean/clean-photo.ts` **(DOM)**

```ts
cleanPhoto(photo: SourcePhoto): Promise<CleanCopy>
```

1. `bitmap = await getDecoder(photo.format)(photo.file)`
2. `jpeg = await encodeJpeg(bitmap)`; `bitmap.close()`
3. `clean = stripJpegMetadata(jpeg)`
4. `fileName = baseName(photo.name) + '-clean.jpg'`
5. Return `{ blob: new Blob([clean], { type: 'image/jpeg' }), fileName, width, height }`

- Never reads bytes from the original file into the output: the output is built only from
  canvas pixels (Principle IV).
- Errors are `CleanError` with codes `decodeFailed | tooLarge | invalidJpeg`, mapped to messages
  in [ui.md](./ui.md).

## File naming — `clean/clean-photo.ts`

```ts
cleanFileName(original: string): string
```

- `IMG_0042.png` → `IMG_0042-clean.jpg`; `photo` → `photo-clean.jpg`;
  `my.holiday.jpeg` → `my.holiday-clean.jpg`.
