// Display formatting for metadata values (contracts/core.md → Display helpers).

/** Arrays of byte values longer than this are treated as binary data. */
const BINARY_ARRAY_MIN = 32;
const MAX_OBJECT_TEXT = 300;

/** Returns the byte length if the value is binary-like, otherwise null. */
export function binaryLength(value: unknown): number | null {
  if (value instanceof ArrayBuffer) return value.byteLength;
  if (typeof SharedArrayBuffer !== 'undefined' && value instanceof SharedArrayBuffer) {
    return value.byteLength;
  }
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (
    Array.isArray(value) &&
    value.length > BINARY_ARRAY_MIN &&
    value.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)
  ) {
    return value.length;
  }
  return null;
}

/** data-model.md `MetadataItem.value` for binary content. */
export function binaryText(length: number): string {
  return `binary data, ${length} ${length === 1 ? 'byte' : 'bytes'}`;
}

function isTagLike(value: unknown): value is { value?: unknown; description?: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !ArrayBuffer.isView(value) &&
    !(value instanceof ArrayBuffer) &&
    ('value' in value || 'description' in value)
  );
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(6)));
}

function formatRaw(value: unknown): string {
  if (value === null || value === undefined) return '';
  const bytes = binaryLength(value);
  if (bytes !== null) return binaryText(bytes);
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return formatNumber(value);
  if (typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number')
          ? `${v[0]}/${v[1]}` // rational [numerator, denominator]
          : formatRaw(v),
      )
      .filter((s) => s !== '')
      .join(', ');
  }
  if (isTagLike(value)) return formatValue(value);
  try {
    const text = JSON.stringify(value);
    return text.length > MAX_OBJECT_TEXT ? `${text.slice(0, MAX_OBJECT_TEXT)}…` : text;
  } catch {
    return String(value);
  }
}

/**
 * Formats one ExifReader tag (or a plain value, e.g. from the `gps` group) for display.
 * Prefers ExifReader's `description`; binary values become "binary data, N bytes".
 */
export function formatValue(tag: unknown): string {
  if (!isTagLike(tag)) return formatRaw(tag);

  const bytes = binaryLength(tag.value);
  if (bytes !== null) return binaryText(bytes);

  if (typeof tag.description === 'string' && tag.description.trim() !== '') {
    return tag.description.trim();
  }
  if (typeof tag.description === 'number') return formatNumber(tag.description);
  return formatRaw(tag.value);
}
