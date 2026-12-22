'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { IMAGE_PRESETS, type ImagePreset } from '@/lib/imagePresets';
import { isReturningVisit } from '@/utils/pageReturn';

type PhotoProps = Omit<ImageProps, 'fill' | 'sizes' | 'quality' | 'ref' | 'loading' | 'decoding'> & {
  /** The slot it is shown in: decides how large a file is asked for. */
  preset: ImagePreset;
};

const FADE_MS = 500;

/**
 * A photo that fills its frame (`MediaFrame`). Two things keep it from popping in: on a page put
 * back by the Back button it is there in the first frame, and one that is still on its way when
 * the visitor scrolls to it fades in.
 */
const Photo = ({ preset, preload, alt, ...props }: PhotoProps) => {
  const [isReturning] = useState(isReturningVisit);
  const imageRef = useRef<HTMLImageElement>(null);
  const { sizes, quality } = IMAGE_PRESETS[preset];

  useEffect(() => {
    const image = imageRef.current;
    // Only photos further down: hiding one that may already be half drawn would be a flicker of its own.
    if (!image?.animate || image.complete || image.getBoundingClientRect().top < window.innerHeight) return;

    const hidden = image.animate({ opacity: [0, 0] }, { duration: Infinity });
    const show = () => {
      hidden.cancel();
      image.animate([{ opacity: 0, offset: 0 }], { duration: FADE_MS, easing: 'ease-out' });
    };
    image.addEventListener('load', show, { once: true });
    image.addEventListener('error', show, { once: true });

    return () => {
      hidden.cancel();
      image.removeEventListener('load', show);
      image.removeEventListener('error', show);
    };
  }, []);

  return (
    <Image
      {...props}
      alt={alt}
      ref={imageRef}
      fill
      sizes={sizes}
      quality={quality}
      preload={preload}
      {...(isReturning && { decoding: 'sync', ...(!preload && { loading: 'eager' }) })}
    />
  );
};

export default Photo;
