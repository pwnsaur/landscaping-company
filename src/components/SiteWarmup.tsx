'use client';

import { useEffect } from 'react';

import { useRouter } from '@/i18n/navigation';
import { canWarmImages, warmImage, type WarmImage } from '@/utils/imageWarmup';
import { whenIdleAfterLoad } from '@/utils/whenIdle';

type SiteWarmupProps = {
  /** Paths without the language: the pages a visitor is likely to open next. */
  paths: string[];
  images: WarmImage[];
};

/** The line counts as free once nothing has arrived for this long. */
const QUIET_MS = 300;
/** After a press the line belongs to the visitor: a page they opened, and its photo. */
const PRESSED_MS = 2000;
/** A photo that isn't there by then is stuck: the rest goes on without it. */
const STUCK_MS = 8000;

/**
 * After the current page has loaded and the browser is idle, quietly fetches the other pages
 * and the photos they show first, so opening them needs nothing from the network. Next only
 * fetches pages whose links are in view, which on a phone leaves out the whole menu.
 *
 * A page and a photo at a time, and only when the line is free: on a slow one, all at once would
 * hold up the links in view and the page a visitor has just pressed. `router.prefetch` doesn't
 * tell when it is done, so what arrives is watched instead.
 */
const SiteWarmup = ({ paths, images }: SiteWarmupProps) => {
  const router = useRouter();

  useEffect(() => {
    if (!canWarmImages()) return;

    const pages = [...paths];
    const photos = [...images];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isFetching = true;
    let isStopped = false;
    let pressedAt = -PRESSED_MS;

    const waitForQuiet = () => {
      clearTimeout(timer);
      if (isFetching) return;
      const wait = Math.max(QUIET_MS, pressedAt + PRESSED_MS - performance.now());
      timer = setTimeout(() => void fetchNext(), wait);
    };
    const fetchNext = async () => {
      // What is asked for without a line is lost, not late.
      if (!navigator.onLine) return waitForQuiet();
      const page = pages.shift();
      const photo = photos.shift();
      if (!page && !photo) return stop();
      isFetching = true;
      if (page) router.prefetch(page);
      if (photo) {
        await Promise.race([warmImage(photo), new Promise((resolve) => setTimeout(resolve, STUCK_MS))]);
      }
      if (isStopped) return;
      isFetching = false;
      waitForQuiet();
    };
    const onPress = () => {
      pressedAt = performance.now();
      waitForQuiet();
    };

    const arrivals = new PerformanceObserver(waitForQuiet);
    const cancelIdle = whenIdleAfterLoad(() => {
      isFetching = false;
      arrivals.observe({ type: 'resource' });
      waitForQuiet();
    });
    window.addEventListener('click', onPress, { capture: true });

    const stop = () => {
      isStopped = true;
      cancelIdle();
      clearTimeout(timer);
      arrivals.disconnect();
      window.removeEventListener('click', onPress, { capture: true });
    };

    return stop;
  }, [images, paths, router]);

  return null;
};

export default SiteWarmup;
