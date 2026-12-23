'use client';

import { useEffect } from 'react';

import { useRouter } from '@/i18n/navigation';
import {
  canWarmImages,
  warmImagesSequentially,
  type WarmImage,
} from '@/utils/imageWarmup';
import { whenIdleAfterLoad } from '@/utils/whenIdle';

type SiteWarmupProps = {
  /** Paths without the language: the pages a visitor is likely to open next. */
  paths: string[];
  images: WarmImage[];
};

/**
 * After the current page has loaded and the browser is idle, quietly fetches the other pages
 * and the photos they show first, so opening them needs nothing from the network. Next only
 * fetches pages whose links are in view, which on a phone leaves out the whole menu.
 */
const SiteWarmup = ({ paths, images }: SiteWarmupProps) => {
  const router = useRouter();

  useEffect(() => {
    if (!canWarmImages()) return;

    let cancelled = false;
    const cancelIdle = whenIdleAfterLoad(() => {
      for (const path of paths) router.prefetch(path);
      void warmImagesSequentially(images, () => cancelled);
    });

    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [images, paths, router]);

  return null;
};

export default SiteWarmup;
