'use client';

import { useEffect } from 'react';

import {
  canWarmImages,
  warmImagesSequentially,
  type WarmImage,
} from '@/utils/imageWarmup';

type ImageWarmupProps = {
  images: WarmImage[];
};

const IDLE_FALLBACK_MS = 1200;

const whenIdleAfterLoad = (callback: () => void) => {
  let idleId: number | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const scheduleIdle = () => {
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(callback, { timeout: 4000 });
    } else {
      timeoutId = setTimeout(callback, IDLE_FALLBACK_MS);
    }
  };

  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    window.addEventListener('load', scheduleIdle, { once: true });
  }

  return () => {
    window.removeEventListener('load', scheduleIdle);
    if (idleId !== undefined) {
      window.cancelIdleCallback(idleId);
    }
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  };
};

/**
 * After the current page has loaded and the browser is idle, quietly downloads
 * the images other pages show first, so navigating there feels instant.
 */
const ImageWarmup = ({ images }: ImageWarmupProps) => {
  useEffect(() => {
    if (!canWarmImages() || images.length === 0) {
      return;
    }

    let cancelled = false;
    const cancelIdle = whenIdleAfterLoad(() => {
      void warmImagesSequentially(images, () => cancelled);
    });

    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [images]);

  return null;
};

export default ImageWarmup;
