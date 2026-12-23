import { cache } from 'react';

import { type PhotoPreviews, previewKey } from '@/utils/photoPreviews';

const WIDTH = 12;

/**
 * Contentful keeps the colour profile (3 KB) even in a tiny file. This leaves the picture alone:
 * a WebP file with a single chunk, about 80 bytes.
 */
export const pictureOnly = (file: Buffer): Buffer | null => {
  for (let at = 12; at + 8 <= file.length; ) {
    const size = file.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    if (/^VP8[ L]$/.test(file.toString('latin1', at, at + 4))) {
      const head = Buffer.from('RIFF\0\0\0\0WEBP', 'latin1');
      head.writeUInt32LE(4 + end - at, 4);
      return Buffer.concat([head, file.subarray(at, end)]);
    }
    at = end;
  }
  return null;
};

const getPreview = cache(async (src: string): Promise<string | null> => {
  try {
    // The address of a Contentful file changes with the file, so this never goes stale.
    const response = await fetch(`${src}?w=${WIDTH}&q=40&fm=webp`, { cache: 'force-cache' });
    if (!response.ok) return null;
    return pictureOnly(Buffer.from(await response.arrayBuffer()))?.toString('base64') ?? null;
  } catch {
    // Only a nicety: without it the frame is a plain colour until the photo is there.
    return null;
  }
});

/** Tiny blurred versions of photos, small enough to travel inside the page (`PhotoPreviewsProvider`). */
export const getPhotoPreviews = async (sources: string[]): Promise<PhotoPreviews> => {
  const entries = await Promise.all(
    [...new Set(sources)].map(async (src) => [previewKey(src), await getPreview(src)] as const)
  );
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => entry[1] !== null));
};
