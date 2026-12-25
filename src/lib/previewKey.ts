/** Blurred previews by Contentful asset id: WebP files in base64. */
export type PhotoPreviews = Record<string, string>;

/** `https://images.ctfassets.net/<space>/<asset>/<version>/<name>` → `<asset>`. */
export const previewKey = (src: string) => src.split('/')[4] ?? src;
