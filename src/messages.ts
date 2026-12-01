// All user-facing message texts in one place (contracts/ui.md → Messages). English only.

export const MESSAGES = {
  unsupported: "This file type isn't supported. Please choose a JPEG, PNG or WebP photo.",
  unreadableFile: "This file couldn't be read. Please try another photo.",
  someMetadataUnreadable:
    "Some of this photo's metadata couldn't be read. Everything readable is shown.",
  largeFile: 'This photo is very large and may be slow to process.',
  noMetadata: 'This photo contains no metadata.',
  decodeFailed: "This photo's image data couldn't be read, so a clean copy can't be made.",
  tooLarge: 'This image is too large to convert on this device.',
  invalidJpeg: 'Something went wrong while creating the clean copy. No file was saved.',
  privacyNote: 'Your photo never leaves this device.',
} as const;
