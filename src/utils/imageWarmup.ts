import { getImageProps, type StaticImageData } from 'next/image';

import { IMAGE_PRESETS, type ImagePreset } from '@/lib/imagePresets';

export type WarmImage = {
  src: string | StaticImageData;
  preset: ImagePreset;
  /** Also decode the image, for one the visitor is about to see (hover intent). */
  decode?: boolean;
};

type NetworkInformation = {
  saveData?: boolean;
  effectiveType?: string;
};

const warmed = new Set<string>();

/** False on data-saver or slow connections, where background downloads would hurt. */
export const canWarmImages = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }

  const connection = (navigator as Navigator & { connection?: NetworkInformation })
    .connection;

  if (!connection) {
    return true;
  }

  return !connection.saveData && !/(^|-)2g$|^3g$/.test(connection.effectiveType ?? '');
};

/**
 * Downloads an image exactly as `next/image` would request it for the given
 * preset (same srcset, sizes and quality), so the browser picks the same
 * candidate later and serves it from cache.
 */
export const warmImage = ({ src, preset, decode = false }: WarmImage): Promise<void> => {
  const { sizes, quality } = IMAGE_PRESETS[preset];
  const { props } = getImageProps({ src, alt: '', fill: true, sizes, quality });
  const key = props.srcSet ?? props.src;

  if (!key || warmed.has(key)) {
    return Promise.resolve();
  }

  warmed.add(key);

  return new Promise((resolve) => {
    const image = new Image();
    image.fetchPriority = 'low';
    image.decoding = 'async';
    image.onload = () => {
      if (decode) {
        image.decode().then(resolve, resolve);
      } else {
        resolve();
      }
    };
    image.onerror = () => resolve();
    if (props.sizes) {
      image.sizes = props.sizes;
    }
    if (props.srcSet) {
      image.srcset = props.srcSet;
    }
    image.src = props.src;
  });
};

/** Warms images one at a time so they never compete with what the visitor is doing. */
export const warmImagesSequentially = async (
  images: WarmImage[],
  isCancelled: () => boolean
) => {
  for (const image of images) {
    if (isCancelled()) {
      return;
    }

    await warmImage(image);
  }
};
